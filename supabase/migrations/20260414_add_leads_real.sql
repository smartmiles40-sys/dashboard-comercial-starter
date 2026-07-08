-- Adiciona campo para leads realizado manual
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS leads_real integer;

-- Custo por Lead manual
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS cpl numeric;

-- Percentuais de conversão (planejado)
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS pct_lead_mql numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS pct_mql_rm numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS pct_rm_rr numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS pct_rr_venda numeric;

-- Ticket médio manual
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS ticket_medio numeric;

-- Dimensionamento comercial
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS cap_lead_dia numeric DEFAULT 40;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS cap_reuniao_dia numeric DEFAULT 4;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS dim_pre_venda_real numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS dim_closer_real numeric;
