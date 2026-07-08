-- Overrides manuais por mês exibidos no Dashboard (Performance Comercial).
-- Substitui o localStorage de useManualInvestimento e useManualLeads.

CREATE TABLE IF NOT EXISTS dashboard_overrides_mensal (
  mes_ano       text         PRIMARY KEY,                -- 'YYYY-MM'
  investimento  numeric      NULL,                       -- custo de mídia manual
  leads_manual  integer      NULL CHECK (leads_manual IS NULL OR leads_manual >= 0),
  updated_at    timestamptz  NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION dashboard_overrides_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS dashboard_overrides_updated_at ON dashboard_overrides_mensal;
CREATE TRIGGER dashboard_overrides_updated_at
  BEFORE UPDATE ON dashboard_overrides_mensal
  FOR EACH ROW EXECUTE FUNCTION dashboard_overrides_set_updated_at();

ALTER TABLE dashboard_overrides_mensal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "autenticados podem tudo em dashboard_overrides_mensal"
  ON dashboard_overrides_mensal FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
