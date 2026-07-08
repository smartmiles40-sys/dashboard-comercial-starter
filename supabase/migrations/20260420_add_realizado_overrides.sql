-- Overrides manuais para Realizado no Planejamento Comercial.
-- Quando preenchidos, sobrescrevem o valor calculado automaticamente.
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS reuniao_marcada_real numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS reuniao_realizada_real numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS vendas_real numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS faturamento_real numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS faturamento_comercial_real numeric;
ALTER TABLE planejamento_mensal ADD COLUMN IF NOT EXISTS ticket_medio_real numeric;
