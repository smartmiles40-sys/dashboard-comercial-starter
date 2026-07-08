import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { reuniaoFoiRealizada, eNoShow } from "@/lib/reuniaoStatus";

export type DesafioAlvo = "closer" | "sdr";
export type CloserMetricaDesafio = "faturamento" | "vendas" | "conversao" | "ticketMedio" | "reunioes";
export type SDRMetricaDesafio = "agendamentos" | "reunioes" | "showUp" | "faturamento";
export type MetricaDesafio = CloserMetricaDesafio | SDRMetricaDesafio;
export type FormatoMetrica = "moeda" | "qtd" | "pct";

export interface Desafio {
  id: string;
  titulo: string;
  descricao: string;
  alvo: DesafioAlvo;
  metrica: MetricaDesafio;
  metaValor: number;
  premio: number;
  inicio: string;   // YYYY-MM-DD
  fim: string;      // YYYY-MM-DD
  ativo: boolean;
  emoji: string;
  cor: string;      // hex - usado nos mockups (ring/glow)
  ordem?: number;   // ordem manual (asc); fallback = Date.now() do create
  participantes?: string[]; // nomes que estão competindo. Vazio = todos qualificados.
}

export const CLOSER_METRICAS: { key: CloserMetricaDesafio; label: string; tipo: FormatoMetrica }[] = [
  { key: "faturamento", label: "Faturamento",         tipo: "moeda" },
  { key: "vendas",      label: "Quantidade de Vendas", tipo: "qtd" },
  { key: "conversao",   label: "Taxa de Conversão",   tipo: "pct" },
  { key: "ticketMedio", label: "Ticket Médio",        tipo: "moeda" },
  { key: "reunioes",    label: "Reuniões Realizadas", tipo: "qtd" },
];

export const SDR_METRICAS: { key: SDRMetricaDesafio; label: string; tipo: FormatoMetrica }[] = [
  { key: "agendamentos", label: "Agendamentos",       tipo: "qtd" },
  { key: "reunioes",     label: "Reuniões Realizadas", tipo: "qtd" },
  { key: "showUp",       label: "Taxa de Show-up",    tipo: "pct" },
  { key: "faturamento",  label: "Receita Originada",  tipo: "moeda" },
];

export function getMetricaLabel(d: Pick<Desafio, "alvo" | "metrica">): string {
  const list = d.alvo === "closer" ? CLOSER_METRICAS : SDR_METRICAS;
  return list.find((m) => m.key === d.metrica)?.label ?? d.metrica;
}
export function getMetricaTipo(d: Pick<Desafio, "alvo" | "metrica">): FormatoMetrica {
  const list = d.alvo === "closer" ? CLOSER_METRICAS : SDR_METRICAS;
  return list.find((m) => m.key === d.metrica)?.tipo ?? "qtd";
}

export function fmtMetrica(value: number, tipo: FormatoMetrica): string {
  if (tipo === "moeda") return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
  if (tipo === "pct")   return `${value.toFixed(1)}%`;
  return new Intl.NumberFormat("pt-BR").format(Math.round(value));
}

// ─── Cálculo do ranking de um desafio ─────────────────────────────────────────

export interface DesafioRankRow {
  nome: string;
  valor: number;
  pctMeta: number;
  posicao: number;
}

interface MinimalNegocio {
  pipeline: string | null;
  fase: string | null;
  responsavel_reuniao: string | null;
  sdr: string | null;
  data_venda: string | null;
  data_reuniao_realizada: string | null;
  data_agendamento: string | null;
  data_noshow: string | null;
  no_show: boolean | null;
  total: number | null;
}

const PIPELINES_COMERCIAIS = new Set(["comercial 1 - se tu for eu vou", "comercial"]);

function inIntervalo(data: string | null | undefined, ini: number, fim: number): boolean {
  if (!data) return false;
  const t = new Date(data).getTime();
  if (Number.isNaN(t)) return false;
  return t >= ini && t <= fim;
}

