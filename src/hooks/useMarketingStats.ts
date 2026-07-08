import { useMemo } from "react";
import type { Negocio } from "./useNegocios";
import { inMonth } from "@/lib/dateUtils";
import { isFunil } from "@/lib/pipelines";
import { classificarOrigem, type LeadOrigem } from "@/lib/leadOrigem";

/**
 * Estatísticas do pipeline de Marketing.
 *
 * Reaproveita a mesma definição de etapa do funil comercial (Index.tsx):
 *   Lead  = negócio comercial com entrada no mês (data_inicio || created_at)
 *   MQL   = tem data_mql no mês
 *   SQL   = tem data_sql no mês
 *   Venda = tem data_venda no mês
 *
 * A diferença é o RECORTE por origem: cada etapa é quebrada em
 * Tráfego (pago) vs Orgânico, classificado pelo `lead_fonte`.
 *
 * Diferente do dashboard comercial, aqui NÃO aplicamos o filtro de
 * aprovação de closer/SDR — marketing enxerga o funil inteiro vindo da mídia.
 */

export interface SplitOrigem {
  total: number;
  trafego: number;
  organico: number;
}

export interface MarketingFunnelStage {
  key: "leads" | "mqls" | "sqls" | "vendas";
  label: string;
  split: SplitOrigem;
}

export interface MarketingStats {
  funnel: MarketingFunnelStage[];
  // Totais achatados (atalho para KPIs)
  leads: SplitOrigem;
  mqls: SplitOrigem;
  sqls: SplitOrigem;
  vendas: SplitOrigem;
  faturamento: SplitOrigem & { valor: number; valorTrafego: number; valorOrganico: number };
  // Taxas de conversão entre etapas (geral)
  taxaLeadMql: number | null;
  taxaMqlSql: number | null;
  taxaSqlVenda: number | null;
  taxaLeadVenda: number | null;
  // Performance (custo de mídia) — investimento manual por enquanto
  investimento: number | null;
  cpl: number | null;
  custoMql: number | null;
  custoSql: number | null;
  cpa: number | null;
  roas: number | null;
  ticketMedio: number | null;
  // Ranking detalhado por lead_fonte (origem exata, não só trafego/organico)
  rankingFonte: { nome: string; leads: number; origem: LeadOrigem }[];
  // Recorte de performance por origem (tráfego pago vs orgânico)
  porOrigem: Record<LeadOrigem, OrigemPerf>;
  // Registros de cada etapa do funil (para o drill-down ao clicar)
  records: Record<MarketingFunnelStage["key"], Negocio[]>;
}

export interface OrigemPerf {
  leads: number;
  vendas: number;
  faturamento: number;
  /** CPL — só faz sentido no tráfego pago (orgânico fica null). */
  cpl: number | null;
  /** Conversão lead → venda da origem (%). */
  conversao: number | null;
}

function emptySplit(): SplitOrigem {
  return { total: 0, trafego: 0, organico: 0 };
}

function addToSplit(split: SplitOrigem, origem: LeadOrigem) {
  split.total += 1;
  split[origem] += 1;
}

function ratio(num: number, den: number): number | null {
  return den > 0 ? (num / den) * 100 : null;
}

/** Recorte de origem aplicado à página inteira de Marketing. */
export type OrigemFiltro = "todos" | LeadOrigem;

/**
 * Sub-recorte do tráfego pela agência de mídia (via `origem_marketing`, que vem
 * do utm_content). Só faz sentido de jul/2026 em diante — antes disso as
 * campanhas não carregavam a tag e o tráfego antigo cairia como "sem agência".
 * `null` = sem recorte de agência (comportamento padrão do tráfego inteiro).
 */
export type AgenciaTrafego = "ambas" | "v4" | "stfv";

