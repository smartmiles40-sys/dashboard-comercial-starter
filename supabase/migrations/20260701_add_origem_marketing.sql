-- Classifica cada negócio pela ORIGEM DE MARKETING lida do utm_content:
--   'STFV'   quando o utm_content contém "stfv" (agência Se Tu For, Eu Vou)
--   'V4'     quando contém "v4"                 (agência parceira V4)
--   'Outros' para todo o resto (inclui utm_content vazio/nulo)
--
-- Coluna GERADA (STORED): recalcula sozinha a cada insert/update do upsert e
-- já preenche RETROATIVAMENTE todas as linhas existentes. A expressão é
-- immutable (lower()+LIKE), então não depende de DateStyle/locale e é aceita
-- como generated column. STFV é testado antes de V4 (prioridade se coincidir).

ALTER TABLE public.negocios
  ADD COLUMN IF NOT EXISTS origem_marketing text
  GENERATED ALWAYS AS (
    CASE
      WHEN lower(coalesce(utm_content, '')) LIKE '%stfv%' THEN 'STFV'
      WHEN lower(coalesce(utm_content, '')) LIKE '%v4%'   THEN 'V4'
      ELSE 'Outros'
    END
  ) STORED;

-- Filtro rápido quando você quiser só o que é de marketing (STFV ou V4):
--   SELECT * FROM public.negocios WHERE origem_marketing IN ('STFV','V4');