export function calcDesafioRanking(
  d: Desafio,
  negocios: MinimalNegocio[],
  isAprovado?: (nome: string | null | undefined) => boolean,
): DesafioRankRow[] {
  const ini = new Date(`${d.inicio}T00:00:00`).getTime();
  const fim = new Date(`${d.fim}T23:59:59.999`).getTime();
  if (Number.isNaN(ini) || Number.isNaN(fim)) return [];

  const isComercial = (n: MinimalNegocio) => PIPELINES_COMERCIAIS.has((n.pipeline || "").toLowerCase());
  const aprovado = isAprovado ?? (() => true);
  const participantesSet = (d.participantes && d.participantes.length > 0) ? new Set(d.participantes) : null;

  // Acumula por pessoa de acordo com alvo
  const porPessoa = new Map<string, { reunioes: number; vendas: number; faturamento: number; agendamentos: number; noShow: number }>();

  // Garante que participantes sem atividade ainda apareçam zerados
  if (participantesSet) {
    for (const nome of participantesSet) {
      porPessoa.set(nome, { reunioes: 0, vendas: 0, faturamento: 0, agendamentos: 0, noShow: 0 });
    }
  }

  for (const n of negocios) {
    if (!isComercial(n)) continue;
    const pessoa = d.alvo === "closer" ? n.responsavel_reuniao : n.sdr;
    if (!pessoa) continue;
    if (!aprovado(pessoa)) continue;
    if (participantesSet && !participantesSet.has(pessoa)) continue;
    const c = porPessoa.get(pessoa) ?? { reunioes: 0, vendas: 0, faturamento: 0, agendamentos: 0, noShow: 0 };
    porPessoa.set(pessoa, {
      reunioes:    c.reunioes    + (inIntervalo(n.data_reuniao_realizada, ini, fim) && reuniaoFoiRealizada(n) ? 1 : 0),
      vendas:      c.vendas      + (inIntervalo(n.data_venda, ini, fim) ? 1 : 0),
      faturamento: c.faturamento + (inIntervalo(n.data_venda, ini, fim) ? (n.total || 0) : 0),
      agendamentos: c.agendamentos + (inIntervalo(n.data_agendamento, ini, fim) ? 1 : 0),
      noShow:      c.noShow      + (inIntervalo(n.data_noshow, ini, fim) || (eNoShow(n) && inIntervalo(n.data_reuniao_realizada, ini, fim)) ? 1 : 0),
    });
  }

  const rows: DesafioRankRow[] = [...porPessoa.entries()].map(([nome, c]) => {
    let valor = 0;
    if (d.metrica === "faturamento")      valor = c.faturamento;
    else if (d.metrica === "vendas")      valor = c.vendas;
    else if (d.metrica === "reunioes")    valor = c.reunioes;
    else if (d.metrica === "agendamentos") valor = c.agendamentos;
    else if (d.metrica === "ticketMedio") valor = c.vendas > 0 ? c.faturamento / c.vendas : 0;
    else if (d.metrica === "conversao")   valor = c.reunioes > 0 ? (c.vendas / c.reunioes) * 100 : 0;
    else if (d.metrica === "showUp")      valor = c.agendamentos > 0 ? ((c.agendamentos - c.noShow) / c.agendamentos) * 100 : 0;

    const pctMeta = d.metaValor > 0 ? (valor / d.metaValor) * 100 : 0;
    return { nome, valor, pctMeta, posicao: 0 };
  });

  rows.sort((a, b) => b.valor - a.valor);
  rows.forEach((r, i) => { r.posicao = i + 1; });
  return rows;
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

const TIPO = "desafio";
const LEGACY_PERIODO = "_global";
const EMPTY_DESAFIOS: Desafio[] = [];

// Deriva o periodo (YYYY-MM) a partir de uma data ISO YYYY-MM-DD.
// Usado na migração dos desafios legados que estavam em "_global".
function periodoFromInicio(inicio: string | null | undefined): string {
  if (inicio && /^\d{4}-\d{2}/.test(inicio)) return inicio.slice(0, 7);
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// Migra (uma vez por sessão de browser) os desafios antigos salvos em
// periodo="_global" para o periodo derivado do `inicio` de cada um.
let migrationPromise: Promise<void> | null = null;
async function migrateLegacyDesafios(): Promise<void> {
  if (typeof window !== "undefined" && window.localStorage.getItem("desafios_migrated_v1") === "1") return;
  if (migrationPromise) return migrationPromise;
  migrationPromise = (async () => {
    const { data, error } = await supabase
      .from("metas_config")
      .select("nome,dados")
      .eq("periodo", LEGACY_PERIODO)
      .eq("tipo", TIPO);
    if (error) {
      migrationPromise = null;
      throw error;
    }
    const rows = data ?? [];
    for (const row of rows) {
      const d = (row.dados as unknown as Omit<Desafio, "id"> | null) ?? null;
      if (!d) continue;
      const novoPeriodo = periodoFromInicio(d.inicio);
      const upsertRow = {
        periodo: novoPeriodo,
        tipo: TIPO,
        nome: row.nome,
        dados: d as unknown as Record<string, unknown>,
        updated_at: new Date().toISOString(),
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: upErr } = await supabase.from("metas_config").upsert(upsertRow as any, { onConflict: "periodo,tipo,nome" });
      if (upErr) continue;
      await supabase
        .from("metas_config")
        .delete()
        .eq("periodo", LEGACY_PERIODO)
        .eq("tipo", TIPO)
        .eq("nome", row.nome);
    }
    if (typeof window !== "undefined") window.localStorage.setItem("desafios_migrated_v1", "1");
  })();
  return migrationPromise;
}

export function useDesafios(periodo: string): Desafio[] {
  const { data } = useQuery<Desafio[]>({
    queryKey: ["desafios", periodo],
    refetchInterval: 30_000,
    queryFn: async () => {
      await migrateLegacyDesafios().catch(() => { /* migração best-effort */ });
      const { data, error } = await supabase
        .from("metas_config")
        .select("nome,dados,updated_at")
        .eq("periodo", periodo)
        .eq("tipo", TIPO);
      if (error) throw error;
      return (data ?? []).map((row) => {
        const d = (row.dados as unknown as Omit<Desafio, "id"> | null) ?? null;
        if (!d) return null;
        return { id: row.nome ?? "", ...d } as Desafio;
      })
        .filter((x): x is Desafio => x != null)
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
    },
    placeholderData: EMPTY_DESAFIOS,
  });
  return data ?? EMPTY_DESAFIOS;
}

export async function writeDesafio(d: Desafio, periodo: string) {
  const { id, ...rest } = d;
  const row: Record<string, unknown> = {
    periodo,
    tipo: TIPO,
    nome: id,
    dados: rest as unknown as Record<string, unknown>,
    updated_at: new Date().toISOString(),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from("metas_config").upsert(row as any, { onConflict: "periodo,tipo,nome" });
  if (error) throw error;
}

export async function deleteDesafio(id: string, periodo: string) {
  const { error } = await supabase
    .from("metas_config")
    .delete()
    .eq("periodo", periodo)
    .eq("tipo", TIPO)
    .eq("nome", id);
  if (error) throw error;
}

export function useInvalidateDesafios() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["desafios"] });
}

