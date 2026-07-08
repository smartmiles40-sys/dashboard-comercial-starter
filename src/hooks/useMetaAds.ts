import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetchAllRows";
import type {
  MetaData, MetaCriativo, MetaMetricas, MetaFunilAnuncio, MetaVerba, MetaExpedicaoSpend,
} from "@/components/dashboard/MetaPanel";

/**
 * Lê a tabela `meta_ads_insights` (populada pelo n8n via Graph API → Supabase)
 * e agrega para o formato que o <MetaPanel> espera.
 *
 * Grão da tabela:
 *   nivel = 'anuncio'  → 1 linha por anúncio por dia (Criativos, Métricas, Funil)
 *   nivel = 'campanha' → snapshot diário da verba por campanha (Investimento & Verba)
 *
 * A tabela ainda não está nos types autogerados — usar `as any` (mesmo padrão
 * do useExpedicoes/usePlanejamento).
 */

interface MetaAdsRow {
  nivel: "anuncio" | "campanha";
  data: string;
  campaign_id: string | null;
  campaign_name: string | null;
  ad_id: string | null;
  ad_name: string | null;
  expedicao: string | null;
  thumbnail_url: string | null;
  status: string | null;
  chave: string;
  gasto: number | null;
  impressoes: number | null;
  alcance: number | null;
  cliques: number | null;
  ctr: number | null;
  cpm: number | null;
  cpc: number | null;
  leads: number | null;
  landing: number | null;
  conversoes: number | null;
  valor_conversao: number | null;
  thruplay: number | null;
  verba_diaria: number | null;
}

