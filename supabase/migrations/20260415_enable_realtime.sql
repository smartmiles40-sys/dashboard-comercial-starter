-- Habilita Realtime para as tabelas principais do dashboard.
-- Sem isso, o Supabase NÃO envia eventos via WebSocket (postgres_changes).

-- REPLICA IDENTITY FULL permite que o payload do Realtime inclua
-- os valores antigos (OLD) em UPDATE/DELETE — necessário para detectar
-- transições como "data_venda passou de NULL para preenchido".
ALTER TABLE public.negocios REPLICA IDENTITY FULL;
ALTER TABLE public.metas_config REPLICA IDENTITY FULL;

-- Adiciona as tabelas à publicação supabase_realtime.
-- Se já existirem, os comandos serão ignorados pelo IF NOT EXISTS implícito
-- do Supabase (versões recentes). Em versões mais antigas, rode manualmente
-- no SQL Editor caso dê erro de "already member".
ALTER PUBLICATION supabase_realtime ADD TABLE public.negocios;
ALTER PUBLICATION supabase_realtime ADD TABLE public.metas_config;
