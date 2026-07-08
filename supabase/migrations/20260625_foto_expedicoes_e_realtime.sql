-- Sprint jun/2026:
--   1) Foto automática nas expedições (URL vinda da web)
--   2) Ampliar o Realtime para as novas funcionalidades do dashboard

-- ─── 1. Foto da expedição ──────────────────────────────────────────────────────
-- A imagem é resolvida automaticamente por destino no front (busca web);
-- esta coluna guarda o override manual / o cache da URL escolhida.
ALTER TABLE public.expedicoes
  ADD COLUMN IF NOT EXISTS foto_url text;

-- ─── 2. Realtime para as tabelas que ganharam vida no dashboard ────────────────
-- REPLICA IDENTITY FULL → o payload do WebSocket inclui os valores antigos (OLD),
-- útil para detectar transições e para o front saber o que mudou.
ALTER TABLE public.expedicoes               REPLICA IDENTITY FULL;
ALTER TABLE public.planejamento_mensal      REPLICA IDENTITY FULL;
ALTER TABLE public.dashboard_overrides_mensal REPLICA IDENTITY FULL;
ALTER TABLE public.meta_ads_insights        REPLICA IDENTITY FULL;
ALTER TABLE public.settings                 REPLICA IDENTITY FULL;

-- Adiciona à publicação supabase_realtime de forma idempotente:
-- ALTER PUBLICATION ... ADD TABLE falha se a tabela já for membro, então
-- envolvemos cada um num bloco que ignora o erro "already member".
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'expedicoes',
    'planejamento_mensal',
    'dashboard_overrides_mensal',
    'meta_ads_insights',
    'settings'
  ] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION
      WHEN duplicate_object THEN NULL;  -- já estava na publicação
      WHEN others THEN NULL;            -- tolera variações de versão do Supabase
    END;
  END LOOP;
END $$;
