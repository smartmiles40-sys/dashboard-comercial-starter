-- =============================================================================
-- CONTRATO DE DADOS do dashboard — rode ISTO no seu Supabase primeiro.
-- (Painel do Supabase → SQL Editor → New query → cole tudo → Run.)
-- Depois rode o seed.sql se quiser popular com os dados de exemplo.
--
-- São 3 tabelas:
--   negocios      → cada lead/negócio no funil comercial (alimenta quase tudo)
--   investimentos → mídia paga por mês/canal (ROAS, CAC na página Marketing)
--   profiles      → papel do usuário (admin/membro), ligado ao Supabase Auth
--
-- Seguro rodar mais de uma vez (create if not exists / idempotente).
-- =============================================================================

-- ─── negocios ────────────────────────────────────────────────────────────────
create table if not exists public.negocios (
  id                 text primary key,          -- id do seu CRM (ou uuid)
  nome               text,                       -- nome do negócio/lead
  fonte              text,                       -- origem: "Meta Ads", "Google Ads"...
  pipeline           text,                       -- ex.: "comercial"
  fase               text,                       -- etapa atual (texto livre)
  vendedor           text,                       -- closer responsável
  sdr                text,                       -- pré-vendas
  valor              numeric default 0,          -- ticket da venda (0 se não vendeu)
  data_lead          date,                       -- quando o lead entrou
  mql                boolean default false,
  data_mql           date,
  sql_qualificado    boolean default false,
  data_sql           date,
  reuniao_agendada   boolean default false,
  data_reuniao       date,
  reuniao_realizada  boolean default false,
  no_show            boolean default false,
  venda              boolean default false,
  data_venda         date,
  created_at         timestamptz not null default now()
);

create index if not exists negocios_data_lead_idx on public.negocios (data_lead);
create index if not exists negocios_fonte_idx     on public.negocios (fonte);
create index if not exists negocios_vendedor_idx  on public.negocios (vendedor);

-- ─── investimentos ───────────────────────────────────────────────────────────
create table if not exists public.investimentos (
  id            text primary key,
  mes           text not null,        -- 'YYYY-MM'
  canal         text not null,        -- "Meta Ads", "Google Ads"...
  valor         numeric not null default 0,
  leads_gerados integer
);

-- ─── profiles (papel do usuário) ─────────────────────────────────────────────
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  nome       text,
  email      text,
  role       text not null default 'membro',   -- 'admin' | 'membro'
  created_at timestamptz not null default now()
);

-- =============================================================================
-- SEGURANÇA (RLS) — libera LEITURA só para quem está logado (Supabase Auth).
-- A escrita nas tabelas de dados fica por conta do seu backend/automação
-- (n8n com a service_role, que ignora RLS). Ajuste conforme sua necessidade.
-- =============================================================================
alter table public.negocios      enable row level security;
alter table public.investimentos enable row level security;
alter table public.profiles      enable row level security;

drop policy if exists "leitura autenticada" on public.negocios;
create policy "leitura autenticada" on public.negocios
  for select to authenticated using (true);

drop policy if exists "leitura autenticada" on public.investimentos;
create policy "leitura autenticada" on public.investimentos
  for select to authenticated using (true);

drop policy if exists "perfil próprio" on public.profiles;
create policy "perfil próprio" on public.profiles
  for select to authenticated using (auth.uid() = id);

-- =============================================================================
-- REALTIME (opcional) — deixa o dashboard atualizar sozinho quando um registro
-- muda. Comente se não for usar.
-- =============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'negocios'
  ) then
    alter publication supabase_realtime add table public.negocios;
  end if;
end $$;
