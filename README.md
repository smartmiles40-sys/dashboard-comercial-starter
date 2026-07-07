# Dashboard Comercial — Starter (esqueleto)

Esqueleto de um **dashboard comercial** (CRM/vendas + marketing) em React.
É a **casca** de um dashboard maior que já roda em produção: aqui vão a estrutura,
o layout, o design system e o fluxo de login — **sem a lógica de negócio e sem
banco de dados nenhum conectado**. A ideia é você clonar, plugar o **seu**
Supabase e construir as suas telas em cima desta base.

> **Por que "esqueleto"?** O projeto original está ligado a um Supabase e a um
> CRM específicos. Este starter foi **limpo de propósito**: nenhuma chave,
> nenhum dado e nenhuma tabela de negócio vêm junto. Você monta o seu.

---

## 🧱 O que vem pronto

- ⚡ **Vite + React 18 + TypeScript**
- 🎨 **Tailwind CSS** com um **design system** completo (modo claro/escuro, paleta
  de marca em tokens, gradientes, glows, animações) — em `src/index.css` e `tailwind.config.ts`
- 🧩 **shadcn/ui** (Radix) — ~50 componentes de UI prontos em `src/components/ui/`
- 🧭 **Layout de dashboard**: sidebar recolhível + cabeçalho de página padronizado
- 🔐 **Autenticação** via **Supabase Auth** (login por e-mail/senha) + rota protegida
  e papel de usuário (`admin` / `membro`) lido da tabela `profiles`
- 🔀 **React Router** com code-splitting por página
- 📦 **TanStack Query** já configurado (cache/refetch) para você buscar dados
- 🌗 Tema escuro por padrão, com toggle claro/escuro

## 🚫 O que **não** vem (você constrói)

- Nenhuma chave de API, `.env` ou credencial
- Nenhuma tabela de negócio (vendas, leads, metas, etc.) — só um `profiles` de exemplo
- Os KPIs, gráficos e tabelas — as páginas trazem **placeholders** com um "TODO"
- Os workflows de integração (n8n, CRM, Meta Ads) — veja a seção de arquitetura

---

## 🚀 Rodando localmente

Pré-requisito: **Node 18+** (recomendado 20+).

```bash
# 1. instale as dependências
npm install

# 2. rode em modo dev — abre em http://localhost:8080
npm run dev
```

> Em modo `dev`, a rota protegida deixa você entrar **sem login** para ver o
> esqueleto na hora (veja `src/components/ProtectedRoute.tsx`). No build de
> produção o login é exigido normalmente.

Para o **login funcionar** (e para buscar dados), configure o Supabase:

```bash
cp .env.example .env
# edite o .env com a URL e a chave anon do SEU projeto Supabase
```

Outros comandos:

```bash
npm run build     # build de produção (gera dist/)
npm run preview   # serve o build localmente
npm run lint      # ESLint
```

---

## 🔌 Conectando o seu Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (tem plano gratuito).
2. Em **Project Settings → API**, copie:
   - a **Project URL** → `VITE_SUPABASE_URL`
   - a chave **anon / publishable** (pública) → `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Cole no seu `.env`.
4. Crie as tabelas que você precisa. Para o login/perfil, uma tabela mínima:

   ```sql
   create table public.profiles (
     id uuid primary key references auth.users on delete cascade,
     nome text,
     email text,
     role text not null default 'membro',   -- 'admin' | 'membro'
     created_at timestamptz not null default now()
   );
   alter table public.profiles enable row level security;

   -- cada usuário lê o próprio perfil
   create policy "perfil próprio" on public.profiles
     for select using (auth.uid() = id);
   ```

5. Crie usuários em **Authentication → Users** (ou habilite sign-up) e insira a
   linha correspondente em `profiles`.
6. Depois de criar suas tabelas, **regenere os tipos** para ter autocomplete/segurança de tipo:

   ```bash
   npx supabase gen types typescript --project-id SEU_PROJECT_ID > src/integrations/supabase/types.ts
   ```

> 🔒 **Segurança:** use **sempre** a chave `anon` (pública) no front. **Nunca**
> coloque a `service_role` (secreta) no código do navegador — ela ignora RLS e dá
> acesso total. Proteja seus dados com **Row Level Security (RLS)** no Supabase.

---

## 🏗️ Como o dashboard "de verdade" funciona (arquitetura)

O original segue este padrão de **pipeline de dados** — replique o que fizer sentido:

```
  CRM (ex.: Bitrix24) ─┐
                       ├─▶  n8n (webhooks / APIs)  ─▶  Supabase (Postgres)  ─▶  este Dashboard (React)
  Ads (ex.: Meta Ads) ─┘         normaliza/upsert         tabelas + RLS          lê + realtime
