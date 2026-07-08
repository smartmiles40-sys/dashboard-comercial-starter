-- =============================================================================
-- Migration: Troca chave de upsert de crm_id → bitrix_id
--
-- Mudanças:
--   1. Remove unique index em crm_id
--   2. Cria unique index parcial em bitrix_id (ignora NULLs)
--   3. Recria função upsert usando ON CONFLICT (bitrix_id)
--   4. Renomeia função para upsert_negocio_by_bitrix_id
--   5. Atualiza função batch para chamar a nova função
-- =============================================================================

-- 1. Remove o índice antigo baseado em crm_id
DROP INDEX IF EXISTS negocios_crm_id_unique;

-- 2. Unique constraint parcial em bitrix_id
CREATE UNIQUE INDEX IF NOT EXISTS negocios_bitrix_id_unique
  ON negocios (bitrix_id)
  WHERE bitrix_id IS NOT NULL;

-- 3. Remove função antiga
DROP FUNCTION IF EXISTS upsert_negocio_by_crm_id(jsonb);

-- 4. Cria função com chave bitrix_id
CREATE OR REPLACE FUNCTION upsert_negocio_by_bitrix_id(payload jsonb)
RETURNS negocios
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result   negocios;
  v_status text;
BEGIN
  -- Normaliza status_deal para comparação case-insensitive
  v_status := lower(trim(COALESCE(payload->>'status_deal', '')));

  INSERT INTO negocios (
    -- identificação
    bitrix_id,
    crm_id,
    nome,
    nome_deal,

    -- ── datas do funil ────────────────────────────────────────────────────────
    data_mql,
    data_sql,
    data_agendamento,
    data_reuniao_realizada,
    data_noshow,
    data_venda,
    data_venda_realizada,

    -- ── flags booleanas do funil ──────────────────────────────────────────────
    mql,
    sql_qualificado,
    reuniao_agendada,
    reuniao_realizada,
    no_show,
    venda_aprovada,

    -- financeiro
    total,
    custo,

    -- pessoas
    sdr,
    vendedor,
    quem_vendeu,
    responsavel_agendamento,
    responsavel_reuniao,

    -- classificação
    fase,
    pipeline,
    tipo_venda,
    motivo_perda,

    -- origem
    fonte,
    lead_fonte,
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    utm_term,

    -- controle
    data_inicio,
    updated_at
  )
  VALUES (
    -- identificação
    NULLIF(payload->>'bitrix_id', ''),
    NULLIF(payload->>'crm_id',    ''),
    payload->>'nome',
    payload->>'nome_deal',

    -- datas
    (NULLIF(payload->>'data_mql',              '') )::timestamptz,
    (NULLIF(payload->>'data_sql',              '') )::timestamptz,
    (NULLIF(payload->>'data_agendamento',      '') )::timestamptz,
    (NULLIF(payload->>'data_reuniao_realizada','') )::timestamptz,
    (NULLIF(payload->>'data_noshow',           '') )::timestamptz,
    (NULLIF(payload->>'data_venda',            '') )::timestamptz,
    (NULLIF(payload->>'data_venda_realizada',  '') )::timestamptz,

    -- flags derivadas
    CASE WHEN payload->>'data_mql' IS NOT NULL
              OR v_status IN ('mql','sql','ganho','ganha')           THEN true ELSE false END,
    CASE WHEN payload->>'data_sql' IS NOT NULL
              OR v_status IN ('sql','ganho','ganha')                 THEN true ELSE false END,
    CASE WHEN payload->>'data_agendamento'       IS NOT NULL         THEN true ELSE false END,
    CASE WHEN payload->>'data_reuniao_realizada' IS NOT NULL         THEN true ELSE false END,
    CASE WHEN payload->>'data_noshow'            IS NOT NULL         THEN true ELSE false END,
    CASE WHEN v_status IN ('ganho','ganha','won')                    THEN true ELSE false END,

    -- financeiro: total só é registrado se data_venda_realizada estiver preenchida
    CASE WHEN NULLIF(payload->>'data_venda_realizada','') IS NOT NULL
         THEN (NULLIF(payload->>'valor_venda',''))::numeric
         ELSE NULL END,
    (NULLIF(payload->>'custo',''))::numeric,

    -- pessoas
    payload->>'nome_sdr',
    payload->>'nome_especialista',
    payload->>'nome_especialista',
    payload->>'responsavel_agendamento',
    payload->>'responsavel_reuniao',

    -- fase
    CASE
      WHEN v_status IN ('ganho','ganha','won')         THEN 'Ganho'
      WHEN v_status IN ('perdido','perdida','lost')    THEN 'Perdido'
      WHEN v_status IN ('open','aberto')               THEN COALESCE(NULLIF(payload->>'fase',''), 'Em andamento')
      ELSE                                                  COALESCE(NULLIF(payload->>'fase',''), v_status)
    END,
    NULLIF(payload->>'pipeline',    ''),
    NULLIF(payload->>'tipo_venda',  ''),
    NULLIF(payload->>'motivo_perda',''),

    -- origem
    NULLIF(payload->>'fonte',        ''),
    NULLIF(payload->>'lead_fonte',   ''),
    NULLIF(payload->>'utm_source',   ''),
    NULLIF(payload->>'utm_medium',   ''),
    NULLIF(payload->>'utm_campaign', ''),
    NULLIF(payload->>'utm_content',  ''),
    NULLIF(payload->>'utm_term',     ''),

    -- controle
    COALESCE((NULLIF(payload->>'data_inicio',''))::timestamptz, now()),
    now()
  )
  ON CONFLICT (bitrix_id)
  WHERE bitrix_id IS NOT NULL
  DO UPDATE SET
    crm_id                 = COALESCE(NULLIF(EXCLUDED.crm_id,''),                 negocios.crm_id),
    nome                   = COALESCE(NULLIF(EXCLUDED.nome,''),                   negocios.nome),
    nome_deal              = COALESCE(NULLIF(EXCLUDED.nome_deal,''),              negocios.nome_deal),

    -- datas: COALESCE preserva valor existente se novo for NULL
    -- Exceção: data_noshow pode regredir (cancelamento de no-show)
    data_mql               = COALESCE(EXCLUDED.data_mql,               negocios.data_mql),
    data_sql               = COALESCE(EXCLUDED.data_sql,               negocios.data_sql),
    data_agendamento       = COALESCE(EXCLUDED.data_agendamento,       negocios.data_agendamento),
    data_reuniao_realizada = COALESCE(EXCLUDED.data_reuniao_realizada, negocios.data_reuniao_realizada),
    data_noshow            = EXCLUDED.data_noshow,
    data_venda             = COALESCE(EXCLUDED.data_venda,             negocios.data_venda),
    data_venda_realizada   = COALESCE(EXCLUDED.data_venda_realizada,   negocios.data_venda_realizada),

    -- flags: só avançam no funil (OR), exceto no_show e venda_aprovada
    mql               = (negocios.mql               OR EXCLUDED.mql),
    sql_qualificado   = (negocios.sql_qualificado   OR EXCLUDED.sql_qualificado),
    reuniao_agendada  = (negocios.reuniao_agendada  OR EXCLUDED.reuniao_agendada),
    reuniao_realizada = (negocios.reuniao_realizada OR EXCLUDED.reuniao_realizada),
    no_show           = EXCLUDED.no_show,
    venda_aprovada    = EXCLUDED.venda_aprovada,

    -- financeiro: total só avança se data_venda_realizada estiver preenchida no novo payload
    total    = CASE WHEN EXCLUDED.data_venda_realizada IS NOT NULL
                   THEN COALESCE(EXCLUDED.total, negocios.total)
                   ELSE negocios.total END,
    custo    = COALESCE(EXCLUDED.custo,  negocios.custo),

    -- pessoas
    sdr                     = COALESCE(NULLIF(EXCLUDED.sdr,''),                     negocios.sdr),
    vendedor                = COALESCE(NULLIF(EXCLUDED.vendedor,''),                negocios.vendedor),
    quem_vendeu             = COALESCE(NULLIF(EXCLUDED.quem_vendeu,''),             negocios.quem_vendeu),
    responsavel_agendamento = COALESCE(NULLIF(EXCLUDED.responsavel_agendamento,''), negocios.responsavel_agendamento),
    responsavel_reuniao     = COALESCE(NULLIF(EXCLUDED.responsavel_reuniao,''),     negocios.responsavel_reuniao),

    -- classificação
    fase        = COALESCE(NULLIF(EXCLUDED.fase,''),        negocios.fase),
    pipeline    = COALESCE(NULLIF(EXCLUDED.pipeline,''),    negocios.pipeline),
    tipo_venda  = COALESCE(NULLIF(EXCLUDED.tipo_venda,''),  negocios.tipo_venda),
    motivo_perda= COALESCE(NULLIF(EXCLUDED.motivo_perda,''),negocios.motivo_perda),

    -- origem
    fonte        = COALESCE(NULLIF(EXCLUDED.fonte,''),       negocios.fonte),
    lead_fonte   = COALESCE(NULLIF(EXCLUDED.lead_fonte,''),  negocios.lead_fonte),
    utm_source   = COALESCE(NULLIF(EXCLUDED.utm_source,''),  negocios.utm_source),
    utm_medium   = COALESCE(NULLIF(EXCLUDED.utm_medium,''),  negocios.utm_medium),
    utm_campaign = COALESCE(NULLIF(EXCLUDED.utm_campaign,''),negocios.utm_campaign),
    utm_content  = COALESCE(NULLIF(EXCLUDED.utm_content,''), negocios.utm_content),
    utm_term     = COALESCE(NULLIF(EXCLUDED.utm_term,''),    negocios.utm_term),

    -- controle
    updated_at = now()

  RETURNING * INTO result;

  RETURN result;
END;
$$;

-- 5. Recria função batch apontando para a nova função
CREATE OR REPLACE FUNCTION upsert_negocios_batch(payloads jsonb)
RETURNS TABLE(bitrix_id text, status text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  item jsonb;
  r    negocios;
BEGIN
  FOR item IN SELECT jsonb_array_elements(payloads)
  LOOP
    BEGIN
      SELECT upsert_negocio_by_bitrix_id(item) INTO r;
      bitrix_id := r.bitrix_id;
      status    := 'ok';
      RETURN NEXT;
    EXCEPTION WHEN OTHERS THEN
      bitrix_id := item->>'bitrix_id';
      status    := SQLERRM;
      RETURN NEXT;
    END;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION upsert_negocio_by_bitrix_id IS
  'Upsert de um negócio via bitrix_id. Aceita campos do CRM (nome_sdr, nome_especialista,
   valor_venda, status_deal) e os normaliza para o schema interno. crm_id é preservado
   como campo adicional mas não é mais a chave de unicidade.';

COMMENT ON FUNCTION upsert_negocios_batch IS
  'Upsert em lote — recebe array JSON e processa cada item via bitrix_id,
   retornando bitrix_id e status de cada operação.';
