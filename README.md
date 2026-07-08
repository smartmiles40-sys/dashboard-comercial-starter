# Dashboard Comercial — Starter

Um **dashboard comercial** (CRM/vendas + marketing) em React, com a **lógica dos
KPIs já pronta** e **dados de exemplo embutidos** — abre e já mostra números.
A ideia é você clonar, ver funcionando na hora, e depois **plugar o seu Supabase**
trocando um arquivo `.env`. Toda a regra de negócio vem documentada e desacoplada
do banco, então dá pra adaptar ao seu funil.

> **Roda sem configurar nada.** Enquanto não houver um Supabase no `.env`, o app
> usa os dados de exemplo de `src/lib/sampleData.ts` (modo demonstração). Assim
> você vê o dashboard antes de mexer em banco.

---

## ✨ O que já vem funcionando

- **Dashboard** (`/`): faturamento, ticket médio, leads, conversão, reuniões,
  no-show, comparecimento, vendas + **funil de vendas** + **leads por origem** + tabela
- **Marketing** (`/marketing`): investimento, **ROAS**, **CAC**, custo por lead,
  investimento por canal
- **Rank** (`/rank`): pódio + placar de vendedores por faturamento
- **Login** (Supabase Auth) + rota protegida + papel `admin`/`membro`
- Páginas **Metas, Planejamento, Expedições, Configurações**: deixadas como
  _placeholder_ (mesmo padrão) para você preencher

Stack: **Vite · React 18 · TypeScript · Tailwind · shadcn/ui (Radix) · TanStack
Query · Recharts · Supabase**. Tema claro/escuro, layout com sidebar recolhível.

---

## 🚀 Rodando localmente

Pré-requisito: **Node 18+** (recomendado 20+).

```bash
npm install
npm run dev        # abre em http://localhost:8080  (modo demonstração)
```

> Em `dev`, a rota protegida te deixa entrar **sem login** para ver o esqueleto
> na hora (`src/components/ProtectedRoute.tsx`). No build de produção o login vale.

Outros comandos:

```bash
npm run build      # build de produção (dist/)
npm run preview    # serve o build
npm run lint       # ESLint
node scripts/generate-demo-data.mjs   # regenera os dados de exemplo + seed.sql
```

---

## 🔌 Conectando o seu Supabase (3 passos)