export function useMarketingStats(
  negocios: Negocio[] | undefined,
  mesAno: string | undefined,
  investimento: number | null,
  origemFiltro: OrigemFiltro = "todos",
  agencia: AgenciaTrafego | null = null,
): MarketingStats | null {
  return useMemo(() => {
    if (!negocios) return null;

    const comerciais = negocios
      .filter(isFunil)
      .filter((n) => origemFiltro === "todos" || classificarOrigem(n.lead_fonte) === origemFiltro)
      .filter((n) => {
        // Recorte por agência (só quando pedido). "ambas" = V4 ∪ STFV.
        if (!agencia) return true;
        if (agencia === "v4")   return n.origem_marketing === "V4";
        if (agencia === "stfv") return n.origem_marketing === "STFV";
        return n.origem_marketing === "V4" || n.origem_marketing === "STFV";
      });

    const leads = emptySplit();
    const mqls = emptySplit();
    const sqls = emptySplit();
    const vendas = emptySplit();
    let valor = 0;
    let valorTrafego = 0;
    let valorOrganico = 0;

    const records: Record<MarketingFunnelStage["key"], Negocio[]> = {
      leads: [], mqls: [], sqls: [], vendas: [],
    };

    const porFonte = new Map<string, { leads: number; origem: LeadOrigem }>();

    for (const n of comerciais) {
      const origem = classificarOrigem(n.lead_fonte);

      if (inMonth(n.data_inicio || n.created_at, mesAno)) {
        addToSplit(leads, origem);
        records.leads.push(n);
        const nome = n.lead_fonte || "Sem origem";
        const cur = porFonte.get(nome) ?? { leads: 0, origem };
        cur.leads += 1;
        porFonte.set(nome, cur);
      }
      if (inMonth(n.data_mql, mesAno)) { addToSplit(mqls, origem); records.mqls.push(n); }
      if (inMonth(n.data_sql, mesAno)) { addToSplit(sqls, origem); records.sqls.push(n); }
      if (inMonth(n.data_venda, mesAno)) {
        records.vendas.push(n);
        addToSplit(vendas, origem);
        const t = n.total || 0;
        valor += t;
        if (origem === "trafego") valorTrafego += t;
        else valorOrganico += t;
      }
    }

    const faturamento = { ...vendas, valor, valorTrafego, valorOrganico };

    const base = investimento ?? 0;
    const temInvest = investimento != null;

    // Performance por origem: o investimento de mídia é atribuído ao tráfego pago.
    const porOrigem: Record<LeadOrigem, OrigemPerf> = {
      trafego: {
        leads: leads.trafego,
        vendas: vendas.trafego,
        faturamento: valorTrafego,
        cpl: temInvest && leads.trafego > 0 ? base / leads.trafego : null,
        conversao: ratio(vendas.trafego, leads.trafego),
      },
      organico: {
        leads: leads.organico,
        vendas: vendas.organico,
        faturamento: valorOrganico,
        cpl: 0, // entrada orgânica não tem custo de mídia direto
        conversao: ratio(vendas.organico, leads.organico),
      },
    };

    const stats: MarketingStats = {
      funnel: [
        { key: "leads",  label: "Leads", split: leads },
        { key: "mqls",   label: "MQL",   split: mqls },
        { key: "sqls",   label: "SQL",   split: sqls },
        { key: "vendas", label: "Vendas", split: vendas },
      ],
      leads, mqls, sqls, vendas, faturamento,
      taxaLeadMql:   ratio(mqls.total, leads.total),
      taxaMqlSql:    ratio(sqls.total, mqls.total),
      taxaSqlVenda:  ratio(vendas.total, sqls.total),
      taxaLeadVenda: ratio(vendas.total, leads.total),
      investimento,
      cpl:      temInvest && leads.total  > 0 ? base / leads.total  : null,
      custoMql: temInvest && mqls.total   > 0 ? base / mqls.total   : null,
      custoSql: temInvest && sqls.total   > 0 ? base / sqls.total   : null,
      cpa:      temInvest && vendas.total > 0 ? base / vendas.total : null,
      roas:     temInvest && base > 0          ? valor / base        : null,
      ticketMedio: vendas.total > 0 ? valor / vendas.total : null,
      rankingFonte: [...porFonte.entries()]
        .map(([nome, v]) => ({ nome, leads: v.leads, origem: v.origem }))
        .sort((a, b) => b.leads - a.leads)
        .slice(0, 8),
      porOrigem,
      records,
    };

    return stats;
  }, [negocios, mesAno, investimento, origemFiltro, agencia]);
}