```

- **n8n** (automação) recebe eventos do CRM por *webhook* e busca métricas de
  anúncios pela API, normaliza e faz *upsert* nas tabelas do Supabase.
- **Supabase** guarda os dados (Postgres) e serve o app via API + **Realtime**
  (o dashboard atualiza sozinho quando um registro muda).
- **Este dashboard** só **lê** o Supabase e apresenta KPIs, funil, ranking, metas.

Neste starter, os conectores (n8n/CRM/Ads) **não** vêm inclusos — cada empresa
liga as suas próprias fontes. O que fica pronto é a camada de apresentação.

---

## 📁 Estrutura do projeto

```
src/
├─ main.tsx                     # ponto de entrada
├─ App.tsx                      # providers + rotas
├─ index.css                    # design system (tokens, animações) ← comece a marca aqui
├─ components/
│  ├─ ui/                       # shadcn/ui (Radix) — base reutilizável
│  ├─ layout/
│  │  └─ DashboardLayout.tsx    # sidebar + área de conteúdo
│  ├─ dashboard/
│  │  ├─ Sidebar.tsx            # navegação (edite os itens do menu aqui)
│  │  ├─ PageHeader.tsx         # cabeçalho padrão de página
│  │  └─ SectionPlaceholder.tsx # bloco "a construir" (troque pelo seu conteúdo)
│  └─ ProtectedRoute.tsx        # guarda de rota (exige login em produção)
├─ contexts/
│  └─ AuthContext.tsx           # sessão + perfil + papel do usuário
├─ integrations/supabase/
│  ├─ client.ts                 # client do Supabase (lê do .env)
│  └─ types.ts                  # tipos do banco (regenere com a CLI)
└─ pages/                       # uma página por rota — hoje só placeholders
   ├─ Index.tsx  Marketing.tsx  Metas.tsx  Rank.tsx
   ├─ Planejamento.tsx  Expedicoes.tsx  Configuracoes.tsx
   └─ Login.tsx  NotFound.tsx
```

## 🛠️ Construindo uma página (o fluxo)

1. Crie um hook de dados em `src/hooks/`, por exemplo `useVendas.ts`, que busca do
   Supabase com TanStack Query:

   ```ts
   import { useQuery } from "@tanstack/react-query";
   import { supabase } from "@/integrations/supabase/client";

   export function useVendas() {
     return useQuery({
       queryKey: ["vendas"],
       queryFn: async () => {
         const { data, error } = await supabase.from("vendas").select("*");
         if (error) throw error;
         return data;
       },
     });
   }
   ```

2. Na página (ex.: `src/pages/Index.tsx`), troque os `<SectionPlaceholder />`
   pelos seus componentes reais (cards de KPI, gráficos do **Recharts**, tabelas…).
3. Precisa de um item novo no menu? Adicione em `navItems` no `Sidebar.tsx` e crie
   a rota correspondente em `App.tsx`.

## 🎨 Trocando a identidade visual

- **Cores:** edite os tokens `--brand-*` em `src/index.css` (blocos `:root` e `.dark`)
  e os valores `brand.*` em `tailwind.config.ts`. Todo o resto (cards, gradientes,
  glows) deriva daí.
- **Fontes:** definidas no `index.html` (Google Fonts) e mapeadas em `tailwind.config.ts`
  (`font-display`, `font-sans`, `font-mono`).
- **Nome/logo:** troque em `index.html` (título) e no cabeçalho do `Sidebar.tsx`.

---

## ☁️ Deploy

Funciona em qualquer host de site estático (Vercel, Netlify, Cloudflare Pages…).
Na **Vercel**, por exemplo:

1. Importe o repositório.
2. Framework: **Vite** (build `npm run build`, saída `dist`).
3. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_PUBLISHABLE_KEY` (as mesmas do seu `.env`).
4. Deploy.

---

## 📄 Licença / uso

Starter interno compartilhado como base para replicação. Adapte à vontade.
Os dados, chaves e integrações são responsabilidade de quem implanta.
