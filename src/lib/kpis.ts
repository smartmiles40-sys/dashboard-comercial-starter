import type { Negocio, Investimento } from "@/hooks/useNegocios";

// =============================================================================
// LÓGICA DOS KPIs — funções puras (entra Negocio[], sai número/objeto).
// Este é o "cérebro" do dashboard. Cada card/gráfico chama uma função daqui.
// Ajuste as regras à realidade do seu funil (nomes de fase, o que conta como
// venda, etc.). Nada aqui fala com o banco — os dados vêm dos hooks.
// =============================================================================

export const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

export const pct = (num: number, den: number) => (den === 0 ? 0 : (num / den) * 100);
export const fmtPct = (num: number, den: number) => `${pct(num, den).toFixed(1)}%`;

/** Resumo do funil em números absolutos + valores derivados. */
export interface ResumoKpis {
  leads: number;
  mql: number;
  sql: number;
  reunioesAgendadas: number;
  reunioesRealizadas: number;
  noShow: number;
  vendas: number;
  faturamento: number;
  ticketMedio: number;
  taxaConversao: number; // vendas / leads (%)
  taxaComparecimento: number; // realizadas / agendadas (%)
}

export function resumoKpis(negocios: Negocio[]): ResumoKpis {
  const leads = negocios.length;
  const mql = negocios.filter((n) => n.mql).length;
  const sql = negocios.filter((n) => n.sql_qualificado).length;
  const reunioesAgendadas = negocios.filter((n) => n.reuniao_agendada).length;
  const reunioesRealizadas = negocios.filter((n) => n.reuniao_realizada).length;
  const noShow = negocios.filter((n) => n.no_show).length;
  const vendasArr = negocios.filter((n) => n.venda);
  const vendas = vendasArr.length;
  const faturamento = vendasArr.reduce((s, n) => s + (n.valor || 0), 0);
  return {
    leads,
    mql,
    sql,
    reunioesAgendadas,
    reunioesRealizadas,
    noShow,
    vendas,
    faturamento,
    ticketMedio: vendas === 0 ? 0 : faturamento / vendas,
    taxaConversao: pct(vendas, leads),
    taxaComparecimento: pct(reunioesRealizadas, reunioesAgendadas),
  };
}

/** Etapas do funil, do topo (leads) ao fundo (vendas), com % de conversão do topo. */
export interface EtapaFunil {
  etapa: string;
  valor: number;
  pctDoTopo: number;
}

export function funil(negocios: Negocio[]): EtapaFunil[] {
  const k = resumoKpis(negocios);
  const topo = k.leads || 1;
  const linhas: [string, number][] = [
    ["Leads", k.leads],
    ["MQL", k.mql],
    ["SQL", k.sql],
    ["Reunião agendada", k.reunioesAgendadas],
    ["Reunião realizada", k.reunioesRealizadas],
    ["Venda", k.vendas],
  ];
  return linhas.map(([etapa, valor]) => ({ etapa, valor, pctDoTopo: (valor / topo) * 100 }));
}

/** Distribuição por fonte/origem do lead. */
export interface PorFonte {
  fonte: string;
  leads: number;
  vendas: number;
  faturamento: number;
}

export function porFonte(negocios: Negocio[]): PorFonte[] {
  const map = new Map<string, PorFonte>();
  for (const n of negocios) {
    const fonte = n.fonte || "—";
    const cur = map.get(fonte) ?? { fonte, leads: 0, vendas: 0, faturamento: 0 };
    cur.leads++;
    if (n.venda) {
      cur.vendas++;
      cur.faturamento += n.valor || 0;
    }
    map.set(fonte, cur);
  }
  return [...map.values()].sort((a, b) => b.leads - a.leads);
}

/** Ranking de vendedores por faturamento (para a página Rank). */
export interface PorVendedor {
  vendedor: string;
  vendas: number;
  faturamento: number;
  reunioes: number;
}

export function porVendedor(negocios: Negocio[]): PorVendedor[] {
  const map = new Map<string, PorVendedor>();
  for (const n of negocios) {
    const vendedor = n.vendedor || "—";
    const cur = map.get(vendedor) ?? { vendedor, vendas: 0, faturamento: 0, reunioes: 0 };
    if (n.reuniao_realizada) cur.reunioes++;
    if (n.venda) {
      cur.vendas++;
      cur.faturamento += n.valor || 0;
    }
    map.set(vendedor, cur);
  }
  return [...map.values()].sort((a, b) => b.faturamento - a.faturamento);
}

/** ROAS = retorno (faturamento) / investimento. */
export function roas(faturamento: number, investimento: number): number {
  return investimento === 0 ? 0 : faturamento / investimento;
}

/** Soma o investimento de uma lista (opcionalmente filtrando por mês). */
export function totalInvestimento(investimentos: Investimento[], mes?: string | "todos"): number {
  const lista = !mes || mes === "todos" ? investimentos : investimentos.filter((i) => i.mes === mes);
  return lista.reduce((s, i) => s + (i.valor || 0), 0);
}

/** Investimento agrupado por canal (para o gráfico de Marketing). */
export function investimentoPorCanal(
  investimentos: Investimento[],
  mes?: string | "todos",
): { canal: string; valor: number }[] {
  const lista = !mes || mes === "todos" ? investimentos : investimentos.filter((i) => i.mes === mes);
  const map = new Map<string, number>();
  for (const i of lista) map.set(i.canal, (map.get(i.canal) ?? 0) + (i.valor || 0));
  return [...map.entries()].map(([canal, valor]) => ({ canal, valor })).sort((a, b) => b.valor - a.valor);
}
