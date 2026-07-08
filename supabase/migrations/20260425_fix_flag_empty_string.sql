-- =============================================================================
-- Migration: Corrige flags do upsert quando Make envia string vazia ""
--
-- Bug: payload->>'data_X' retorna string vazia (NÃO NULL) quando o JSON traz
-- "data_X": "". Isso fazia flags como reuniao_realizada e no_show virarem true
-- mesmo sem data válida. Resultado observado em 2026-04: dezenas de registros
-- com no_show=true falso e reuniao_realizada=true falso.
--
-- Fix: derivar as flags do RESULTADO de parse_flex_date() (que retorna NULL
-- pra string vazia), em vez de checar a string crua.
-- =============================================================================

CREATE OR REPLACE FUNCTION upsert_negocio_by_bitrix_id(payload jsonb)
RETURNS negocios
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result   negocios;
  v_status text;
  d_mql               timestamptz;
  d_sql               timestamptz;
  d_agendamento       timestamptz;
  d_reuniao_realizada timestamptz;
  d_noshow            timestamptz;
  d_venda             timestamptz;
  d_venda_realizada   timestamptz;
  d_inicio            timestamptz;
BEGIN
  v_status := lower(trim(COALESCE(payload->>'status_deal', '')));

  -- Parsear datas UMA vez e reusar (NULL pra string vazia, graças ao parse_flex_date)
  d_mql               := parse_flex_date(payload->>'data_mql');
  d_sql               := parse_flex_date(payload->>'data_sql');
  d_agendamento       := parse_flex_date(payload->>'data_agendamento');
  d_reuniao_realizada := parse_flex_date(payload->>'data_reuniao_realizada');
  d_noshow            := parse_flex_date(payload->>'data_noshow');
  d_venda             := parse_flex_date(payload->>'data_venda');
  d_venda_realizada   := parse_flex_date(payload->>'data_venda_realizada');
  d_inicio            := parse_flex_date(payload->>'data_inicio');

  INSERT INTO negocios (
    bitrix_id, crm_id, nome, nome_deal,
    data_mql, data_sql, data_agendamento, data_reuniao_realizada,
    data_noshow, data_venda, data_venda_realizada,
    mql, sql_qualificado, reuniao_agendada, reuniao_realizada, no_show, venda_aprovada,
    total, custo,
    sdr, vendedor, quem_vendeu, responsavel_agendamento, responsavel_reuniao,
    fase, pipeline, tipo_venda, motivo_perda,
    fonte, lead_fonte, utm_source, utm_medium, utm_campaign, utm_content, utm_term,
    data_inicio, updated_at
  )
  VALUES (
    NULLIF(payload->>'bitrix_id', ''),
    NULLIF(payload->>'crm_id',    ''),
    payload->>'nome',
    payload->>'nome_deal',

    d_mql, d_sql, d_agendamento, d_reuniao_realizada,
    d_noshow, d_venda, d_venda_realizada,

    -- Flags derivadas do PARSE, não da string crua (string vazia → NULL → flag false)
    CASE WHEN d_mql IS NOT NULL OR v_status IN ('mql','sql','ganho','ganha')   THEN true ELSE false END,
    CASE WHEN d_sql IS NOT NULL OR v_status IN ('sql','ganho','ganha')         THEN true ELSE false END,
    CASE WHEN d_agendamento       IS NOT NULL                                  THEN true ELSE false END,
    CASE WHEN d_reuniao_realizada IS NOT NULL                                  THEN true ELSE false END,
    CASE WHEN d_noshow            IS NOT NULL                                  THEN true ELSE false END,
    CASE WHEN v_status IN ('ganho','ganha','won')                              THEN true ELSE false END,

    CASE WHEN d_venda_realizada IS NOT NULL
         THEN (NULLIF(payload->>'valor_venda',''))::numeric
         ELSE NULL END,
    (NULLIF(payload->>'custo',''))::numeric,

    payload->>'nome_sdr',
    payload->>'nome_especialista',
    payload->>'nome_especialista',
    payload->>'responsavel_agendamento',
    payload->>'responsavel_reuniao',

    CASE
      WHEN v_status IN ('ganho','ganha','won')      THEN 'Ganho'
      WHEN v_status IN ('perdido','perdida','lost') THEN 'Perdido'
      WHEN v_status IN ('open','aberto')            THEN COALESCE(NULLIF(payload->>'fase',''), 'Em andamento')
      ELSE                                               COALESCE(NULLIF(payload->>'fase',''), v_status)
    END,
    NULLIF(payload->>'pipeline',    ''),
    NULLIF(payload->>'tipo_venda',  ''),
    NULLIF(payload->>'motivo_perda',''),

    NULLIF(payload->>'fonte',        ''),
    NULLIF(payload->>'lead_fonte',   ''),
    NULLIF(payload->>'utm_source',   ''),
    NULLIF(payload->>'utm_medium',   ''),
    NULLIF(payload->>'utm_campaign', ''),
    NULLIF(payload->>'utm_content',  ''),
    NULLIF(payload->>'utm_term',     ''),

    COALESCE(d_inicio, now()),
    now()
  )
  ON CONFLICT (bitrix_id)
  WHERE bitrix_id IS NOT NULL
  DO UPDATE SET
    crm_id                 = COALESCE(NULLIF(EXCLUDED.crm_id,''),                 negocios.crm_id),
    nome                   = COALESCE(NULLIF(EXCLUDED.nome,''),                   negocios.nome),
    nome_deal              = COALESCE(NULLIF(EXCLUDED.nome_deal,''),              negocios.nome_deal),

    data_mql               = COALESCE(EXCLUDED.data_mql,               negocios.data_mql),
    data_sql               = COALESCE(EXCLUDED.data_sql,               negocios.data_sql),
    data_agendamento       = COALESCE(EXCLUDED.data_agendamento,       negocios.data_agendamento),
    data_reuniao_realizada = COALESCE(EXCLUDED.data_reuniao_realizada, negocios.data_reuniao_realizada),
    data_noshow            = EXCLUDED.data_noshow,
    data_venda             = COALESCE(EXCLUDED.data_venda,             negocios.data_venda),
    data_venda_realizada   = COALESCE(EXCLUDED.data_venda_realizada,   negocios.data_venda_realizada),

    mql               = (negocios.mql               OR EXCLUDED.mql),
    sql_qualificado   = (negocios.sql_qualificado   OR EXCLUDED.sql_qualificado),
    reuniao_agendada  = (negocios.reuniao_agendada  OR EXCLUDED.reuniao_agendada),
    reuniao_realizada = (negocios.reuniao_realizada OR EXCLUDED.reuniao_realizada),
    no_show           = EXCLUDED.no_show,
    venda_aprovada    = EXCLUDED.venda_aprovada,

    total    = CASE WHEN EXCLUDED.data_venda_realizada IS NOT NULL
                   THEN COALESCE(EXCLUDED.total, negocios.total)
                   ELSE negocios.total END,
    custo    = COALESCE(EXCLUDED.custo,  negocios.custo),

    sdr                     = COALESCE(NULLIF(EXCLUDED.sdr,''),                     negocios.sdr),
    vendedor                = COALESCE(NULLIF(EXCLUDED.vendedor,''),                negocios.vendedor),
    quem_vendeu             = COALESCE(NULLIF(EXCLUDED.quem_vendeu,''),             negocios.quem_vendeu),
    responsavel_agendamento = COALESCE(NULLIF(EXCLUDED.responsavel_agendamento,''), negocios.responsavel_agendamento),
    responsavel_reuniao     = COALESCE(NULLIF(EXCLUDED.responsavel_reuniao,''),     negocios.responsavel_reuniao),

    fase        = COALESCE(NULLIF(EXCLUDED.fase,''),        negocios.fase),
    pipeline    = COALESCE(NULLIF(EXCLUDED.pipeline,''),    negocios.pipeline),
    tipo_venda  = COALESCE(NULLIF(EXCLUDED.tipo_venda,''),  negocios.tipo_venda),
    motivo_perda= COALESCE(NULLIF(EXCLUDED.motivo_perda,''),negocios.motivo_perda),

    fonte        = COALESCE(NULLIF(EXCLUDED.fonte,''),       negocios.fonte),
    lead_fonte   = COALESCE(NULLIF(EXCLUDED.lead_fonte,''),  negocios.lead_fonte),
    utm_source   = COALESCE(NULLIF(EXCLUDED.utm_source,''),  negocios.utm_source),
    utm_medium   = COALESCE(NULLIF(EXCLUDED.utm_medium,''),  negocios.utm_medium),
    utm_campaign = COALESCE(NULLIF(EXCLUDED.utm_campaign,''),negocios.utm_campaign),
    utm_content  = COALESCE(NULLIF(EXCLUDED.utm_content,''), negocios.utm_content),
    utm_term     = COALESCE(NULLIF(EXCLUDED.utm_term,''),    negocios.utm_term),

    updated_at = now()

  RETURNING * INTO result;

  RETURN result;
END;
$$;

COMMENT ON FUNCTION upsert_negocio_by_bitrix_id(jsonb) IS
  'Upsert por bitrix_id. v3: derivação de flags usa parse_flex_date() em vez
   de checar string crua, evitando falso-positivo quando Make manda "".';

-- Backfill: corrige no_show=true sem data_noshow real, para registros com data_reuniao_realizada
-- (não toca em registros perdidos sem reunião — esses podem ter cenário ambíguo)
UPDATE negocios
SET no_show = false, updated_at = now()
WHERE no_show = true
  AND data_noshow IS NULL
  AND data_reuniao_realizada IS NOT NULL
  AND fase IN ('Em Negociação', 'Em Negociação (Quente)', 'Reunião de Vendas',
               'Vendas Realizadas / Vendas Comercial', 'Vendas Realizadas / Vendas Relacionamento',
               'Venda realizada');

-- Backfill: corrige reuniao_realizada=true sem data_reuniao_realizada
UPDATE negocios
SET reuniao_realizada = false, updated_at = now()
WHERE reuniao_realizada = true
  AND data_reuniao_realizada IS NULL;
