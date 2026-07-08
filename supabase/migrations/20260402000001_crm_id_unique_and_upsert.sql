-- =============================================================================
-- Migration: Upsert via CRM_ID
-- Adiciona constraint UNIQUE parcial no crm_id (ignora NULLs)
-- e cria a função upsert_negocio_by_crm_id para ingestão de dados do CRM.
-- =============================================================================

-- 1. UNIQUE constraint parcial: só aplica quando crm_id não é NULL
--    (permite múltiplos registros sem crm_id, mas garante unicidade quando existe)
CREATE UNIQUE INDEX IF NOT EXISTS negocios_crm_id_unique
  ON negocios (crm_id)
  WHERE crm_id IS NOT NULL;

-- 2. Índices de performance para as datas do funil (consultadas com frequência)
CREATE INDEX IF NOT EXISTS idx_negocios_data_mql         ON negocios (data_mql)         WHERE data_mql IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_data_sql         ON negocios (data_sql)         WHERE data_sql IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_data_agendamento ON negocios (data_agendamento) WHERE data_agendamento IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_data_noshow      ON negocios (data_noshow)      WHERE data_noshow IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_data_venda       ON negocios (data_venda)       WHERE data_venda IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_sdr              ON negocios (sdr)              WHERE sdr IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_vendedor         ON negocios (vendedor)         WHERE vendedor IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_negocios_fase             ON negocios (fase)             WHERE fase IS NOT NULL;

-- 3. Função principal de upsert
--    Recebe um JSONB com os campos do negócio e faz INSERT ou UPDATE via crm_id.
--    Estratégia de merge: campos do payload sobrescrevem o existente;
--    campos NULL no payload NÃO sobrescrevem valores já existentes (COALESCE).
CREATE OR REPLACE FUNCTION upsert_negocio_by_crm_id(payload jsonb)
RETURNS negocios
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result negocios;
  v_status text;
