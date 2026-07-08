import React, { useState, useMemo, useRef } from "react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { useNegocios } from "@/hooks/useNegocios";
import { useRealtimeNegocios } from "@/hooks/useRealtimeNegocios";
import { useRealtimeTabelas } from "@/hooks/useRealtimeTabelas";
import { useCurrentMonth } from "@/hooks/useCurrentMonth";
import { inMonth } from "@/lib/dateUtils";
import { cn } from "@/lib/utils";
import { dataAgendamentoBase } from "@/lib/agendamentoBase";
import { reuniaoFoiRealizada, eNoShow } from "@/lib/reuniaoStatus";
import { isFunil } from "@/lib/pipelines";
import { usePlanejamento, usePlanejamentoMultiMes, useSavePlanejamento, type PlanejamentoData } from "@/hooks/usePlanejamento";
import { usePlanejamentoHistorico } from "@/hooks/usePlanejamentoHistorico";
import { useFilterOptions } from "@/hooks/useNegocios";
import { useMetaGasto } from "@/hooks/useMetaAds";
import { useOpenAIAnalysis } from "@/hooks/useOpenAIAnalysis";
import {
  CalendarDays, Check, TrendingUp, Users, Presentation,
  ShoppingCart, BarChart3, Zap, RefreshCw, BrainCircuit, X, Loader2,
  History, Filter, Pencil,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES      = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const MESES_FULL = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho",
                    "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

// Funil (Comercial 1 + Pré-Vendas) — mesma regra do Dashboard/Marketing.
// Ver src/lib/pipelines.ts. "Vendas Realizadas" NÃO entra; só no Faturamento Global.
const isPipelineComercial = (pipeline: string | null | undefined) =>
  isFunil({ pipeline });

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDias(ano: number, mes: number) {
  const total = new Date(ano, mes, 0).getDate();
  let uteis = 0;
  for (let d = 1; d <= total; d++) {
    const dow = new Date(ano, mes - 1, d).getDay();
    if (dow !== 0 && dow !== 6) uteis++;
  }
  return { total, uteis };
}

function mesAnoStr(ano: number, mes: number) {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

// ─── Escopo (Mês / Trimestre / Semestre / Anual) ──────────────────────────────

type Escopo = "mes" | "trimestre" | "semestre" | "ano";

const TRIMESTRES = [
  { idx: 1, label: "T1", full: "1º Trimestre", meses: [1, 2, 3]  },
  { idx: 2, label: "T2", full: "2º Trimestre", meses: [4, 5, 6]  },
  { idx: 3, label: "T3", full: "3º Trimestre", meses: [7, 8, 9]  },
  { idx: 4, label: "T4", full: "4º Trimestre", meses: [10, 11, 12] },
];

const SEMESTRES = [
  { idx: 1, label: "S1", full: "1º Semestre", meses: [1, 2, 3, 4, 5, 6]      },
  { idx: 2, label: "S2", full: "2º Semestre", meses: [7, 8, 9, 10, 11, 12]   },
];

// Retorna a lista de meses (números 1..12) cobertos pelo escopo+período selecionado.
function mesesDoPeriodo(escopo: Escopo, periodo: number): number[] {
  if (escopo === "mes")       return [periodo];
  if (escopo === "trimestre") return TRIMESTRES.find(t => t.idx === periodo)?.meses ?? [];
  if (escopo === "semestre")  return SEMESTRES.find(s => s.idx === periodo)?.meses ?? [];
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
}

// Campos que SOMAM ao agregar (e DIVIDEM ao distribuir edição)
const ABSOLUTE_FIELDS = new Set<keyof PlanejamentoData>([
  "investimento", "leads", "mql", "reuniao_marcada", "reuniao_realizada",
  "vendas", "faturamento",
  "investimento_real", "leads_real", "mql_real",
  "reuniao_marcada_real", "reuniao_realizada_real", "vendas_real",
  "faturamento_real", "faturamento_comercial_real",
]);

// Soma um campo numérico, ignorando nulls. Retorna null só se TODOS forem null.
function sumField(rows: PlanejamentoData[], key: keyof PlanejamentoData): number | null {
  let total = 0;
  let hasValue = false;
  for (const r of rows) {
    const v = r[key];
    if (typeof v === "number" && isFinite(v)) {
      total += v;
      hasValue = true;
    }
  }
  return hasValue ? total : null;
}

// Agrega N linhas de planejamento somando absolutos e recalculando ratios.
function agregarPlanejamento(rows: PlanejamentoData[], chave: string): PlanejamentoData {
  if (rows.length === 1) return rows[0];
  const investimento     = sumField(rows, "investimento");
  const leads            = sumField(rows, "leads");
  const mql              = sumField(rows, "mql");
  const reuniao_marcada  = sumField(rows, "reuniao_marcada");
  const reuniao_realizada = sumField(rows, "reuniao_realizada");
  const vendas           = sumField(rows, "vendas");
  const faturamento      = sumField(rows, "faturamento");
  const cpl              = (investimento != null && leads && leads !== 0) ? +(investimento / leads).toFixed(2) : null;
  const pct_lead_mql     = (mql != null && leads && leads !== 0) ? +(mql / leads * 100).toFixed(1) : null;
  const pct_mql_rm       = (reuniao_marcada != null && mql && mql !== 0) ? +(reuniao_marcada / mql * 100).toFixed(1) : null;
  const pct_rm_rr        = (reuniao_realizada != null && reuniao_marcada && reuniao_marcada !== 0) ? +(reuniao_realizada / reuniao_marcada * 100).toFixed(1) : null;
  const pct_rr_venda     = (vendas != null && reuniao_realizada && reuniao_realizada !== 0) ? +(vendas / reuniao_realizada * 100).toFixed(1) : null;
  const ticket_medio     = (faturamento != null && vendas && vendas !== 0) ? +(faturamento / vendas).toFixed(0) : null;

  return {
    mes_ano: chave,
    investimento, cpl, leads,
    pct_lead_mql, pct_mql_rm, pct_rm_rr, pct_rr_venda,
    mql, reuniao_marcada, reuniao_realizada, vendas, ticket_medio, faturamento,
    ltv_recompra: rows[0]?.ltv_recompra ?? 2,
    margem_contribuicao: null,
    investimento_real:  sumField(rows, "investimento_real"),
    leads_real:         sumField(rows, "leads_real"),
    mql_real:           sumField(rows, "mql_real"),
    ltv_recompra_real:  rows[0]?.ltv_recompra_real ?? null,
    reuniao_marcada_real:    sumField(rows, "reuniao_marcada_real"),
    reuniao_realizada_real:  sumField(rows, "reuniao_realizada_real"),
    vendas_real:             sumField(rows, "vendas_real"),
    faturamento_real:        sumField(rows, "faturamento_real"),
    faturamento_comercial_real: sumField(rows, "faturamento_comercial_real"),
    ticket_medio_real:       sumField(rows, "ticket_medio_real"),
    cap_lead_dia:    rows[0]?.cap_lead_dia ?? 40,
    cap_reuniao_dia: rows[0]?.cap_reuniao_dia ?? 4,
    dim_pre_venda_real: null,
    dim_closer_real:    null,
  };
}

function div(a: number | null, b: number | null): number | null {
  if (a == null || b == null || b === 0) return null;
  return a / b;
}

function brl(v: number | null): string {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
}

function num(v: number | null): string {
  if (v == null || !isFinite(v)) return "—";
  const dec = v % 1 === 0 ? 0 : 1;
  return v.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function pct(v: number | null): string {
  if (v == null || !isFinite(v)) return "—";
  return v.toFixed(1) + "%";
}

type Fmt = "number" | "currency" | "percent";

function fmtVal(v: number | null, fmt: Fmt): string {
  if (fmt === "currency") return brl(v);
  if (fmt === "percent")  return pct(v);
  return num(v);
}

// ─── Editable cell ────────────────────────────────────────────────────────────

function EditableCell({
  value, format = "number", onChange, side = "plan", readOnly = false,
}: {
  value: number | null;
  format?: Fmt;
  onChange: (v: number | null) => void;
  side?: "plan" | "real";
  readOnly?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw]         = useState("");
  const ref = useRef<HTMLInputElement>(null);

  function open() {
    if (readOnly) return;
    setRaw(value != null ? String(value) : "");
    setEditing(true);
    setTimeout(() => { ref.current?.focus(); ref.current?.select(); }, 0);
  }

  function commit() {
    const parsed = parseFloat(raw.replace(",", "."));
    onChange(isNaN(parsed) ? null : parsed);
    setEditing(false);
  }

  const underline = readOnly
    ? ""
    : side === "plan"
      ? "border-b border-border/30 hover:border-sky-400/60 rounded-xl"
      : "border-b border-border/30 hover:border-emerald-400/60 rounded-xl";

  return (
    <div
      className={cn("min-h-[1.75rem] flex items-center justify-end transition-colors", !readOnly && "cursor-text", underline)}
      onClick={() => !editing && open()}
    >
      {editing ? (
        <input
          ref={ref}
          className="w-full bg-transparent text-right text-sm font-semibold text-foreground focus:outline-none"
          value={raw}
          onChange={e => setRaw(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false); }}
        />
      ) : (
        <span className={cn(
          "text-sm font-semibold",
          value == null
            ? "text-muted-foreground/30"
            : side === "plan" ? "text-sky-300" : "text-emerald-300"
        )}>
          {value != null ? fmtVal(value, format) : "—"}
        </span>
      )}
    </div>
  );
}

// ─── Auto cell (from DB) ──────────────────────────────────────────────────────

function AutoCell({ value, format = "number" }: { value: number | null; format?: Fmt }) {
  return (
    <div className="min-h-[1.75rem] flex items-center justify-end gap-1.5">
      {value != null && value !== 0 && (
        <RefreshCw className="h-2.5 w-2.5 text-emerald-500/50 shrink-0" />
      )}
      <span className={cn("text-sm font-semibold", value == null || value === 0 ? "text-muted-foreground/30" : "text-emerald-300")}>
        {value != null ? fmtVal(value, format) : "—"}
      </span>
    </div>
  );
}

// ─── Auto cell with manual override ──────────────────────────────────────────

function AutoEditableCell({
  manual, auto, format = "number", onChange, readOnly = false,
}: {
  manual: number | null;
  auto: number | null;
  format?: Fmt;
  onChange: (v: number | null) => void;
  readOnly?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  function open() {
    if (readOnly) return;
    setRaw(manual != null ? String(manual) : "");
    setEditing(true);
    setTimeout(() => { ref.current?.focus(); ref.current?.select(); }, 0);
  }

  function commit() {
    const s = raw.trim();
    if (s === "") {
      onChange(null);
    } else {
      const parsed = parseFloat(s.replace(",", "."));
      onChange(isNaN(parsed) ? null : parsed);
    }
    setEditing(false);
  }

  const isOverride = manual != null;
  const display = manual ?? auto;

  return (
    <div
      className={cn(
        "min-h-[1.75rem] flex items-center justify-end gap-1.5 transition-colors",
        !readOnly && "cursor-text border-b border-border/30 rounded-xl",
        !readOnly && (isOverride ? "hover:border-amber-400/60" : "hover:border-emerald-400/60")
      )}
      onClick={() => !editing && open()}
      title={readOnly ? undefined : isOverride ? "Valor manual — apague para voltar ao automático" : "Clique para sobrescrever o automático"}
    >
      {editing ? (
        <input
          ref={ref}
          className="w-full bg-transparent text-right text-sm font-semibold text-foreground focus:outline-none"
          value={raw}
          onChange={e => setRaw(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false); }}
          placeholder={auto != null ? fmtVal(auto, format) : ""}
        />
      ) : (
        <>
          {isOverride ? (
            <Pencil className="h-2.5 w-2.5 text-amber-400/80 shrink-0" />
          ) : (
            display != null && display !== 0 && <RefreshCw className="h-2.5 w-2.5 text-emerald-500/50 shrink-0" />
          )}
          <span className={cn(
            "text-sm font-semibold",
            display == null || display === 0
              ? "text-muted-foreground/30"
              : isOverride ? "text-amber-300" : "text-emerald-300"
          )}>
            {display != null ? fmtVal(display, format) : "—"}
          </span>
        </>
      )}
    </div>
  );
}

// ─── Calculated cell ──────────────────────────────────────────────────────────

function CalcCell({ value, format = "number", side = "plan" }: { value: number | null; format?: Fmt; side?: "plan" | "real" }) {
  return (
    <span className={cn(
      "text-sm",
      value == null ? "text-muted-foreground/25" : side === "plan" ? "text-muted-foreground" : "text-muted-foreground"
    )}>
      {value != null ? fmtVal(value, format) : "—"}
    </span>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionRow({
  label, icon: Icon, color,
}: {
  label: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <tr>
      <td colSpan={3} className="pt-6 pb-1 px-0">
        <div className={cn("flex items-center gap-2.5 px-4 py-2.5 rounded-lg", color)}>
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-[0.15em]">{label}</span>
        </div>
      </td>
    </tr>
  );
}

// ─── Table row ────────────────────────────────────────────────────────────────

function Row({
  label, pNode, rNode, stripe, indent,
}: {
  label: string;
  pNode: React.ReactNode;
  rNode: React.ReactNode;
  stripe?: boolean;
  indent?: boolean;
}) {
  return (
    <tr className={cn(
      "border-b border-border/10 transition-colors group hover:bg-white/[0.02]",
      stripe && "bg-white/[0.015]"
    )}>
      <td className={cn("px-4 py-2 w-[40%]", indent && "pl-8")}>
        <span className="text-[13px] text-muted-foreground group-hover:text-foreground/70 transition-colors">
          {label}
        </span>
      </td>
      <td className="px-4 py-2 w-[30%] border-l border-border/20 text-right">
        {pNode}
      </td>
      <td className="px-4 py-2 w-[30%] border-l border-border/20 text-right">
        {rNode}
      </td>
    </tr>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Planejamento() {
  const [collapsed, setCollapsed] = useState(false);
  const mesAtualStr = useCurrentMonth();
  const ANO       = Number(mesAtualStr.slice(0, 4));
  const [escopo, setEscopo]       = useState<Escopo>("mes");
  const [periodo, setPeriodo]     = useState(() => new Date().getMonth() + 1);
  const isAggregate = escopo !== "mes";

  // Em visões agregadas, o "mes" usado pra cálculos auto e exibição vira o primeiro mês do range
  const meses        = useMemo(() => mesesDoPeriodo(escopo, periodo), [escopo, periodo]);
  const mes          = meses[0] ?? 1;
  const mesAno       = mesAnoStr(ANO, mes);
  const mesesAno     = useMemo(() => meses.map((m) => mesAnoStr(ANO, m)), [meses, ANO]);
  const periodoLabel = useMemo(() => {
    if (escopo === "mes")       return `${MESES_FULL[mes - 1]} ${ANO}`;
    if (escopo === "trimestre") return `${TRIMESTRES.find(t => t.idx === periodo)?.full} ${ANO}`;
    if (escopo === "semestre")  return `${SEMESTRES.find(s => s.idx === periodo)?.full} ${ANO}`;
    return `Ano ${ANO}`;
  }, [escopo, periodo, mes, ANO]);

  // Dias úteis: soma os dias úteis de TODOS os meses no range
  const dias = useMemo(() => {
    let total = 0, uteis = 0;
    for (const m of meses) {
      const d = getDias(ANO, m);
      total += d.total;
      uteis += d.uteis;
    }
    return { total, uteis };
  }, [meses, ANO]);

  useRealtimeNegocios();
  useRealtimeTabelas();
  const { data: negocios = [] }       = useNegocios();
  const { data: planDb, isLoading: isLoadingMes }     = usePlanejamento(mesAno);
  const { data: planRows, isLoading: isLoadingRange } = usePlanejamentoMultiMes(isAggregate ? mesesAno : []);
  const isLoading = isLoadingMes || isLoadingRange;
  const { data: historico = [] }    = usePlanejamentoHistorico(mesAno, 6);
  const { data: filterOpts }        = useFilterOptions();
  const save = useSavePlanejamento();
  const [saved, setSaved] = useState(false);
  const [plan, setPlan]   = useState<PlanejamentoData | null>(null);
  const [editandoPlan, setEditandoPlan] = useState(false);
  const [editandoReal, setEditandoReal] = useState(false);
  const ai = useOpenAIAnalysis();

  // Filtros para o realizado
  const [filtroFonte, setFiltroFonte]     = useState("");
  const [filtroPipeline, setFiltroPipeline] = useState("");

  const EMPTY_PLAN: PlanejamentoData = {
    mes_ano: mesAno,
    investimento: null, cpl: null, leads: null,
    pct_lead_mql: null, pct_mql_rm: null, pct_rm_rr: null, pct_rr_venda: null,
    mql: null, reuniao_marcada: null, reuniao_realizada: null,
    vendas: null, ticket_medio: null, faturamento: null,
    ltv_recompra: 2, margem_contribuicao: null,
    investimento_real: null, leads_real: null, mql_real: null, ltv_recompra_real: null,
    reuniao_marcada_real: null, reuniao_realizada_real: null, vendas_real: null,
    faturamento_real: null, faturamento_comercial_real: null, ticket_medio_real: null,
    cap_lead_dia: 40, cap_reuniao_dia: 4, dim_pre_venda_real: null, dim_closer_real: null,
  };

  // Em modo agregado, usa a SOMA das linhas do range (read-only).
  // Em modo mensal, usa o estado local (editável) ou o que vem do banco.
  const pAgregado = useMemo(() => {
    if (!isAggregate || !planRows || planRows.length === 0) return null;
    return agregarPlanejamento(planRows, periodoLabel);
  }, [isAggregate, planRows, periodoLabel]);

  const p: PlanejamentoData = pAgregado ?? plan ?? planDb ?? EMPTY_PLAN;

  React.useEffect(() => {
    if (planDb) setPlan(planDb);
  }, [planDb, mesAno]);

  // (removido useEffect que travava edição em modo agregado — agora distribui)

  // Distribui um valor agregado pelos meses do range:
  // - Absolutos (investimento, leads, mql, vendas...): divide pelo nº de meses
  // - Ratios (cpl, %, ticket_medio): replica o mesmo valor em cada mês
  function updateAggregate(key: keyof PlanejamentoData, value: number | null) {
    if (!planRows || planRows.length === 0) return;
    const isAbs = ABSOLUTE_FIELDS.has(key);
    const valorPorMes = isAbs && value != null
      ? +(value / planRows.length).toFixed(2)
      : value;
    for (const row of planRows) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const novo = { ...row, [key]: valorPorMes } as any;
      save.mutate(novo, {
        onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 2000); },
      });
    }
  }

  function update(key: keyof PlanejamentoData, value: number | null) {
    const n = { ...p, mes_ano: mesAno, [key]: value };

    // ── Investimento e CPL são independentes → Leads é calculado ─────────
    if (key === "cpl" || key === "investimento") {
      n.leads = (n.investimento != null && n.cpl != null && n.cpl !== 0)
        ? Math.round(n.investimento / n.cpl)
        : null;
    }

    // ── Sync: editar número ↔ atualizar percentual ──────────────────────
    if (key === "mql" && n.leads && value != null)
      n.pct_lead_mql = +(value / n.leads * 100).toFixed(1);
    if (key === "reuniao_marcada" && n.mql && value != null)
      n.pct_mql_rm = +(value / n.mql * 100).toFixed(1);
    if (key === "reuniao_realizada" && n.reuniao_marcada && value != null)
      n.pct_rm_rr = +(value / n.reuniao_marcada * 100).toFixed(1);
    if (key === "vendas" && n.reuniao_realizada && value != null)
      n.pct_rr_venda = +(value / n.reuniao_realizada * 100).toFixed(1);

    // ── Sync: editar percentual ↔ atualizar número ──────────────────────
    if (key === "pct_lead_mql" && n.leads != null && value != null)
      n.mql = Math.round(n.leads * value / 100);
    if (key === "pct_mql_rm" && n.mql != null && value != null)
      n.reuniao_marcada = Math.round(n.mql * value / 100);
    if (key === "pct_rm_rr" && n.reuniao_marcada != null && value != null)
      n.reuniao_realizada = Math.round(n.reuniao_marcada * value / 100);
    if (key === "pct_rr_venda" && n.reuniao_realizada != null && value != null)
      n.vendas = Math.round(n.reuniao_realizada * value / 100);

    // ── Cascade: leads mudou (via cpl/investimento) → recalc mql ──────
    const leadsChanged = key === "cpl" || key === "investimento";
    if (leadsChanged && n.pct_lead_mql != null && n.leads != null)
      n.mql = Math.round(n.leads * n.pct_lead_mql / 100);

    // ── Cascade downstream ──────────────────────────────────────────────
    if (leadsChanged || ["pct_lead_mql", "mql"].includes(key)) {
      if (n.mql != null && n.pct_mql_rm != null)
        n.reuniao_marcada = Math.round(n.mql * n.pct_mql_rm / 100);
    }
    if (leadsChanged || ["pct_lead_mql", "mql", "pct_mql_rm", "reuniao_marcada"].includes(key)) {
      if (n.reuniao_marcada != null && n.pct_rm_rr != null)
        n.reuniao_realizada = Math.round(n.reuniao_marcada * n.pct_rm_rr / 100);
    }
    if (leadsChanged || ["pct_lead_mql", "mql", "pct_mql_rm", "reuniao_marcada", "pct_rm_rr", "reuniao_realizada"].includes(key)) {
      if (n.reuniao_realizada != null && n.pct_rr_venda != null)
        n.vendas = Math.round(n.reuniao_realizada * n.pct_rr_venda / 100);
    }

    setPlan(n);
    save.mutate(n, {
      onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 2000); },
    });
  }

  // ── Filtragem de negócios ──────────────────────────────────────────────
  const negociosFiltrados = useMemo(() => {
    let list = negocios;
    if (filtroFonte)    list = list.filter(n => n.lead_fonte === filtroFonte);
    if (filtroPipeline) list = list.filter(n => n.pipeline === filtroPipeline);
    return list;
  }, [negocios, filtroFonte, filtroPipeline]);

  // ── Realizados automáticos (mesma lógica do Dashboard) ────────────────────
  // Em escopo agregado, soma a contagem em TODOS os meses do range.
  const auto = useMemo(() => {
    const comerciaisFiltrados = negociosFiltrados.filter(n => isPipelineComercial(n.pipeline));
    const inAnyMes = (date: string | null | undefined) =>
      mesesAno.some(ma => inMonth(date, ma));
    const doMes = comerciaisFiltrados.filter(n => inAnyMes(n.data_inicio || n.created_at));
    const leads = doMes.length;
    const mql    = comerciaisFiltrados.filter(n => inAnyMes(n.data_mql)).length;
    const reuniaoMarcada = comerciaisFiltrados.filter(n => mesesAno.some(ma => inMonth(dataAgendamentoBase(n, ma), ma))).length;
    const reuniaoRealiz  = comerciaisFiltrados.filter(n => inAnyMes(n.data_reuniao_realizada) && reuniaoFoiRealizada(n)).length;
    const vendas       = comerciaisFiltrados.filter(n => inAnyMes(n.data_venda)).length;
    // Faturamento Global: todos os pipelines (respeitando dropdowns)
    const faturamento  = negociosFiltrados.filter(n => inAnyMes(n.data_venda)).reduce((s, n) => s + (n.total || 0), 0);
    // Faturamento Comercial: só pipelines comerciais
    const fatComercial = comerciaisFiltrados.filter(n => inAnyMes(n.data_venda)).reduce((s, n) => s + (n.total || 0), 0);
    return { leads, mql, reuniaoMarcada, reuniaoRealiz, vendas, faturamento, fatComercial };
  }, [negociosFiltrados, mesesAno]);

  // Investimento real automático: soma do gasto do Meta Ads nos meses do range.
  const { data: metaGastoTotal } = useMetaGasto(mesesAno);
  const investimentoMetaAuto = metaGastoTotal && metaGastoTotal > 0 ? metaGastoTotal : null;

  // ── Performance por SDR e Closer ──────────────────────────────────────────
  const performance = useMemo(() => {
    const sdrs = new Map<string, { agendamentos: number; reunioes: number; noShow: number }>();
    const closers = new Map<string, { reunioes: number; vendas: number; faturamento: number; noShow: number }>();
    const inAnyMes = (date: string | null | undefined) =>
      mesesAno.some(ma => inMonth(date, ma));

    negociosFiltrados.forEach(n => {
      // SDR
      if (n.sdr) {
        const s = sdrs.get(n.sdr) ?? { agendamentos: 0, reunioes: 0, noShow: 0 };
        if (mesesAno.some(ma => inMonth(dataAgendamentoBase(n, ma), ma))) s.agendamentos++;
        if (inAnyMes(n.data_reuniao_realizada) && reuniaoFoiRealizada(n)) s.reunioes++;
        if (eNoShow(n) && inAnyMes(n.data_reuniao_realizada)) s.noShow++;
        sdrs.set(n.sdr, s);
      }
      // Closer
      if (n.responsavel_reuniao) {
        const c = closers.get(n.responsavel_reuniao) ?? { reunioes: 0, vendas: 0, faturamento: 0, noShow: 0 };
        if (inAnyMes(n.data_reuniao_realizada) && reuniaoFoiRealizada(n)) c.reunioes++;
        if (inAnyMes(n.data_venda)) { c.vendas++; c.faturamento += n.total || 0; }
        if (eNoShow(n) && inAnyMes(n.data_reuniao_realizada)) c.noShow++;
        closers.set(n.responsavel_reuniao, c);
      }
    });

    return {
      sdrs: [...sdrs.entries()].map(([nome, d]) => ({ nome, ...d })).sort((a, b) => b.agendamentos - a.agendamentos),
      closers: [...closers.entries()].map(([nome, d]) => ({ nome, ...d })).sort((a, b) => b.vendas - a.vendas),
    };
  }, [negociosFiltrados, mesesAno]);

  // ── Cálculos Planejado ────────────────────────────────────────────────────
  const pInv  = p.investimento;
  const pCpl  = p.cpl;
  const pLead = (pInv != null && pCpl != null && pCpl !== 0) ? Math.round(pInv / pCpl) : null;
  const pMql  = p.mql;            const pRm   = p.reuniao_marcada;
  const pRr   = p.reuniao_realizada; const pVen = p.vendas;
  const pTicket = p.ticket_medio;
  const pFat  = pVen != null && pTicket != null ? pVen * pTicket : null;
  const pLtv  = p.ltv_recompra ?? 2;

  const pPctLdMql   = p.pct_lead_mql;
  const pMqlRm      = p.pct_mql_rm;
  const pPctRmLd    = div(pRm != null ? pRm * 100 : null, pLead);
  const pRmRr       = p.pct_rm_rr;
  const pRrVen      = p.pct_rr_venda;

  const pCustoRr    = div(pInv, pRr);
  const pRrDia      = div(pRr, dias.uteis);
  const pRoas       = div(pFat, pInv);
  const pCac        = div(pInv, pVen);
  const pLtvM       = pTicket != null ? pTicket * pLtv : null;
  const pMargem     = pFat != null ? pFat * 0.1 : null;
  const pRoi        = div(pMargem, pInv);
  const pEficLtvCac = div(pLtvM, pCac);
  const pPayback    = div(pCac, pTicket);
  const pLucroUnit  = pTicket != null ? pTicket * 0.1 : null;
  const pEficLucro  = pLtvM != null && pLucroUnit != null ? div(pLtvM - pLucroUnit, pCac) : null;

  // ── Cálculos Realizado ────────────────────────────────────────────────────
  const rInv  = p.investimento_real ?? investimentoMetaAuto;
  const rLead = p.leads_real ?? auto.leads;
  const rMql  = p.mql_real ?? auto.mql;
  const rRm   = p.reuniao_marcada_real    ?? auto.reuniaoMarcada;
  const rRr   = p.reuniao_realizada_real  ?? auto.reuniaoRealiz;
  const rVen  = p.vendas_real             ?? auto.vendas;
  const rFat  = p.faturamento_comercial_real ?? auto.fatComercial;
  const rLtv  = p.ltv_recompra_real ?? pLtv;

  const rCpl        = div(rInv, rLead);
  const rPctLdMql   = div(rMql  != null ? rMql * 100 : null, rLead);
  const rMqlRm      = div(rRm   * 100, rMql);
  const rPctRmLd    = div(rRm   * 100, rLead);
  const rRmRr       = div(rRr   * 100, rRm);
  const rCustoRr    = div(rInv, rRr);
  const rRrDia      = div(rRr, dias.uteis);
  const rRrVen      = div(rVen  * 100, rRr);
  const rTicket     = p.ticket_medio_real ?? div(rFat, rVen);
  const rRoas       = div(rFat, rInv);
  const rCac        = div(rInv, rVen);
  const rLtvM       = rTicket != null ? rTicket * rLtv : null;
  const rMargem     = rFat * 0.1;
  const rRoi        = div(rMargem, rInv);
  const rEficLtvCac = div(rLtvM, rCac);
  const rPayback    = div(rCac, rTicket);
  const rLucroUnit  = rTicket != null ? rTicket * 0.1 : null;
  const rEficLucro  = rLtvM != null && rLucroUnit != null ? div(rLtvM - rLucroUnit, rCac) : null;

  // ── Dimensionamento Comercial (planejado E realizado = calculados) ─────────
  // Quantas pessoas o volume exige, dada a capacidade/dia × dias úteis.
  // Planejado usa as metas; Realizado usa o que de fato aconteceu (tempo real),
  // com override manual opcional (dim_*_real).
  const capLeadDia    = p.cap_lead_dia ?? 40;
  const capReuniaoDia = p.cap_reuniao_dia ?? 4;
  const pDimPreVenda = div(pRm, capLeadDia * dias.uteis);
  const pDimCloser   = div(pRr, capReuniaoDia * dias.uteis);
  const rDimPreVenda = div(rRm, capLeadDia * dias.uteis);
  const rDimCloser   = div(rRr, capReuniaoDia * dias.uteis);

  // Em modo agregado, usa updateAggregate (distribui pelos meses do range).
  const updateField = (key: keyof PlanejamentoData, value: number | null) => {
    if (isAggregate) updateAggregate(key, value);
    else update(key, value);
  };

  // ── Cell shorthands ───────────────────────────────────────────────────────
  const EP = (key: keyof PlanejamentoData, fmt?: Fmt) =>
    <EditableCell value={p[key] as number | null} format={fmt} side="plan" onChange={v => updateField(key, v)} readOnly={!editandoPlan} />;
  const ER = (key: keyof PlanejamentoData, fmt?: Fmt) =>
    <EditableCell value={p[key] as number | null} format={fmt} side="real" onChange={v => updateField(key, v)} readOnly={!editandoReal} />;
  const Auto = (val: number | null, fmt?: Fmt) =>
    <AutoCell value={val} format={fmt} />;
  const EA = (key: keyof PlanejamentoData, autoVal: number | null, fmt?: Fmt) =>
    <AutoEditableCell
      manual={p[key] as number | null}
      auto={autoVal}
      format={fmt}
      onChange={v => updateField(key, v)}
      readOnly={!editandoReal}
    />;
  const CP = (val: number | null, fmt?: Fmt) =>
    <CalcCell value={val} format={fmt} side="plan" />;
  const CR = (val: number | null, fmt?: Fmt) =>
    <CalcCell value={val} format={fmt} side="real" />;

  // Progress bar for month
  const hoje = new Date();
  const mesAtual = hoje.getMonth() + 1;
  const anoAtual = hoje.getFullYear();
  const diaAtual = hoje.getDate();
  const progressMes = (mes === mesAtual && ANO === anoAtual)
    ? Math.round((diaAtual / dias.total) * 100)
    : mes < mesAtual || ANO < anoAtual ? 100 : 0;

  // Dias restantes até o fim do mês
  const diasRestantes = useMemo(() => {
    if (mes !== mesAtual || ANO !== anoAtual) return { total: 0, uteis: 0 };
    let total = 0;
    let uteis = 0;
    for (let d = diaAtual + 1; d <= dias.total; d++) {
      total++;
      const dow = new Date(ANO, mes - 1, d).getDay();
      if (dow !== 0 && dow !== 6) uteis++;
    }
    return { total, uteis };
  }, [mes, mesAtual, diaAtual, dias.total]);

  function runAI() {
    ai.analyze({
      mes: `${MESES_FULL[mes - 1]} ${ANO}`,
      diasUteis: dias.uteis,
      diasRestantes: diasRestantes.uteis,
      planejado: {
        investimento: pInv, leads: pLead,
        pctLeadMql: pPctLdMql, mql: pMql,
        pctMqlRm: pMqlRm, reuniaoMarcada: pRm,
        pctRmRr: pRmRr, reuniaoRealizada: pRr,
        pctRrVenda: pRrVen, vendas: pVen,
        ticketMedio: pTicket, faturamento: pFat,
      },
      realizado: {
        investimento: rInv, leads: rLead,
        mql: rMql, reuniaoMarcada: rRm,
        reuniaoRealizada: rRr, vendas: rVen,
        faturamento: rFat,
      },
    });
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />

      <main className={cn("flex-1 transition-all duration-300 overflow-x-hidden", collapsed ? "ml-16" : "ml-56")}>

        {/* ── Top header ── */}
        <div className="sticky top-0 z-10 border-b border-border/20 bg-background/80 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Plano comercial</div>
              <h1 className="mt-0.5 font-display text-xl tracking-tight text-foreground md:text-2xl">
                Planejamento <span className="serif-italic text-brand-lime">Comercial</span>
              </h1>
              <p className="text-xs text-muted-foreground">
                {periodoLabel} · planejado vs realizado
                {isAggregate && (
                  <span className="ml-2 text-amber-400/80 font-semibold" title={`Valores absolutos serão divididos por ${meses.length} meses; percentuais e ticket replicam em todos`}>
                    · edição distribui pelos {meses.length} meses
                  </span>
                )}
              </p>
            </div>

            {/* Escopo + tabs */}
            <div className="flex flex-col items-end gap-2">
              {/* Seletor de escopo */}
              <div className="flex gap-1 rounded-xl bg-card/60 border border-border/20 p-0.5">
                {([
                  { key: "mes",       label: "Mês",       defaultPeriodo: new Date().getMonth() + 1 },
                  { key: "trimestre", label: "Trimestre", defaultPeriodo: Math.ceil((new Date().getMonth() + 1) / 3) },
                  { key: "semestre",  label: "Semestre",  defaultPeriodo: new Date().getMonth() + 1 <= 6 ? 1 : 2 },
                  { key: "ano",       label: "Anual",     defaultPeriodo: 1 },
                ] as const).map(opt => {
                  const isActive = escopo === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => { setEscopo(opt.key); setPeriodo(opt.defaultPeriodo); setPlan(null); }}
                      className={cn(
                        "px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all",
                        isActive
                          ? "bg-brand-lime/20 text-foreground ring-1 ring-brand-lime/30 shadow-sm"
                          : "text-muted-foreground/70 hover:text-foreground hover:bg-accent/30"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Period tabs (depende do escopo) */}
              <div className="flex gap-1 flex-wrap justify-end">
                {escopo === "mes" && (
                  <Select
                    value={String(periodo)}
                    onValueChange={(v) => { setPeriodo(Number(v)); setPlan(null); }}
                  >
                    <SelectTrigger className="h-9 w-[170px] rounded-xl border-border/30 bg-gradient-to-r from-brand-lime to-brand-lime-dark text-xs font-semibold text-brand-teal shadow-lg shadow-brand-lime/25 hover:opacity-95 focus:ring-2 focus:ring-brand-lime/40 focus:ring-offset-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      className="rounded-xl border-border/20 bg-card/95 backdrop-blur-xl shadow-2xl shadow-brand-lime/10"
                      position="popper"
                      sideOffset={6}
                    >
                      {MESES_FULL.map((nome, i) => {
                        const idx = i + 1;
                        const isCurrent = idx === mesAtual && ANO === anoAtual;
                        return (
                          <SelectItem
                            key={idx}
                            value={String(idx)}
                            className="rounded-lg text-xs font-semibold focus:bg-brand-lime/15 focus:text-foreground data-[state=checked]:bg-brand-lime/20 data-[state=checked]:text-foreground"
                          >
                            <span className="flex items-center gap-2">
                              {nome} <span className="text-muted-foreground/60">{ANO}</span>
                              {isCurrent && (
                                <span className="ml-1 inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                              )}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}

                {escopo === "trimestre" && TRIMESTRES.map(t => (
                  <button
                    key={t.idx}
                    onClick={() => { setPeriodo(t.idx); setPlan(null); }}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium transition-all rounded-xl",
                      periodo === t.idx
                        ? "bg-gradient-to-r from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/25 text-brand-teal"
                        : "bg-card/80 backdrop-blur-xl border border-border/20 text-muted-foreground/70 hover:text-foreground"
                    )}
                  >
                    {t.label}
                  </button>
                ))}

                {escopo === "semestre" && SEMESTRES.map(s => (
                  <button
                    key={s.idx}
                    onClick={() => { setPeriodo(s.idx); setPlan(null); }}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium transition-all rounded-xl",
                      periodo === s.idx
                        ? "bg-gradient-to-r from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/25 text-brand-teal"
                        : "bg-card/80 backdrop-blur-xl border border-border/20 text-muted-foreground/70 hover:text-foreground"
                    )}
                  >
                    {s.label}
                  </button>
                ))}

                {escopo === "ano" && (
                  <span className="px-4 py-1.5 text-xs font-medium rounded-xl bg-gradient-to-r from-brand-lime to-brand-lime-dark text-brand-teal shadow-lg shadow-brand-lime/25">
                    {ANO}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {saved && (
                <span className="flex items-center gap-1 text-[11px] text-success whitespace-nowrap">
                  <Check className="h-3 w-3" /> Salvo
                </span>
              )}
              <button
                onClick={() => setEditandoPlan(v => !v)}
                title={isAggregate ? `Edição distribui valores pelos ${meses.length} meses do período` : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all border",
                  editandoPlan
                    ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white border-transparent shadow-lg shadow-sky-500/20"
                    : "bg-card/80 border-border/30 text-sky-400 hover:border-sky-400/50 hover:text-sky-300"
                )}
              >
                {editandoPlan ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                {editandoPlan ? "Concluir Planejado" : "Editar Planejado"}
              </button>
              <button
                onClick={() => setEditandoReal(v => !v)}
                title={isAggregate ? `Edição distribui valores pelos ${meses.length} meses do período` : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all border",
                  editandoReal
                    ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white border-transparent shadow-lg shadow-emerald-500/20"
                    : "bg-card/80 border-border/30 text-emerald-400 hover:border-emerald-400/50 hover:text-emerald-300"
                )}
              >
                {editandoReal ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                {editandoReal ? "Concluir Realizado" : "Editar Realizado"}
              </button>
              <button
                onClick={runAI}
                disabled={ai.loading}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90 transition-opacity disabled:opacity-60"
              >
                {ai.loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BrainCircuit className="h-3.5 w-3.5" />}
                {ai.loading ? "Analisando..." : "Análise IA"}
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto p-5 md:p-6 space-y-4">

          {/* ── Month info bar ── */}
          <div className="grid grid-cols-3 gap-3">
            <div className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl px-4 py-3 flex items-center gap-3 border">
              <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-purple-600">
                <CalendarDays className="h-3 w-3 text-white shrink-0" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">Mês</p>
                <p className="text-sm font-semibold text-foreground">{MESES_FULL[mes - 1]} {ANO}</p>
              </div>
            </div>
            <div className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl px-4 py-3 flex items-center gap-3 border">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500/20 to-blue-600/20 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-sky-400">{dias.total}</span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">Dias Totais</p>
                {diasRestantes.total > 0 ? (
                  <p className="text-[11px] text-muted-foreground mt-0.5">faltam <span className="text-sky-400 font-semibold">{diasRestantes.total}</span> dias</p>
                ) : (
                  <div className="mt-1 h-1 w-24 rounded-full bg-muted/40 overflow-hidden">
                    <div className="h-full bg-sky-500/50 rounded-full transition-all" style={{ width: `${progressMes}%` }} />
                  </div>
                )}
              </div>
            </div>
            <div className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl px-4 py-3 flex items-center gap-3 border">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500/20 to-green-600/20 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-emerald-400">{dias.uteis}</span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">Dias Úteis</p>
                {diasRestantes.uteis > 0 ? (
                  <p className="text-[11px] text-muted-foreground mt-0.5">faltam <span className="text-emerald-400 font-semibold">{diasRestantes.uteis}</span> úteis</p>
                ) : (
                  <p className="text-[11px] text-muted-foreground mt-0.5">{dias.total - dias.uteis} fins de semana</p>
                )}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 px-1">
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-5 bg-gradient-to-r from-sky-500/60 to-blue-500/60 rounded-full" />
              <span className="text-[10px] text-muted-foreground/70">Campo manual (Planejado)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-5 bg-gradient-to-r from-emerald-500/60 to-green-500/60 rounded-full" />
              <span className="text-[10px] text-muted-foreground/70">Campo manual (Realizado)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <RefreshCw className="h-2.5 w-2.5 text-emerald-500/50" />
              <span className="text-[10px] text-muted-foreground/70">Automático do dashboard</span>
            </div>
          </div>

          {/* ── Filtros Realizado ── */}
          {filterOpts && (filterOpts.lead_fontes.length > 0 || filterOpts.pipelines.length > 0) && (
            <div className="flex items-center gap-3 px-1">
              <Filter className="h-3.5 w-3.5 text-muted-foreground/50" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">Filtros (Realizado):</span>
              {filterOpts.lead_fontes.length > 0 && (
                <select
                  value={filtroFonte}
                  onChange={e => setFiltroFonte(e.target.value)}
                  className="rounded-lg border border-border/30 bg-card px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                >
                  <option value="">Todas as fontes</option>
                  {filterOpts.lead_fontes.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              )}
              {filterOpts.pipelines.length > 0 && (
                <select
                  value={filtroPipeline}
                  onChange={e => setFiltroPipeline(e.target.value)}
                  className="rounded-lg border border-border/30 bg-card px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                >
                  <option value="">Todos os pipelines</option>
                  {filterOpts.pipelines.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              )}
              {(filtroFonte || filtroPipeline) && (
                <button onClick={() => { setFiltroFonte(""); setFiltroPipeline(""); }} className="text-[10px] text-muted-foreground hover:text-foreground underline">
                  Limpar
                </button>
              )}
            </div>
          )}

          {/* ── Table ── */}
          {isLoading ? (
            <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">Carregando...</div>
          ) : (
            <div className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl overflow-hidden border">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-border/20 bg-card/80">
                    <th className="px-4 py-3 text-left w-[40%]">
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
                        Métrica
                      </span>
                    </th>
                    <th className="px-4 py-3 text-right w-[30%] border-l border-border/20">
                      <div className="flex items-center justify-end gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-sky-400 to-blue-500" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-sky-400">
                          Planejado
                        </span>
                      </div>
                    </th>
                    <th className="px-4 py-3 text-right w-[30%] border-l border-border/20">
                      <div className="flex items-center justify-end gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-emerald-400 to-green-500" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-400">
                          Realizado
                        </span>
                      </div>
                    </th>
                  </tr>
                </thead>

                <tbody>

                  {/* ═══ Marketing ═══ */}
                  <SectionRow label="Premissas Marketing" icon={TrendingUp} color="bg-amber-500/5 text-amber-400 border-l-2 border-amber-500/30" />
                  <Row label="Investimento"
                    pNode={EP("investimento", "currency")}
                    rNode={EA("investimento_real", investimentoMetaAuto, "currency")} />
                  <Row label="Custo por Lead" stripe
                    pNode={EP("cpl", "currency")}
                    rNode={CR(rCpl, "currency")} />
                  <Row label="Leads Gerados"
                    pNode={CP(pLead)}
                    rNode={EA("leads_real", auto.leads)} />

                  {/* ═══ Pré-venda ═══ */}
                  <SectionRow label="Premissas Pré-venda" icon={Users} color="bg-sky-500/5 text-sky-400 border-l-2 border-sky-500/30" />
                  <Row label="% Lead → MQL"
                    pNode={EP("pct_lead_mql", "percent")}
                    rNode={CR(rPctLdMql, "percent")} />
                  <Row label="MQL" stripe
                    pNode={EP("mql")}
                    rNode={EA("mql_real", auto.mql)} />
                  <Row label="% MQL → Reunião Marcada"
                    pNode={EP("pct_mql_rm", "percent")}
                    rNode={CR(rMqlRm, "percent")} />
                  <Row label="Reunião Marcada" stripe
                    pNode={EP("reuniao_marcada")}
                    rNode={EA("reuniao_marcada_real", auto.reuniaoMarcada)} />
                  <Row label="% R.M / Leads"
                    pNode={CP(pPctRmLd, "percent")}
                    rNode={CR(rPctRmLd, "percent")} />
                  <Row label="% R.M → Reunião Realizada" stripe
                    pNode={EP("pct_rm_rr", "percent")}
                    rNode={CR(rRmRr, "percent")} />
                  <Row label="Reunião Realizada"
                    pNode={EP("reuniao_realizada")}
                    rNode={EA("reuniao_realizada_real", auto.reuniaoRealiz)} />
                  <Row label="Custo R.R" stripe
                    pNode={CP(pCustoRr, "currency")}
                    rNode={CR(rCustoRr, "currency")} />

                  {/* ═══ Venda ═══ */}
                  <SectionRow label="Premissas Venda" icon={ShoppingCart} color="bg-violet-500/5 text-violet-400 border-l-2 border-violet-500/30" />
                  <Row label="Reunião Realizada"
                    pNode={CP(pRr)}
                    rNode={EA("reuniao_realizada_real", auto.reuniaoRealiz)} />
                  <Row label="R.R / Dia" stripe
                    pNode={CP(pRrDia)}
                    rNode={CR(rRrDia)} />
                  <Row label="% R.R → Venda"
                    pNode={EP("pct_rr_venda", "percent")}
                    rNode={CR(rRrVen, "percent")} />
                  <Row label="Vendas" stripe
                    pNode={EP("vendas")}
                    rNode={EA("vendas_real", auto.vendas)} />
                  <Row label="Ticket Médio"
                    pNode={EP("ticket_medio", "currency")}
                    rNode={EA("ticket_medio_real", div(rFat, rVen), "currency")} />
                  <Row label="Faturamento Comercial" stripe
                    pNode={CP(pFat, "currency")}
                    rNode={EA("faturamento_comercial_real", auto.fatComercial, "currency")} />
                  <Row label="ROAS" stripe
                    pNode={CP(pRoas)}
                    rNode={CR(rRoas)} />
                  <Row label="CAC" stripe
                    pNode={CP(pCac, "currency")}
                    rNode={CR(rCac, "currency")} />
                  <Row label="LTV (recompra)"
                    pNode={EP("ltv_recompra")}
                    rNode={ER("ltv_recompra_real")} />

                  {/* ═══ Resultado ═══ */}
                  <SectionRow label="Premissas de Resultado" icon={BarChart3} color="bg-rose-500/5 text-rose-400 border-l-2 border-rose-500/30" />
                  <Row label="Faturamento Comercial" stripe
                    pNode={CP(pFat, "currency")}
                    rNode={EA("faturamento_comercial_real", auto.fatComercial, "currency")} />
                  <Row label="Margem de Contribuição (Fat × 10%)" stripe
                    pNode={CP(pMargem, "currency")}
                    rNode={CR(rMargem, "currency")} />
                  <Row label="ROI (Margem / Investimento)" stripe
                    pNode={CP(pRoi)}
                    rNode={CR(rRoi)} />
                  <Row label="Eficiência Econômica (LTV / CAC)"
                    pNode={CP(pEficLtvCac)}
                    rNode={CR(rEficLtvCac)} />
                  <Row label="Payback (CAC / Ticket)" stripe
                    pNode={CP(pPayback)}
                    rNode={CR(rPayback)} />
                  <Row label="Eficiência Econômica (LTV − Lucro Bruto / CAC)"
                    pNode={CP(pEficLucro)}
                    rNode={CR(rEficLucro)} />

                  {/* ═══ Dimensionamento ═══ */}
                  <SectionRow label="Dimensionamento Comercial" icon={Presentation} color="bg-cyan-500/5 text-cyan-400 border-l-2 border-cyan-500/30" />
                  <Row label="Lead por dia / Pré-Venda"
                    pNode={EP("cap_lead_dia")}
                    rNode={<span className="text-xs text-muted-foreground/30">—</span>} />
                  <Row label="Reuniões por dia / Closer" stripe
                    pNode={EP("cap_reuniao_dia")}
                    rNode={<span className="text-xs text-muted-foreground/30">—</span>} />
                  <Row label="Pré-Venda"
                    pNode={CP(pDimPreVenda)}
                    rNode={EA("dim_pre_venda_real", rDimPreVenda)} />
                  <Row label="Closer" stripe
                    pNode={CP(pDimCloser)}
                    rNode={EA("dim_closer_real", rDimCloser)} />

                  {/* Spacing row */}
                  <tr><td colSpan={3} className="py-3" /></tr>

                </tbody>
              </table>
            </div>
          )}

          {/* ── Análise IA ── */}
          {(ai.result || ai.error) && (
            <div className="rounded-xl border border-violet-500/30 bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-border/20 bg-violet-500/5">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-violet-400" />
                  <span className="text-xs font-bold uppercase tracking-widest text-violet-400">Plano de Ação — IA</span>
                </div>
                <button onClick={ai.clear} className="rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="px-5 py-4">
                {ai.error ? (
                  <p className="text-sm text-destructive">{ai.error}</p>
                ) : (
                  <div
                    className="prose prose-sm prose-invert max-w-none
                      prose-headings:text-foreground prose-headings:font-bold prose-headings:mt-4 prose-headings:mb-2
                      prose-p:text-muted-foreground prose-p:leading-relaxed
                      prose-li:text-muted-foreground prose-li:leading-relaxed
                      prose-strong:text-foreground
                      prose-ul:my-2 prose-ol:my-2"
                    dangerouslySetInnerHTML={{ __html: markdownToHtml(ai.result ?? "") }}
                  />
                )}
              </div>
            </div>
          )}

          {/* ── Performance por SDR / Closer ── */}
          {(performance.sdrs.length > 0 || performance.closers.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* SDRs */}
              {performance.sdrs.length > 0 && (
                <div className="rounded-xl border border-border/30 bg-card overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border/20 bg-sky-500/5">
                    <Users className="h-3.5 w-3.5 text-sky-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-sky-400">Performance SDRs</span>
                  </div>
                  <div className="divide-y divide-border/10">
                    {performance.sdrs.map(s => (
                      <div key={s.nome} className="flex items-center justify-between px-4 py-2.5 hover:bg-white/[0.02] transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full bg-sky-500/15 flex items-center justify-center text-[10px] font-bold text-sky-400">
                            {s.nome.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-xs font-medium text-foreground">{s.nome}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-muted-foreground"><span className="text-sky-300 font-semibold">{s.agendamentos}</span> agend.</span>
                          <span className="text-muted-foreground"><span className="text-emerald-300 font-semibold">{s.reunioes}</span> reun.</span>
                          {s.noShow > 0 && <span className="text-muted-foreground"><span className="text-red-400 font-semibold">{s.noShow}</span> no-show</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Closers */}
              {performance.closers.length > 0 && (
                <div className="rounded-xl border border-border/30 bg-card overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border/20 bg-violet-500/5">
                    <Presentation className="h-3.5 w-3.5 text-violet-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-violet-400">Performance Closers</span>
                  </div>
                  <div className="divide-y divide-border/10">
                    {performance.closers.map(c => {
                      const conv = c.reunioes > 0 ? ((c.vendas / c.reunioes) * 100).toFixed(0) : "0";
                      return (
                        <div key={c.nome} className="flex items-center justify-between px-4 py-2.5 hover:bg-white/[0.02] transition-colors">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-violet-500/15 flex items-center justify-center text-[10px] font-bold text-violet-400">
                              {c.nome.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs font-medium text-foreground">{c.nome}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs">
                            <span className="text-muted-foreground"><span className="text-emerald-300 font-semibold">{c.reunioes}</span> reun.</span>
                            <span className="text-muted-foreground"><span className="text-violet-300 font-semibold">{c.vendas}</span> vendas</span>
                            <span className="text-muted-foreground"><span className="text-foreground font-semibold">{conv}%</span> conv.</span>
                            <span className="text-muted-foreground font-semibold text-emerald-300">
                              {brl(c.faturamento)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Histórico de Meses ── */}
          {historico.length > 1 && (
            <div className="rounded-xl border border-border/30 bg-card overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-border/20 bg-amber-500/5">
                <History className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">Histórico — Planejado vs Realizado</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border/20">
                      <th className="px-3 py-2 text-left text-muted-foreground/50 font-bold uppercase tracking-wider text-[10px]">Métrica</th>
                      {historico.map(h => (
                        <th key={h.mes_ano} className={cn(
                          "px-3 py-2 text-center font-bold uppercase tracking-wider text-[10px]",
                          h.mes_ano === mesAno ? "text-primary" : "text-muted-foreground/50"
                        )}>
                          {MESES[parseInt(h.mes_ano.split("-")[1]) - 1]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {([
                      { label: "Leads", key: "leads" },
                      { label: "MQL", key: "mql" },
                      { label: "Reunião Marcada", key: "reuniao_marcada" },
                      { label: "Reunião Realizada", key: "reuniao_realizada" },
                      { label: "Vendas", key: "vendas" },
                      { label: "Faturamento", key: "faturamento", fmt: "currency" as const },
                      { label: "Investimento", key: "investimento", fmt: "currency" as const },
                    ] as { label: string; key: keyof PlanejamentoData; fmt?: "currency" }[]).map((row, ri) => (
                      <tr key={row.key} className={cn("border-b border-border/10", ri % 2 === 0 && "bg-white/[0.015]")}>
                        <td className="px-3 py-2 text-muted-foreground">{row.label}</td>
                        {historico.map(h => {
                          const v = h[row.key] as number | null;
                          return (
                            <td key={h.mes_ano} className={cn(
                              "px-3 py-2 text-center font-semibold",
                              h.mes_ano === mesAno ? "text-primary" : "text-muted-foreground"
                            )}>
                              {v != null ? (row.fmt === "currency" ? brl(v) : num(v)) : "—"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

// ─── Markdown simples → HTML ─────────────────────────────────────────────────

function markdownToHtml(md: string): string {
  return md
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => {
      return m.includes('1.') ? `<ol>${m}</ol>` : `<ul>${m}</ul>`;
    })
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/\n/g, '<br/>')
    .replace(/^/, '<p>').replace(/$/, '</p>')
    .replace(/<p><h([123])>/g, '<h$1>').replace(/<\/h([123])><\/p>/g, '</h$1>')
    .replace(/<p><ul>/g, '<ul>').replace(/<\/ul><\/p>/g, '</ul>')
    .replace(/<p><ol>/g, '<ol>').replace(/<\/ol><\/p>/g, '</ol>');
}
