# Dashboard Comercial

Cópia **completa do front-end** do nosso dashboard comercial (CRM/vendas +
marketing), para uma empresa parceira replicar. É o **mesmo código de produção**,
com a interface **idêntica** — só **sem as nossas credenciais e sem os dados**.
Você aponta para o **seu** Supabase e o painel funciona igual.

> **O que foi removido (só isso):** as chaves/segredos (`.env`), os scripts
> internos de manutenção e os dados. Todo o **front continua idêntico**.

---

## 📦 O que tem aqui

- **Front-end completo**: ~85 componentes, 24 hooks, 10 páginas
  (`/` Dashboard, `/marketing`, `/rank`, `/metas`, `/planejamento`,
  `/expedicoes`, `/resumo`, `/dados-recebidos`, `/configuracoes`, `/login`)
- **Design system** completo (Tailwind + tokens de marca, modo claro/escuro,
  animações) e **shadcn/ui** (Radix)
- **Login** por Supabase Auth + rota protegida + papel `admin`/`membro`
- **Realtime** (o painel atualiza sozinho quando um registro muda)
- **Migrations** do banco em `supabase/migrations/` — o schema para você recriar
  a mesma estrutura no seu Supabase

Stack: **Vite · React 18 · TypeScript · Tailwind · shadcn/ui · TanStack Query ·
Recharts · Supabase**.

---

## 🚀 Rodando localmente

Pré-requisito: **Node 18+** (recomendado 20+).

```bash
npm install
npm run dev        # http://localhost:8080
```

> Em `dev`, a rota protegida deixa entrar **sem login** para você ver a interface
> na hora (`src/components/ProtectedRoute.tsx`). Sem um Supabase configurado, as
> telas aparecem mas ficam **sem dados** (é esperado — configure o banco abaixo).

Outros comandos: `npm run build` (produção), `npm run preview`, `npm run lint`.

---

## 🔌 Ligando o seu Supabase

1. **Crie o projeto** em [supabase.com](https://supabase.com).
2. **Recrie o schema**: no painel → **SQL Editor**, rode os arquivos de
   `supabase/migrations/` (em ordem de data). Eles criam as tabelas, funções de
   upsert, RLS e realtime que o dashboard usa.
3. **Pegue as chaves** em **Project Settings → API** e crie o `.env`:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL="https://SEU-PROJECT-ID.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="sua-anon-key-publica"
   ```
4. **Reinicie** o `npm run dev`. Crie usuários em **Authentication → Users** para
   o login (e a linha correspondente na tabela `profiles`, com `role`).
5. **Popular os dados**: o dashboard lê a tabela `negocios` (e as demais). Traga
   os seus dados do seu CRM/ads para elas — veja a arquitetura abaixo.

> Depois de ajustar o schema, regenere os tipos para manter o autocomplete:
> ```bash
> npx supabase gen types typescript --project-id SEU_PROJECT_ID > src/integrations/supabase/types.ts
> ```

---

## 🏗️ Arquitetura (como o dado chega no painel)

```
  CRM (ex.: Bitrix24) ─┐
                       ├─▶  n8n (webhooks/APIs)  ─▶  Supabase (Postgres)  ─▶  Dashboard (este front)
  Ads (ex.: Meta Ads) ─┘        normaliza/upsert        tabelas + RLS          lê + realtime
```

Uma automação (ex.: **n8n**) recebe eventos do CRM e métricas de anúncios,
normaliza e grava nas tabelas do Supabase; o dashboard só **lê** e apresenta.
Os conectores (n8n/CRM/ads) **não** acompanham este repositório — você liga as
suas próprias fontes na mesma estrutura de tabelas.

---

## ⚠️ Ajustes recomendados ao adaptar

- **Marca/identidade:** o layout vem com a nossa identidade. Troque nome, logo
  (`public/`), cores (tokens `--brand-*` em `src/index.css` + `brand.*` em
  `tailwind.config.ts`) e textos.
- **Fonte "Moret":** os títulos usam a serif *Moret* via **Adobe Typekit** com a
  **nossa** licença (`index.html`). No seu domínio ela pode não carregar e cair
  para Georgia. Use a sua própria fonte/kit (é só trocar o `<link>` do `index.html`
  e o `font-display` no `tailwind.config.ts`).
- **Chave da OpenAI:** o recurso de análise por IA usa `VITE_OPENAI_API_KEY` **no
  navegador** — o que expõe a chave. Para produção, mova essa chamada para uma
  **Edge Function** do Supabase. É opcional; deixe em branco se não for usar.
- **Regras de negócio:** algumas lógicas refletem o nosso funil (nomes de
  pipeline/fase, "expedições", etc.). Ajuste em `src/lib/` e nos hooks conforme
  o seu processo.

---

## ☁️ Deploy (Vercel/Netlify/…)

Framework **Vite** (build `npm run build`, saída `dist`). Adicione
`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` nas variáveis de ambiente do
host (e `VITE_OPENAI_API_KEY` se for usar a IA).

## 🔒 Segurança

- Use **sempre** a chave `anon` (pública) no front; a `service_role` fica só no
  backend/automação (nunca no navegador).
- As migrations já ligam **RLS**. Revise as políticas para o seu caso.
- O `.env` está no `.gitignore` — não commite credenciais.

---

Cópia compartilhada como base para replicação. Dados, chaves e integrações são
responsabilidade de quem implanta.
