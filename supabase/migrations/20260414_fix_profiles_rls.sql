-- ============================================================================
-- FIX: Recursão infinita nas policies de profiles
-- ============================================================================

-- 1. Dropar policies problemáticas
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

-- 2. Função auxiliar para verificar role sem RLS (evita recursão)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 3. Recriar policies sem recursão

-- SELECT: qualquer autenticado pode ver todos os perfis
CREATE POLICY "profiles_select"
  ON profiles FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- INSERT: usuário pode inserir o próprio perfil
CREATE POLICY "profiles_insert"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- UPDATE próprio: usuário pode atualizar o próprio perfil
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- UPDATE admin: admin pode atualizar qualquer perfil (usa função SECURITY DEFINER)
CREATE POLICY "profiles_update_admin"
  ON profiles FOR UPDATE
  USING (is_admin());

-- DELETE: apenas admins
CREATE POLICY "profiles_delete_admin"
  ON profiles FOR DELETE
  USING (is_admin());

-- ============================================================================
-- Promover o primeiro usuário a admin (você)
-- ============================================================================
-- Roda como superuser na migration, então bypassa RLS
UPDATE profiles SET role = 'admin'
WHERE email = 'brunooliveira@agenciasetuforeuvou.com';