// Helper pra criar id único
export function newDesafioId(): string {
  return `d-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// Defaults pra novo desafio. Como cada desafio agora pertence a um mês
// (passado em `periodo` no formato YYYY-MM), os limites do intervalo já
// começam no primeiro e terminam no último dia do mês.
export function emptyDesafio(periodo?: string): Desafio {
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let inicio: string;
  let fim: string;
  if (periodo && /^\d{4}-\d{2}$/.test(periodo)) {
    const [y, m] = periodo.split("-").map(Number);
    inicio = iso(new Date(y, m - 1, 1));
    fim = iso(new Date(y, m, 0)); // último dia do mês
  } else {
    const hoje = new Date();
    const f = new Date(hoje);
    f.setDate(f.getDate() + 7);
    inicio = iso(hoje);
    fim = iso(f);
  }
  return {
    id: newDesafioId(),
    titulo: "",
    descricao: "",
    alvo: "closer",
    metrica: "faturamento",
    metaValor: 0,
    premio: 0,
    inicio,
    fim,
    ativo: true,
    emoji: "🏆",
    cor: "#fbbf24",
    ordem: Date.now(),
    participantes: [],
  };
}

// Re-aplica ordem em uma lista inteira de desafios (após drag-and-drop).
// Persiste todos os afetados no Supabase.
export async function reorderDesafios(orderedIds: string[], allDesafios: Desafio[], periodo: string) {
  const byId = new Map(allDesafios.map((d) => [d.id, d]));
  const STEP = 1000;
  const writes: Promise<void>[] = [];
  orderedIds.forEach((id, idx) => {
    const d = byId.get(id);
    if (!d) return;
    const novaOrdem = (idx + 1) * STEP;
    if (d.ordem !== novaOrdem) {
      writes.push(writeDesafio({ ...d, ordem: novaOrdem }, periodo));
    }
  });
  await Promise.all(writes);
}
