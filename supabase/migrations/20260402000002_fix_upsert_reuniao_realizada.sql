-- =============================================================================
-- Migration: Corrige upsert_negocio_by_crm_id
--
-- Problemas corrigidos:
--   1. data_reuniao_realizada não era gravado (campo ignorado no INSERT/UPDATE)
--   2. Flag reuniao_realizada era derivada de data_agendamento + ausência de
--      data_noshow — lógica incorreta. Agora deriva de data_reuniao_realizada
--      não nula, que é o evento real de ocorrência da reunião.
--   3. Ticket Médio / Faturamento calculados no frontend com NULLIF para evitar
--      divisão por zero (não há view SQL, cálculo é client-side).
-- =============================================================================

CREATE OR REPLACE FUNCTION upsert_negocio_by_crm_id(payload jsonb)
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
    crm_id,
    nome,
    nome_deal,

    -- ── datas do funil ────────────────────────────────────────────────────────
    -- Cada coluna de data representa o evento real de ocorrência no funil.
    -- Campos ausentes no payload chegam como NULL e são aceitos sem erro.
    data_mql,
    data_sql,
    data_agendamento,
    data_reuniao_realizada,   -- DATA REAL da reunião → controla flag reuniao_realizada
    data_noshow,
    data_venda,
    data_venda_realizada,

    -- ── flags booleanas do funil (derivadas das datas e do status) ────────────
    mql,
    sql_qualificado,
    reuniao_agendada,
    reuniao_realizada,        -- true somente quando data_reuniao_realizada não é NULL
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
    payload->>'crm_id',
    payload->>'nome',
    payload->>'nome_deal',

    -- datas (::timestamptz aceita ISO-8601 com ou sem timezone; NULL se vazio)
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
    -- reuniao_realizada = evento físico ocorreu → data_reuniao_realizada preenchida
    CASE WHEN payload->>'data_reuniao_realizada' IS NOT NULL         THEN true ELSE false END,
    CASE WHEN payload->>'data_noshow'            IS NOT NULL         THEN true ELSE false END,
    CASE WHEN v_status IN ('ganho','ganha','won')                    THEN true ELSE false END,

    -- financeiro (NULLIF protege contra string vazia vinda do CRM)
    (NULLIF(payload->>'valor_venda',''))::numeric,
    (NULLIF(payload->>'custo',      ''))::numeric,

    -- pessoas (payload usa nomes do CRM; função mapeia para colunas internas)
    payload->>'nome_sdr',
    payload->>'nome_especialista',
    payload->>'nome_especialista',   -- quem_vendeu = mesmo que nome_especialista
    payload->>'responsavel_agendamento',
    payload->>'responsavel_reuniao',

    -- fase derivada do status ou do campo explícito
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
  ON CONFLICT (crm_id)
  WHERE crm_id IS NOT NULL
  DO UPDATE SET
    nome                   = COALESCE(NULLIF(EXCLUDED.nome,''),                   negocios.nome),
    nome_deal              = COALESCE(NULLIF(EXCLUDED.nome_deal,''),              negocios.nome_deal),

    -- ── datas: COALESCE preserva valor existente se novo for NULL ─────────────
    -- Exceção: data_noshow pode regredir (cancelamento de no-show)
    data_mql               = COALESCE(EXCLUDED.data_mql,               negocios.data_mql),
    data_sql               = COALESCE(EXCLUDED.data_sql,               negocios.data_sql),
    data_agendamento       = COALESCE(EXCLUDED.data_agendamento,       negocios.data_agendamento),
    data_reuniao_realizada = COALESCE(EXCLUDED.data_reuniao_realizada, negocios.data_reuniao_realizada),
    data_noshow            = EXCLUDED.data_noshow,   -- permite voltar a NULL (cancelamento)
    data_venda             = COALESCE(EXCLUDED.data_venda,             negocios.data_venda),
    data_venda_realizada   = COALESCE(EXCLUDED.data_venda_realizada,   negocios.data_venda_realizada),

    -- ── flags: só avançam no funil (OR), exceto no_show e venda_aprovada ──────
    mql               = (negocios.mql               OR EXCLUDED.mql),
    sql_qualificado   = (negocios.sql_qualificado   OR EXCLUDED.sql_qualificado),
    reuniao_agendada  = (negocios.reuniao_agendada  OR EXCLUDED.reuniao_agendada),
    reuniao_realizada = (negocios.reuniao_realizada OR EXCLUDED.reuniao_realizada),
    no_show           = EXCLUDED.no_show,
    venda_aprovada    = EXCLUDED.venda_aprovada,

    -- financeiro
    total    = COALESCE(EXCLUDED.total,  negocios.total),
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

-- Atualiza o comentário
COMMENT ON FUNCTION upsert_negocio_by_crm_id IS
  'Upsert de um negócio via crm_id. v2: inclui data_reuniao_realizada e corrige
   derivação de reuniao_realizada (antes baseada em data_agendamento + ausência
   de data_noshow; agora baseada estritamente em data_reuniao_realizada != NULL).
   Strings vazias são tratadas como NULL via NULLIF para evitar valores fantasma.';