BEGIN
  -- Normaliza status_deal → campos booleanos e fase
  v_status := lower(trim(payload->>'status_deal'));

  INSERT INTO negocios (
    -- identificação
    crm_id,
    nome,
    nome_deal,
    -- datas do funil
    data_mql,
    data_sql,
    data_agendamento,
    data_noshow,
    data_venda,
    data_venda_realizada,
    -- flags do funil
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
    payload->>'crm_id',
    payload->>'nome',
    payload->>'nome_deal',
    -- datas (aceita NULL sem problema)
    (payload->>'data_mql')::timestamptz,
    (payload->>'data_sql')::timestamptz,
    (payload->>'data_agendamento')::timestamptz,
    (payload->>'data_noshow')::timestamptz,
    (payload->>'data_venda')::timestamptz,
    (payload->>'data_venda_realizada')::timestamptz,
    -- flags derivadas do status e datas
    CASE WHEN payload->>'data_mql' IS NOT NULL OR v_status IN ('mql','sql','ganho','ganha') THEN true ELSE false END,
    CASE WHEN payload->>'data_sql' IS NOT NULL OR v_status IN ('sql','ganho','ganha') THEN true ELSE false END,
    CASE WHEN payload->>'data_agendamento' IS NOT NULL THEN true ELSE false END,
    CASE WHEN payload->>'data_agendamento' IS NOT NULL AND payload->>'data_noshow' IS NULL THEN true ELSE false END,
    CASE WHEN payload->>'data_noshow' IS NOT NULL THEN true ELSE false END,
    CASE WHEN v_status IN ('ganho','ganha','won') THEN true ELSE false END,
    -- financeiro
    (payload->>'valor_venda')::numeric,
    (payload->>'custo')::numeric,
    -- pessoas
    payload->>'nome_sdr',
    payload->>'nome_especialista',
    payload->>'nome_especialista',
    payload->>'responsavel_agendamento',
    payload->>'responsavel_reuniao',
    -- fase
    CASE
      WHEN v_status IN ('ganho','ganha','won')    THEN 'Ganho'
      WHEN v_status IN ('perdido','perdida','lost') THEN 'Perdido'
      WHEN v_status IN ('open','aberto')           THEN COALESCE(payload->>'fase', 'Em andamento')
      ELSE COALESCE(payload->>'fase', v_status)
    END,
    payload->>'pipeline',
    payload->>'tipo_venda',
    payload->>'motivo_perda',
    -- origem
    payload->>'fonte',
    payload->>'lead_fonte',
    payload->>'utm_source',
    payload->>'utm_medium',
    payload->>'utm_campaign',
    payload->>'utm_content',
    payload->>'utm_term',
    -- data_inicio: usa campo enviado ou now()
    COALESCE((payload->>'data_inicio')::timestamptz, now()),
    now()
  )
  ON CONFLICT (crm_id)
  WHERE crm_id IS NOT NULL
  DO UPDATE SET
    -- nome: atualiza se o novo não for null
    nome                   = COALESCE(EXCLUDED.nome,                   negocios.nome),
    nome_deal              = COALESCE(EXCLUDED.nome_deal,              negocios.nome_deal),
    -- datas do funil: sempre substitui (dado mais recente do CRM é autoritativo)
    data_mql               = COALESCE(EXCLUDED.data_mql,               negocios.data_mql),
    data_sql               = COALESCE(EXCLUDED.data_sql,               negocios.data_sql),
    data_agendamento       = COALESCE(EXCLUDED.data_agendamento,       negocios.data_agendamento),
    data_noshow            = EXCLUDED.data_noshow,  -- pode regredir (cancelamento de no-show)
    data_venda             = COALESCE(EXCLUDED.data_venda,             negocios.data_venda),
    data_venda_realizada   = COALESCE(EXCLUDED.data_venda_realizada,   negocios.data_venda_realizada),
    -- flags: só avança no funil, nunca regride (exceto no_show e venda_aprovada)
    mql                    = (negocios.mql OR EXCLUDED.mql),
    sql_qualificado        = (negocios.sql_qualificado OR EXCLUDED.sql_qualificado),
    reuniao_agendada       = (negocios.reuniao_agendada OR EXCLUDED.reuniao_agendada),
    reuniao_realizada      = (negocios.reuniao_realizada OR EXCLUDED.reuniao_realizada),
    no_show                = EXCLUDED.no_show,
    venda_aprovada         = EXCLUDED.venda_aprovada,
    -- financeiro
    total                  = COALESCE(EXCLUDED.total,                  negocios.total),
    custo                  = COALESCE(EXCLUDED.custo,                  negocios.custo),
    -- pessoas
    sdr                    = COALESCE(EXCLUDED.sdr,                    negocios.sdr),
    vendedor               = COALESCE(EXCLUDED.vendedor,               negocios.vendedor),
    quem_vendeu            = COALESCE(EXCLUDED.quem_vendeu,            negocios.quem_vendeu),
    responsavel_agendamento= COALESCE(EXCLUDED.responsavel_agendamento,negocios.responsavel_agendamento),
    responsavel_reuniao    = COALESCE(EXCLUDED.responsavel_reuniao,    negocios.responsavel_reuniao),
    -- classificação
    fase                   = COALESCE(EXCLUDED.fase,                   negocios.fase),
    pipeline               = COALESCE(EXCLUDED.pipeline,               negocios.pipeline),
    tipo_venda             = COALESCE(EXCLUDED.tipo_venda,             negocios.tipo_venda),
    motivo_perda           = COALESCE(EXCLUDED.motivo_perda,           negocios.motivo_perda),
    -- origem
    fonte                  = COALESCE(EXCLUDED.fonte,                  negocios.fonte),
    lead_fonte             = COALESCE(EXCLUDED.lead_fonte,             negocios.lead_fonte),
    utm_source             = COALESCE(EXCLUDED.utm_source,             negocios.utm_source),
    utm_medium             = COALESCE(EXCLUDED.utm_medium,             negocios.utm_medium),
    utm_campaign           = COALESCE(EXCLUDED.utm_campaign,           negocios.utm_campaign),
    utm_content            = COALESCE(EXCLUDED.utm_content,            negocios.utm_content),
    utm_term               = COALESCE(EXCLUDED.utm_term,               negocios.utm_term),
    -- controle
    updated_at             = now()
  RETURNING * INTO result;

  RETURN result;
END;
$$;

-- 4. Função batch: recebe array de negócios e chama a função acima em loop
CREATE OR REPLACE FUNCTION upsert_negocios_batch(payloads jsonb)
RETURNS TABLE(crm_id text, status text)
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
      SELECT upsert_negocio_by_crm_id(item) INTO r;
      crm_id := r.crm_id;
      status := 'ok';
      RETURN NEXT;
    EXCEPTION WHEN OTHERS THEN
      crm_id := item->>'crm_id';
      status := SQLERRM;
      RETURN NEXT;
    END;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION upsert_negocio_by_crm_id IS
  'Upsert de um negócio via crm_id. Aceita campos do CRM (nome_sdr, nome_especialista, valor_venda, status_deal) e os normaliza para o schema interno.';

COMMENT ON FUNCTION upsert_negocios_batch IS
  'Upsert em lote — recebe array JSON e processa cada item, retornando crm_id e status de cada operação.';
