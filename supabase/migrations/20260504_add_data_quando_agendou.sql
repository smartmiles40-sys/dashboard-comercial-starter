-- =============================================================================
-- Migration: nova coluna data_quando_agendou
--
-- Contexto: até agora `data_agendamento` representava QUANDO a reunião vai
-- acontecer. Esse campo é frágil pra metrificar produtividade do SDR porque,
-- se o SDR marcou em abril uma reunião que vai acontecer em maio, o
-- agendamento conta no mês ERRADO (mês da reunião, não mês da marcação).
--
-- Solução: novo campo `data_quando_agendou` que registra a DATA EM QUE o SDR
-- realizou o agendamento. Vem do Bitrix (campo "Data_de_quando_agendou").
--
-- Exemplo: SDR marca dia 28/04 uma reunião pra 03/05. data_agendamento =
-- 2026-05-03; data_quando_agendou = 2026-04-28. Métrica de produtividade do
-- SDR usa data_quando_agendou.
-- =============================================================================

-- 1. Adiciona a coluna (date — Bitrix cria o campo como Data, sem hora)
ALTER TABLE negocios
  ADD COLUMN IF NOT EXISTS data_quando_agendou date;

COMMENT ON COLUMN negocios.data_quando_agendou IS
  'Data em que o SDR realizou o agendamento da reunião. Usado pra
   metrificar produtividade do SDR no mês correto (mês da marcação, não da
   reunião). Vem do Bitrix via Make (campo Data_de_quando_agendou).';

-- 2. Recria upsert_negocio_by_bitrix_id incluindo o novo campo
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
    data_noshow, data_venda, data_venda_realizada, data_quando_agendou,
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
    parse_flex_date(
      COALESCE(
        NULLIF(payload->>'data_quando_agendou', ''),
        NULLIF(payload->>'data_de_quando_agendou', '')
      )
    ),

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
    data_quando_agendou    = COALESCE(EXCLUDED.data_quando_agendou,    negocios.data_quando_agendou),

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
