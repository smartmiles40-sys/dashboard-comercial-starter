-- Tabela que recebe os dados da Meta Ads vindos do n8n (Graph API → Supabase).
-- Grão duplo:
--   nivel = 'anuncio'  -> 1 linha por anúncio por dia (alimenta Criativos, Métricas e Funil)
--   nivel = 'campanha' -> snapshot diário da verba por campanha (alimenta Investimento & Verba)
-- O n8n grava via PostgREST com upsert em `chave` (resolution=merge-duplicates),
-- então rodar o workflow várias vezes no mesmo dia é idempotente.

create table if not exists public.meta_ads_insights (
  id              uuid primary key default gen_random_uuid(),
  chave           text not null unique,         -- "<data>:<nivel>:<entity_id>"
  data            date not null,
  nivel           text not null,                -- 'anuncio' | 'campanha'

  account_id      text,
  campaign_id     text,
  campaign_name   text,
  adset_id        text,
  ad_id           text,
  ad_name         text,
  expedicao       text,                          -- inferida pelo nome da campanha/anúncio
  thumbnail_url   text,
  status          text,

  gasto           numeric  default 0,
  impressoes      bigint   default 0,
  alcance         bigint   default 0,
  frequencia      numeric  default 0,
  cliques         bigint   default 0,            -- inline_link_clicks
  cliques_todos   bigint   default 0,            -- clicks (todos)
  ctr             numeric  default 0,
  cpc             numeric  default 0,
  cpm             numeric  default 0,
  leads           bigint   default 0,
  cpl             numeric,
  landing         bigint   default 0,            -- landing_page_view
  conversoes      bigint   default 0,            -- purchase
  valor_conversao numeric  default 0,            -- receita (action_values purchase)
  roas            numeric,
  thruplay        bigint   default 0,
  verba_diaria    numeric,                       -- daily_budget da campanha (R$)

  atualizado_em   timestamptz default now()
);

create index if not exists idx_meta_ads_data       on public.meta_ads_insights (data);
create index if not exists idx_meta_ads_nivel       on public.meta_ads_insights (nivel);
create index if not exists idx_meta_ads_expedicao   on public.meta_ads_insights (expedicao);

-- RLS: dashboard lê (usuário autenticado); o n8n grava com a service_role, que ignora RLS.
alter table public.meta_ads_insights enable row level security;

drop policy if exists "leitura autenticada meta_ads" on public.meta_ads_insights;
create policy "leitura autenticada meta_ads"
  on public.meta_ads_insights
  for select
  to authenticated
  using (true);