1. **Crie o projeto** em [supabase.com](https://supabase.com) e rode o schema:
   - Painel → **SQL Editor** → cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   - (opcional, para ver a demo com dados) rode também [`supabase/seed.sql`](supabase/seed.sql).
2. **Pegue as chaves** em **Project Settings → API** e crie o `.env`:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL="https://SEU-PROJECT-ID.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="sua-anon-key-publica"
   ```
3. **Reinicie** o `npm run dev`. O aviso de "modo demonstração" some e o dashboard
   passa a ler do **seu** banco. Crie usuários em **Authentication → Users** para o login.

> Depois de ajustar/expandir as tabelas, **regenere os tipos**:
> ```bash
> npx supabase gen types typescript --project-id SEU_PROJECT_ID > src/integrations/supabase/types.ts
> ```

---

## 🧩 Contrato de dados

O dashboard espera 3 tabelas (definidas em [`supabase/schema.sql`](supabase/schema.sql)):

| Tabela | Para quê | Campos-chave |
|---|---|---|
| `negocios` | cada lead/negócio no funil (alimenta quase tudo) | `fonte`, `vendedor`, `valor`, flags do funil (`mql`, `sql_qualificado`, `reuniao_agendada`, `reuniao_realizada`, `no_show`, `venda`) + as datas de cada etapa |
| `investimentos` | mídia paga por mês/canal (ROAS, CAC) | `mes` (`YYYY-MM`), `canal`, `valor` |
| `profiles` | papel do usuário logado | `id` (= `auth.users`), `role` (`admin`/`membro`) |

Basta que os **seus** dados cheguem nesse formato (via importação, ETL ou automação)
que os KPIs acendem. Se o seu funil tiver etapas diferentes, ajuste as flags no
schema e a lógica em `src/lib/kpis.ts`.

## 🧮 De onde vem cada KPI

Toda a conta está em **`src/lib/kpis.ts`** (funções puras, sem banco):

| KPI | Cálculo |
|---|---|
| Faturamento | soma de `valor` onde `venda = true` |
| Vendas | contagem de `venda = true` |
| Ticket médio | faturamento ÷ vendas |
| Leads / MQL / SQL | contagem de linhas / `mql` / `sql_qualificado` |
| Conversão | vendas ÷ leads |
| Reuniões realizadas / No-show | contagem de `reuniao_realizada` / `no_show` |
| Comparecimento | reuniões realizadas ÷ agendadas |
| Funil | os 6 estágios acima, em cascata |
| ROAS | faturamento ÷ investimento |
| CAC | investimento ÷ vendas |
| Rank | agrupa por `vendedor`, soma faturamento |

O filtro de mês (`src/lib/dateUtils.ts`) usa a **data do lead** como referência —
troque para `data_venda` se preferir medir por fechamento.

---

## 🏗️ Arquitetura (como o dado chega)

```
  CRM (ex.: Bitrix24) ─┐
                       ├─▶  n8n (webhooks/APIs)  ─▶  Supabase (Postgres)  ─▶  este Dashboard (React)
  Ads (ex.: Meta Ads) ─┘        normaliza/upsert        tabelas + RLS          lê + realtime
```

- Uma automação (ex.: **n8n**) recebe eventos do CRM e métricas de anúncios,
  normaliza e faz *upsert* nas tabelas do Supabase.
- O **Supabase** guarda e serve os dados (com **Realtime** opcional: o painel
  atualiza sozinho quando um registro muda).
- Este **dashboard** só **lê** e apresenta.

Os conectores (n8n/CRM/Ads) **não** vêm no starter — cada empresa liga as suas
fontes. O que fica pronto é a apresentação + a lógica dos KPIs.

---

## 📁 Estrutura

```
src/
├─ pages/               # uma página por rota
│  ├─ Index.tsx         #  Dashboard (KPIs + funil + origem + tabela)  ← com lógica
│  ├─ Marketing.tsx     #  ROAS / CAC / investimento                    ← com lógica
│  ├─ Rank.tsx          #  ranking de vendedores                        ← com lógica
│  ├─ Metas / Planejamento / Expedicoes / Configuracoes  # placeholders
│  └─ Login.tsx  NotFound.tsx
├─ hooks/useNegocios.ts # busca negocios/investimentos (Supabase OU dados de exemplo)
├─ lib/
│  ├─ kpis.ts           # ← a lógica dos KPIs (funções puras)
│  ├─ dateUtils.ts      # filtro por mês
│  └─ sampleData.ts     # dados de exemplo (GERADO — não editar à mão)
├─ components/
│  ├─ dashboard/        # KpiCard, FunnelBars, FonteChart, DealsTable, MonthPicker…
│  ├─ layout/DashboardLayout.tsx
│  └─ ui/               # shadcn/ui (Radix)
├─ contexts/AuthContext.tsx
└─ integrations/supabase/{client,types}.ts
supabase/
├─ schema.sql           # crie as tabelas (rode primeiro)
└─ seed.sql             # dados de exemplo p/ o banco (rode depois; GERADO)
scripts/generate-demo-data.mjs   # gera sampleData.ts + seed.sql (sincronizados)
```

## 🛠️ Estendendo (ex.: preencher a página Metas)

1. Crie um hook de dados em `src/hooks/` (siga o padrão de `useNegocios.ts`).
2. Ponha a conta em `src/lib/kpis.ts` (função pura, fácil de testar).
3. Na página, troque o `<SectionPlaceholder />` pelos seus cards/gráficos.
4. Item novo no menu? Edite `navItems` em `src/components/dashboard/Sidebar.tsx`
   e adicione a rota em `src/App.tsx`.

## 🎨 Trocando a identidade

- **Cores:** tokens `--brand-*` em `src/index.css` (`:root` e `.dark`) + `brand.*`
  em `tailwind.config.ts`. Tudo deriva daí.
- **Fontes:** `index.html` (Google Fonts) + `tailwind.config.ts`.
- **Nome/logo:** `index.html` e o topo do `Sidebar.tsx`.

## ☁️ Deploy (Vercel/Netlify/…)

Framework **Vite** (build `npm run build`, saída `dist`). Adicione
`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` nas variáveis de ambiente do host.

---

## 🔒 Segurança

- Use **sempre** a chave `anon` (pública) no front. **Nunca** a `service_role`
  (secreta) — ela ignora RLS e dá acesso total; fica só no backend/automação.
- O `schema.sql` já liga **RLS** liberando leitura só para usuários autenticados.
- O `.env` real está no `.gitignore`. Não commite credenciais.

---

Starter compartilhado como base para replicação. Adapte à vontade — dados, chaves
e integrações são responsabilidade de quem implanta.
