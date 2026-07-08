-- Tabela para salvar os valores planejados por mês
CREATE TABLE IF NOT EXISTS planejamento_mensal (
  id              uuid    DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_ano         text    NOT NULL UNIQUE,   -- '2026-04'

  -- Premissas Marketing
  investimento        numeric,
  leads               integer,

  -- Premissas Pré-venda
  mql                 integer,
  reuniao_marcada     integer,
  reuniao_realizada   integer,

  -- Premissas Venda
  vendas              integer,
  faturamento         numeric,
  ltv_recompra        numeric  DEFAULT 2,

  -- Premissas de Resultado
  margem_contribuicao numeric,   -- 0-100 (%)

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE planejamento_mensal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "autenticados podem tudo em planejamento"
  ON planejamento_mensal FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
