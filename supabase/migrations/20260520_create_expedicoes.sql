-- Tabela de expedições (cadastro manual hoje; automação plugável depois)

CREATE TABLE IF NOT EXISTS expedicoes (
  id           uuid         DEFAULT gen_random_uuid() PRIMARY KEY,
  nome         text         NOT NULL,
  rota         text         NOT NULL DEFAULT '',
  inicio       date         NOT NULL,
  fim          date         NOT NULL,
  confirmados  integer      NOT NULL DEFAULT 0 CHECK (confirmados >= 0),
  capacidade   integer      NOT NULL DEFAULT 20 CHECK (capacidade > 0),
  cor          text         NOT NULL DEFAULT 'indigo'
               CHECK (cor IN ('emerald','indigo','amber','sky','violet','rose')),
  created_at   timestamptz  NOT NULL DEFAULT now(),
  updated_at   timestamptz  NOT NULL DEFAULT now(),

  CONSTRAINT expedicoes_datas_check CHECK (fim >= inicio)
);

CREATE INDEX IF NOT EXISTS idx_expedicoes_inicio ON expedicoes (inicio);

-- Trigger pra manter updated_at
CREATE OR REPLACE FUNCTION expedicoes_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS expedicoes_updated_at ON expedicoes;
CREATE TRIGGER expedicoes_updated_at
  BEFORE UPDATE ON expedicoes
  FOR EACH ROW EXECUTE FUNCTION expedicoes_set_updated_at();

-- RLS — mesmo padrão de planejamento_mensal: autenticados podem tudo
ALTER TABLE expedicoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "autenticados podem tudo em expedicoes"
  ON expedicoes FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
