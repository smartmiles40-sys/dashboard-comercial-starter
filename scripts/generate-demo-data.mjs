// -----------------------------------------------------------------------------
// Gera os dados de EXEMPLO do dashboard, em dois formatos sincronizados:
//   • src/lib/sampleData.ts   → usado pelo app quando não há Supabase conectado
//   • supabase/seed.sql       → para popular o banco real e ver a mesma demo
//
// Rode com:  node scripts/generate-demo-data.mjs
// É determinístico (PRNG com semente fixa), então o resultado é sempre o mesmo.
// -----------------------------------------------------------------------------
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// PRNG determinístico (mulberry32) — sem Math.random para o resultado ser estável.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20260708);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const chance = (p) => rnd() < p;
const intBetween = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const MESES = ["2026-03", "2026-04", "2026-05", "2026-06"];
const FONTES = ["Meta Ads", "Google Ads", "Indicação", "Orgânico", "WhatsApp"];
const VENDEDORES = ["Ana Souza", "Bruno Lima", "Carla Nunes", "Diego Alves"];
const SDRS = ["Marina", "Rafael", "Juliana"];

const pad = (n) => String(n).padStart(2, "0");
const iso = (mes, dia) => `${mes}-${pad(dia)}`;
const addDays = (mes, dia, add) => {
  const d = new Date(`${iso(mes, dia)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + add);
  return d.toISOString().slice(0, 10);
};

function fase({ venda, no_show, reuniao_realizada, reuniao_agendada, sql, mql }) {
  if (venda) return "Ganho";
  if (no_show) return "No-show";
  if (reuniao_realizada) return "Reunião realizada";
  if (reuniao_agendada) return "Reunião agendada";
  if (sql) return "Qualificado (SQL)";
  if (mql) return "MQL";
  return "Lead novo";
}

let uid = 0;
const nextId = () => `demo-${String(++uid).padStart(4, "0")}`;

const negocios = [];
for (const mes of MESES) {
  const nLeads = intBetween(18, 26);
  for (let i = 0; i < nLeads; i++) {
    const diaLead = intBetween(1, 27);
    const fonte = pick(FONTES);
    const sdr = pick(SDRS);
    const vendedor = pick(VENDEDORES);

    const mql = chance(0.78);
    const sql = mql && chance(0.7);
    const reuniao_agendada = sql && chance(0.75);
    const no_show = reuniao_agendada && chance(0.2);
    const reuniao_realizada = reuniao_agendada && !no_show;
    const venda = reuniao_realizada && chance(0.42);

    const data_lead = iso(mes, diaLead);
    const data_mql = mql ? addDays(mes, diaLead, intBetween(0, 2)) : null;
    const data_sql = sql ? addDays(mes, diaLead, intBetween(2, 4)) : null;
    const data_reuniao = reuniao_agendada ? addDays(mes, diaLead, intBetween(4, 10)) : null;
    const data_venda = venda ? addDays(mes, diaLead, intBetween(6, 16)) : null;
    const valor = venda ? intBetween(7, 36) * 500 : 0; // 3.500 – 18.000

    negocios.push({
      id: nextId(),
      nome: `Negócio ${uid} · ${fonte}`,
      fonte,
      pipeline: "comercial",
      fase: fase({ venda, no_show, reuniao_realizada, reuniao_agendada, sql, mql }),
      vendedor,
      sdr,
      valor,
      data_lead,
      mql,
      data_mql,
      sql_qualificado: sql,
      data_sql,
      reuniao_agendada,
      data_reuniao,
      reuniao_realizada,
      no_show,
      venda,
      data_venda,
      created_at: `${data_lead}T${pad(intBetween(8, 19))}:${pad(intBetween(0, 59))}:00Z`,
    });
  }
}

const investimentos = [];
for (const mes of MESES) {
  investimentos.push({ id: nextId(), mes, canal: "Meta Ads", valor: intBetween(8, 18) * 500, leads_gerados: intBetween(10, 18) });
  investimentos.push({ id: nextId(), mes, canal: "Google Ads", valor: intBetween(5, 12) * 500, leads_gerados: intBetween(6, 12) });
}

// ---- escreve src/lib/sampleData.ts ---------------------------------------
const tsHeader = `// ⚠️ ARQUIVO GERADO por scripts/generate-demo-data.mjs — não edite à mão.
// Dados de exemplo usados quando o Supabase NÃO está configurado (preview local).
// Rode \`node scripts/generate-demo-data.mjs\` para regenerar (e o seed.sql junto).
import type { Negocio, Investimento } from "@/hooks/useNegocios";

export const sampleNegocios: Negocio[] = ${JSON.stringify(negocios, null, 2)};

export const sampleInvestimentos: Investimento[] = ${JSON.stringify(investimentos, null, 2)};
`;
writeFileSync(join(ROOT, "src/lib/sampleData.ts"), tsHeader);

// ---- escreve supabase/seed.sql -------------------------------------------
const sqlLit = (v) => (v === null ? "null" : typeof v === "boolean" ? v : typeof v === "number" ? v : `'${String(v).replace(/'/g, "''")}'`);
const negCols = [
  "id", "nome", "fonte", "pipeline", "fase", "vendedor", "sdr", "valor",
  "data_lead", "mql", "data_mql", "sql_qualificado", "data_sql",
  "reuniao_agendada", "data_reuniao", "reuniao_realizada", "no_show",
  "venda", "data_venda", "created_at",
];
const invCols = ["id", "mes", "canal", "valor", "leads_gerados"];

const negValues = negocios
  .map((n) => "  (" + negCols.map((c) => sqlLit(n[c])).join(", ") + ")")
  .join(",\n");
const invValues = investimentos
  .map((n) => "  (" + invCols.map((c) => sqlLit(n[c])).join(", ") + ")")
  .join(",\n");

const seed = `-- ⚠️ ARQUIVO GERADO por scripts/generate-demo-data.mjs — não edite à mão.
-- Dados de EXEMPLO para popular o banco e ver a demo com números.
-- Rode DEPOIS do schema.sql. Seguro rodar de novo (limpa antes de inserir).
-- No painel do Supabase: SQL Editor → cole → Run.

truncate table public.negocios;
truncate table public.investimentos;

insert into public.negocios
  (${negCols.join(", ")})
values
${negValues};

insert into public.investimentos
  (${invCols.join(", ")})
values
${invValues};
`;
writeFileSync(join(ROOT, "supabase/seed.sql"), seed);

console.log(`OK — ${negocios.length} negócios, ${investimentos.length} investimentos.`);
console.log(`  vendas: ${negocios.filter((n) => n.venda).length}, faturamento: R$ ${negocios.reduce((s, n) => s + n.valor, 0).toLocaleString("pt-BR")}`);
console.log("  → src/lib/sampleData.ts");
console.log("  → supabase/seed.sql");