const num = (v: number | null | undefined): number => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Bandeira no nome do anúncio → expedição. (Só o ad_name é confiável; a
// campanha "ALL | CBO" junta várias bandeiras e enganaria a inferência.)
const FLAG_EXPED: [string, string][] = [
  ["🇹🇭", "Tailândia"], ["🇮🇸", "Islândia"], ["🇯🇵", "Japão"], ["🇨🇳", "China"],
  ["🇵🇪", "Peru"], ["🇹🇷", "Turquia"], ["🇬🇷", "Grécia"], ["🇪🇬", "Egito"],
  ["🇮🇹", "Itália"], ["🇨🇱", "Chile"], ["🇧🇷", "Brasil"],
];
const KEYWORDS = ["Tailândia", "Islândia", "Japão", "China", "Peru", "Turquia", "Grécia", "Egito", "Itália", "Amazônia", "Patagônia", "Atacama"];

function inferExpedicao(r: MetaAdsRow): string | undefined {
  if (r.expedicao) return r.expedicao;
  const nome = r.ad_name ?? "";
  for (const [flag, exp] of FLAG_EXPED) if (nome.includes(flag)) return exp;
  const low = nome.toLowerCase();
  for (const k of KEYWORDS) if (low.includes(k.toLowerCase())) return k;
  return undefined;
}

function nextMonthStart(mesAno: string): string {
  const [y, m] = mesAno.split("-").map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

function agregar(rows: MetaAdsRow[], mesAno: string): MetaData {
  const anuncios = rows.filter((r) => r.nivel === "anuncio");
  const campanhas = rows.filter((r) => r.nivel === "campanha");

  // ── Somatórios sobre os anúncios ──────────────────────────────────────────
  let imp = 0, alc = 0, clk = 0, land = 0, leads = 0, conv = 0, receita = 0, thru = 0, gasto = 0;
  for (const r of anuncios) {
    imp += num(r.impressoes); alc += num(r.alcance); clk += num(r.cliques);
    land += num(r.landing); leads += num(r.leads); conv += num(r.conversoes);
    receita += num(r.valor_conversao); thru += num(r.thruplay); gasto += num(r.gasto);
  }

  const temAnuncio = anuncios.length > 0;

  const metricas: MetaMetricas | undefined = temAnuncio ? {
    impressoes: imp,
    alcance: alc,
    frequencia: alc > 0 ? imp / alc : 0,
    ctr: imp > 0 ? (clk / imp) * 100 : 0,
    cpm: imp > 0 ? (gasto / imp) * 1000 : 0,
    cpc: clk > 0 ? gasto / clk : 0,
    cpl: leads > 0 ? gasto / leads : 0,
    thruplay: thru,
    roas: gasto > 0 ? receita / gasto : null,
  } : undefined;

  const funil: MetaFunilAnuncio | undefined = temAnuncio
    ? { impressoes: imp, cliques: clk, landing: land, leads, vendas: conv }
    : undefined;

  // ── Criativos campeões (agrupados por ad_id) ──────────────────────────────
  const byAd = new Map<string, {
    nome: string; thumb: string | null; exped?: string; status: string | null; statusData: string;
    gasto: number; imp: number; clk: number; leads: number; conv: number; receita: number;
  }>();
  for (const r of anuncios) {
    const id = r.ad_id ?? r.chave;
    const cur = byAd.get(id) ?? { nome: r.ad_name ?? "—", thumb: r.thumbnail_url, exped: inferExpedicao(r), status: r.status, statusData: r.data, gasto: 0, imp: 0, clk: 0, leads: 0, conv: 0, receita: 0 };
    cur.gasto += num(r.gasto); cur.imp += num(r.impressoes); cur.clk += num(r.cliques);
    cur.leads += num(r.leads); cur.conv += num(r.conversoes); cur.receita += num(r.valor_conversao);
    if (r.thumbnail_url) cur.thumb = r.thumbnail_url;
    if (r.data >= cur.statusData) { cur.status = r.status; cur.statusData = r.data; } // status mais recente
    byAd.set(id, cur);
  }
  const criativosArr: MetaCriativo[] = [...byAd.entries()].map(([id, v]) => ({
    id,
    nome: v.nome,
    thumbnail: v.thumb,
    gasto: v.gasto,
    impressoes: v.imp,
    cliques: v.clk,
    leads: v.leads,
    ctr: v.imp > 0 ? (v.clk / v.imp) * 100 : 0,
    cpl: v.leads > 0 ? v.gasto / v.leads : null,
    cpm: v.imp > 0 ? (v.gasto / v.imp) * 1000 : 0,
    cpc: v.clk > 0 ? v.gasto / v.clk : null,
    conversoes: v.conv,
    roas: v.gasto > 0 ? v.receita / v.gasto : null,
    expedicao: v.exped,
    status: v.status,
  }))
    // campeões = mais leads primeiro; depois melhor CTR; depois maior gasto
    .sort((a, b) => b.leads - a.leads || b.ctr - a.ctr || b.gasto - a.gasto)
    .slice(0, 6);

  // ── Investimento & verba ──────────────────────────────────────────────────
  // verba diária = último daily_budget conhecido de cada campanha, somado.
  const ultimaVerba = new Map<string, { data: string; verba: number }>();
  for (const r of campanhas) {
    const id = r.campaign_id ?? r.chave;
    const cur = ultimaVerba.get(id);
    if (!cur || r.data > cur.data) ultimaVerba.set(id, { data: r.data, verba: num(r.verba_diaria) });
  }
  const verbaDiaria = [...ultimaVerba.values()].reduce((s, v) => s + v.verba, 0);
  const investidoMes = gasto;

  const [y, m] = mesAno.split("-").map(Number);
  const diasNoMes = new Date(y, m, 0).getDate();
  const previstaMes = verbaDiaria * diasNoMes;
  const ritmoGastoPct = previstaMes > 0 ? (investidoMes / previstaMes) * 100 : 0;

  // Gasto + leads por expedição (alimenta distribuição da verba e o ROAS real).
  const expMap = new Map<string, { gasto: number; leads: number }>();
  for (const r of anuncios) {
    const exp = inferExpedicao(r) ?? "Outros";
    const cur = expMap.get(exp) ?? { gasto: 0, leads: 0 };
    cur.gasto += num(r.gasto);
    cur.leads += num(r.leads);
    expMap.set(exp, cur);
  }
  const porExpedicao: MetaExpedicaoSpend[] = [...expMap.entries()]
    .map(([expedicao, v]) => ({ expedicao, gasto: v.gasto, leads: v.leads }))
    .filter((d) => d.gasto > 0)
    .sort((a, b) => b.gasto - a.gasto);
  const distribuicao = porExpedicao
    .map((d) => ({ expedicao: d.expedicao, valor: d.gasto }))
    .slice(0, 8);

  const verba: MetaVerba | undefined = (investidoMes > 0 || verbaDiaria > 0)
    ? { investidoMes, verbaDiaria, ritmoGastoPct, distribuicao }
    : undefined;

  return {
    criativos: criativosArr.length ? criativosArr : undefined,
    verba,
    metricas,
    funil,
    porExpedicao: porExpedicao.length ? porExpedicao : undefined,
  };
}

/**
 * Soma o gasto (investimento de mídia) do Meta Ads num conjunto de meses
 * ("YYYY-MM"). Usado pelo Planejamento Comercial, que pode agregar trimestre/
 * semestre/ano. Retorna 0 quando não há dados no período.
 */
export function useMetaGasto(mesesAno: string[]) {
  return useQuery({
    queryKey: ["meta-gasto", [...mesesAno].sort().join(",")],
    enabled: mesesAno.length > 0,
    refetchInterval: 60_000,
    queryFn: async (): Promise<number> => {
      const ordered = [...mesesAno].sort();
      const inicio = `${ordered[0]}-01`;
      const fim = nextMonthStart(ordered[ordered.length - 1]);
      const meses = new Set(mesesAno);
      const rows = await fetchAllRows<{ gasto: number | null; nivel: string; data: string }>(() =>
        supabase
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .from("meta_ads_insights" as any)
          .select("gasto,nivel,data")
          .gte("data", inicio)
          .lt("data", fim)
          .order("chave", { ascending: true }),
      );
      return rows
        .filter((r) => r.nivel === "anuncio" && meses.has(r.data.slice(0, 7)))
        .reduce((s, r) => s + num(r.gasto), 0);
    },
  });
}

export function useMetaAds(mesAno: string | undefined) {
  return useQuery({
    queryKey: ["meta-ads", mesAno],
    enabled: !!mesAno,
    refetchInterval: 60_000,
    queryFn: async (): Promise<MetaData> => {
      const inicio = `${mesAno}-01`;
      const fim = nextMonthStart(mesAno!);
      const rows = await fetchAllRows<MetaAdsRow>(() =>
        supabase
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .from("meta_ads_insights" as any)
          .select("*")
          .gte("data", inicio)
          .lt("data", fim)
          .order("chave", { ascending: true }),
      );
      return agregar(rows, mesAno!);
    },
  });
}
