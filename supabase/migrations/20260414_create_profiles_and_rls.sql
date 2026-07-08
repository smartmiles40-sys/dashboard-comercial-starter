-- ============================================================================
-- 1. Tabela profiles (se não existir)
-- ============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome       TEXT,
  email      TEXT,
  role       TEXT NOT NULL DEFAULT 'membro',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Qualquer usuário autenticado pode ver todos os perfis (necessário para admin listar)
CREATE POLICY "Authenticated users can view profiles"
  ON profiles FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Usuário pode atualizar o próprio perfil
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Admins podem atualizar qualquer perfil (promover/rebaixar)
CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Inserir perfil (trigger de auth ou signup)
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Trigger: cria perfil automaticamente ao fazer signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, nome, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    'membro'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Só cria o trigger se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION handle_new_user();
  END IF;
END;
$$;

-- Backfill: criar perfis para usuários existentes que não têm
INSERT INTO profiles (id, email, role)
SELECT id, email, 'membro'
FROM auth.users
WHERE id NOT IN (SELECT id FROM profiles)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. RLS na tabela negocios
-- ============================================================================

ALTER TABLE negocios ENABLE ROW LEVEL SECURITY;

-- Leitura: qualquer usuário autenticado pode ver todos os negócios
CREATE POLICY "Authenticated users can view negocios"
  ON negocios FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Inserção: qualquer usuário autenticado
CREATE POLICY "Authenticated users can insert negocios"
  ON negocios FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Atualização: qualquer usuário autenticado
CREATE POLICY "Authenticated users can update negocios"
  ON negocios FOR UPDATE
  USING (auth.uid() IS NOT NULL);

-- Deleção: apenas admins
CREATE POLICY "Only admins can delete negocios"
  ON negocios FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 3. Índices faltantes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_negocios_data_venda_realizada
  ON negocios (data_venda_realizada)
  WHERE data_venda_realizada IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_negocios_data_venda
  ON negocios (data_venda)
  WHERE data_venda IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_negocios_lead_fonte
  ON negocios (lead_fonte)
  WHERE lead_fonte IS NOT NULL;
