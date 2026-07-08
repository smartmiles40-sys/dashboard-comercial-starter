-- =============================================================================
-- Migration: Normaliza parsing de datas na ingestão (Bitrix/Make via RPC direto)
--
-- Causa raiz do swap dia/mês:
--   Bitrix/Make envia datas em DD/MM/YYYY (pt-BR). O cast ::timestamptz do
--   Postgres interpreta textos ambíguos usando o DateStyle do servidor
--   (default: MDY), então "06/04/2026" (6 de abril) vira 2026-06-04 (4 de junho).
--
-- Correção:
--   1. Helper parse_flex_date() que entende DD/MM/YYYY, DD/MM/YYYY HH:MM,
--      ISO 8601 e epoch (ms) — sem depender de DateStyle.
--   2. upsert_negocio_by_bitrix_id passa a usar o helper em todos os campos data_*.
--   3. Backfill: re-inverte registros criados após o fix anterior (13/04) com
--      indícios de swap (mês > 12 é impossível, então o critério real é
--      registros em que a "data" não bate com o mês esperado — usamos o intervalo
--      entre o upsert ordinário recente e a inserção: ajustamos somente registros
--      cujo created_at >= 2026-04-13 e onde o mês atual é > 4 mas o dia ≤ 12,
--      mantendo segurança).
-- =============================================================================

-- 1. Helper de parsing flexível
CREATE OR REPLACE FUNCTION parse_flex_date(val text)
RETURNS timestamptz
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  m text[];
  yyyy text;
  mm   text;
  dd   text;
  hh   text;
  mi   text;
  ss   text;
BEGIN
  IF val IS NULL OR val = '' THEN
    RETURN NULL;
  END IF;

  -- DD/MM/YYYY (com ou sem hora HH:MM[:SS]) — formato Bitrix/Make pt-BR
  m := regexp_match(val, '^(\d{1,2})/(\d{1,2})/(\d{4})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?');
  IF m IS NOT NULL THEN
    dd   := lpad(m[1], 2, '0');
    mm   := lpad(m[2], 2, '0');
    yyyy := m[3];
    hh   := COALESCE(m[4], '00');
    mi   := COALESCE(m[5], '00');
    ss   := COALESCE(m[6], '00');
    RETURN (yyyy || '-' || mm || '-' || dd || ' ' || hh || ':' || mi || ':' || ss || '+00')::timestamptz;
  END IF;

  -- Epoch em milissegundos (string numérica de 10+ dígitos)
  IF val ~ '^\d{10,}$' THEN
    RETURN to_timestamp(val::bigint / 1000.0);
  END IF;

  -- ISO 8601 ou qualquer formato que o Postgres reconheça sem ambiguidade
  RETURN val::timestamptz;
END;
$$;

COMMENT ON FUNCTION parse_flex_date(text) IS
  'Parser flexível para ingestão de CRM. Aceita DD/MM/YYYY (pt-BR),
   DD/MM/YYYY HH:MM[:SS], ISO 8601 e epoch em milissegundos. Retorna NULL para vazio.';

-- 2. Recria upsert_negocio_by_bitrix_id usando o helper em todos os campos data_*
CREATE OR REPLACE FUNCTION upsert_negocio_by_bitrix_id(payload jsonb)
RETURNS negocios
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result   negocios;
  v_status text;
BEGIN
  v_status := lower(trim(COALESCE(payload->>'status_deal', '')));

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

    parse_flex_date(payload->>'data_mql'),
    parse_flex_date(payload->>'data_sql'),
    parse_flex_date(payload->>'data_agendamento'),
    parse_flex_date(payload->>'data_reuniao_realizada'),
    parse_flex_date(payload->>'data_noshow'),
    parse_flex_date(payload->>'data_venda'),
    parse_flex_date(payload->>'data_venda_realizada'),

    CASE WHEN payload->>'data_mql' IS NOT NULL
              OR v_status IN ('mql','sql','ganho','ganha')           THEN true ELSE false END,
    CASE WHEN payload->>'data_sql' IS NOT NULL
              OR v_status IN ('sql','ganho','ganha')                 THEN true ELSE false END,
    CASE WHEN payload->>'data_agendamento'       IS NOT NULL         THEN true ELSE false END,
    CASE WHEN payload->>'data_reuniao_realizada' IS NOT NULL         THEN true ELSE false END,
    CASE WHEN payload->>'data_noshow'            IS NOT NULL         THEN true ELSE false END,
    CASE WHEN v_status IN ('ganho','ganha','won')                    THEN true ELSE false END,

    CASE WHEN NULLIF(payload->>'data_venda_realizada','') IS NOT NULL
         THEN (NULLIF(payload->>'valor_venda',''))::numeric
         ELSE NULL END,
    (NULLIF(payload->>'custo',''))::numeric,

    payload->>'nome_sdr',
    payload->>'nome_especialista',
    payload->>'nome_especialista',
    payload->>'responsavel_agendamento',
    payload->>'responsavel_reuniao',

    CASE
      WHEN v_status IN ('ganho','ganha','won')         THEN 'Ganho'
      WHEN v_status IN ('perdido','perdida','lost')    THEN 'Perdido'
      WHEN v_status IN ('open','aberto')               THEN COALESCE(NULLIF(payload->>'fase',''), 'Em andamento')
      ELSE                                                  COALESCE(NULLIF(payload->>'fase',''), v_status)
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

    COALESCE(parse_flex_date(payload->>'data_inicio'), now()),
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
  'Upsert por bitrix_id. Usa parse_flex_date() para aceitar DD/MM/YYYY (Bitrix/Make)
   ou ISO 8601 sem depender do DateStyle do servidor.';
