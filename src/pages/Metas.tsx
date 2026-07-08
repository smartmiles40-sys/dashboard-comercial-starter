import { useState, useMemo, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNegocios } from "@/hooks/useNegocios";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import { writeMetas, useMetasMes, type MetasMes } from "@/hooks/useMetasMes";
import {
  writeMetasPessoais, useMetasPessoais, deleteMetaPessoal,
  EMPTY_META_VENDEDOR, EMPTY_META_SDR,
  type MetasPessoais, type MetasVendedor, type MetasSDR,
} from "@/hooks/useMetasPessoais";
import { inMonth } from "@/lib/dateUtils";
import { dedupVendas } from "@/lib/dedupVendas";
import { dataAgendamentoBase } from "@/lib/agendamentoBase";
import { reuniaoFoiRealizada, eNoShow } from "@/lib/reuniaoStatus";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Gauge } from "@/components/dashboard/metas/Gauge";
import { MemberAvatar } from "@/components/dashboard/MemberAvatar";
import { cn } from "@/lib/utils";
import {
  Pencil, Save, X, ChevronLeft, ChevronRight, Minus, EyeOff, Eye,
  Target, TrendingUp, CheckCircle2, AlertTriangle, Users, Award,
  Sparkles, Filter, ArrowUp, ArrowDown,
  type LucideIcon,
} from "lucide-react";
import { useHiddenPeople } from "@/hooks/useHiddenPeople";
import { useTeamApproval } from "@/hooks/useTeamMembers";
import { useManualLeads } from "@/hooks/useManualLeads";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mesAtual(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMesAno(p: string): string {
  if (!p) return "—";
  const [year, month] = p.split("-");
  const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${meses[parseInt(month, 10) - 1]} / ${year}`;
}

function navegarMes(p: string, delta: number): string {
  const [year, month] = p.split("-").map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function parseInput(v: string): number {
  const n = parseFloat(v.replace(/[R$\s%]/g, "").replace(/\./g, "").replace(",", "."));
  return isNaN(n) ? 0 : n;
}

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const fmtNum = (v: number) => new Intl.NumberFormat("pt-BR").format(v);
const fmtPct = (v: number) => v > 0 ? `${v.toFixed(1)}%` : "0%";

function buildGlobalMetas(d: Record<keyof MetasMes, string>): MetasMes {
  return {
    faturamento: parseInput(d.faturamento), faturamentoComercial: parseInput(d.faturamentoComercial),
    vendas: parseInput(d.vendas), leads: parseInput(d.leads), reunioes: parseInput(d.reunioes),
    ticketMedio: parseInput(d.ticketMedio), agendamentos: parseInput(d.agendamentos),
  };
}

function pctOf(real: number, meta: number, invert = false): number | null {
  if (meta <= 0) return null;
  if (invert) {
    if (real <= meta) return 100;
    return Math.max(0, (1 - (real - meta) / meta) * 100);
  }
  return (real / meta) * 100;
}

// ─── Card de Meta Global (redesenhado) ───────────────────────────────────────

interface MetaGlobalProps {
  label: string;
  realizado: number;
  meta: number;
  formatValue: (v: number) => string;
  icon: LucideIcon;
  accent: string;          // tailwind utility para o gradient/cor primary
  editando: boolean;
  inputValue: string;
  onInputChange: (v: string) => void;
}

function MetaGlobalCard({ label, realizado, meta, formatValue, icon: Icon, accent, editando, inputValue, onInputChange }: MetaGlobalProps) {
  const pct = meta > 0 ? Math.min((realizado / meta) * 100, 130) : 0;
  const atingido = pct >= 100;
  const overValue = atingido && meta > 0 ? realizado - meta : 0;
  const restante = !atingido && meta > 0 ? meta - realizado : 0;

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border backdrop-blur-xl p-5 transition-all",
      "bg-gradient-to-br from-card/70 via-card/40 to-card/40",
      atingido ? "border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.15)]"
               : meta > 0 ? "border-border/15 hover:border-border/30 shadow-lg"
                          : "border-border/10 border-dashed",
    )}>
      {/* glow decorativo */}
      <div className={cn("absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl opacity-30 pointer-events-none", accent)} />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg shadow-md bg-gradient-to-br", accent)}>
              <Icon className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">{label}</span>
            {atingido && (
              <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-emerald-300">
                <CheckCircle2 className="h-2.5 w-2.5" /> Bateu
              </span>
            )}
          </div>

          <p className={cn(
            "mt-2 text-3xl md:text-[28px] font-black tabular-nums leading-none",
            atingido ? "text-emerald-300" : "text-foreground"
          )}>
            {formatValue(realizado)}
          </p>

          <div className="mt-2 flex items-center gap-2 text-[11px]">
            <span className="text-muted-foreground/60">Meta:</span>
            {editando ? (
              <input
                type="text" value={inputValue} onChange={(e) => onInputChange(e.target.value)}
                placeholder="0"
                className="w-32 rounded-lg border border-border/30 bg-background/60 px-2 py-0.5 text-[11px] text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            ) : (
              <span className="font-semibold text-foreground tabular-nums">
                {meta > 0 ? formatValue(meta) : <span className="italic text-muted-foreground/40">Não definida</span>}
              </span>
            )}
          </div>
        </div>

        {meta > 0 && <Gauge pct={pct} size={68} stroke={6} />}
      </div>

      {meta > 0 && (
        <>
          {/* Delta */}
          <div className="relative mt-3 flex items-center justify-between text-[11px]">
            {atingido ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
                <ArrowUp className="h-3 w-3" />
                +{formatValue(overValue)} acima
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 font-bold text-amber-300">
                <ArrowDown className="h-3 w-3" />
                Faltam {formatValue(restante)}
              </span>
            )}
            <span className="font-bold tabular-nums" style={{ color: pct >= 100 ? "#10b981" : pct >= 70 ? "#f59e0b" : "#f43f5e" }}>
              {pct.toFixed(1)}%
            </span>
          </div>

          {/* Barra horizontal extra (overflow visível) */}
          <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-accent/30">
            <div className={cn("absolute inset-y-0 left-0 rounded-full transition-all duration-700", atingido ? "bg-gradient-to-r from-emerald-400 to-green-500" : pct >= 70 ? "bg-gradient-to-r from-amber-400 to-orange-500" : "bg-gradient-to-r from-rose-400 to-red-500")}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
        </>
      )}
    </div>
  );
}

// ─── Linha de métrica em PessoaCard ──────────────────────────────────────────

function MetricaLinha({ label, valor, formatValue, meta, editando, draftValue, onDraft, invert, isMonetary }: {
  label: string;
  valor: number;
  formatValue: (v: number) => string;
  meta: number;
  editando: boolean;
  draftValue: string;
  onDraft: (v: string) => void;
  invert?: boolean;
  isMonetary?: boolean;
}) {
  const pct = pctOf(valor, meta, invert);
  const atingido = pct != null && pct >= 100;

  return (
    <div className="rounded-lg border border-border/10 bg-card/40 px-2.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60">{label}</span>
        {pct != null && (
          <span className={cn(
            "text-[10px] font-black tabular-nums",
            atingido ? "text-emerald-300" : pct >= 70 ? "text-amber-300" : "text-rose-300"
          )}>
            {pct.toFixed(0)}%
          </span>
        )}
      </div>
      <p className={cn("mt-0.5 text-sm font-black tabular-nums", isMonetary ? "" : "")}>{formatValue(valor)}</p>
      <div className="mt-1.5 flex items-center gap-1.5">
        {editando ? (
          <input
            type="text" value={draftValue} onChange={(e) => onDraft(e.target.value)} placeholder="meta"
            className="flex-1 min-w-0 rounded border border-border/20 bg-background/60 px-1.5 py-0 text-[10px] text-foreground focus:border-primary focus:outline-none"
          />
        ) : (
          meta > 0 ? (
            <div className="flex-1 min-w-0">
              <div className="h-1 w-full rounded-full bg-accent/30 overflow-hidden">
                <div className={cn("h-full rounded-full transition-all", atingido ? "bg-emerald-400" : pct! >= 70 ? "bg-amber-400" : "bg-rose-400")}
                  style={{ width: `${Math.min(100, pct ?? 0)}%` }} />
              </div>
              <p className="mt-0.5 text-[9px] text-muted-foreground/50 tabular-nums">/ {formatValue(meta)}</p>
            </div>
          ) : (
            <span className="text-[9px] italic text-muted-foreground/40">sem meta</span>
          )
        )}
      </div>
    </div>
  );
}

// ─── Pessoa Card (vendedor/SDR unificado) ─────────────────────────────────────

type DraftV = Record<keyof MetasVendedor, string>;
type DraftS = Record<keyof MetasSDR, string>;

function emptyDraftV(): DraftV { return { reunioes:"", vendas:"", faturamento:"", conversao:"", noShow:"", ticketMedio:"" }; }
function emptyDraftS(): DraftS { return { agendamentos:"", faturamento:"", reunioes:"", noShow:"", ticketMedio:"" }; }

function metaVToDraft(m: MetasVendedor): DraftV {
  return {
    reunioes:    m.reunioes    > 0 ? String(m.reunioes)    : "",
    vendas:      m.vendas      > 0 ? String(m.vendas)      : "",
    faturamento: m.faturamento > 0 ? String(m.faturamento) : "",
    conversao:   m.conversao   > 0 ? String(m.conversao)   : "",
    noShow:      m.noShow      > 0 ? String(m.noShow)      : "",
    ticketMedio: m.ticketMedio > 0 ? String(m.ticketMedio) : "",
  };
}
function metaSToDraft(m: MetasSDR): DraftS {
  return {
    agendamentos: m.agendamentos > 0 ? String(m.agendamentos) : "",
    faturamento:  m.faturamento  > 0 ? String(m.faturamento)  : "",
    reunioes:     m.reunioes     > 0 ? String(m.reunioes)     : "",
    noShow:       m.noShow       > 0 ? String(m.noShow)       : "",
    ticketMedio:  m.ticketMedio  > 0 ? String(m.ticketMedio)  : "",
  };
}
function draftToMetaV(d: DraftV): MetasVendedor {
  return { reunioes: parseInput(d.reunioes), vendas: parseInput(d.vendas), faturamento: parseInput(d.faturamento), conversao: parseInput(d.conversao), noShow: parseInput(d.noShow), ticketMedio: parseInput(d.ticketMedio) };
}
function draftToMetaS(d: DraftS): MetasSDR {
  return { agendamentos: parseInput(d.agendamentos), faturamento: parseInput(d.faturamento), reunioes: parseInput(d.reunioes), noShow: parseInput(d.noShow), ticketMedio: parseInput(d.ticketMedio) };
}

interface PessoaCardProps {
  nome: string;
  tipo: "closer" | "sdr";
  score: number;
  realizadoComOuro: number; // pra exibição: faturamento ou agendamentos
  realizadoLabel: string;
  realizadoFmt: (v: number) => string;
  children: React.ReactNode; // grid de métricas
  editando: boolean;
  onRemove?: () => void;
  onHide?: () => void;
}

function PessoaCard({ nome, tipo, score, realizadoComOuro, realizadoLabel, realizadoFmt, children, editando, onRemove, onHide }: PessoaCardProps) {
  const corPrimaria = tipo === "closer"
    ? { bg: "bg-gradient-to-br from-emerald-400 to-green-600", ring: "ring-emerald-500/20", text: "text-emerald-300", glow: "shadow-emerald-500/20" }
    : { bg: "bg-gradient-to-br from-blue-500 to-indigo-600", ring: "ring-blue-500/20", text: "text-blue-300", glow: "shadow-blue-500/20" };

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border border-border/15 bg-card/60 backdrop-blur-xl p-4 transition-all hover:-translate-y-0.5",
      "hover:border-border/30",
      score >= 100 ? "shadow-[0_0_24px_rgba(16,185,129,0.15)]" : "shadow-md"
    )}>
      {/* Header: avatar + nome + score */}
      <div className="flex items-center gap-3">
        <MemberAvatar
          nome={nome}
          size={48}
          className={cn("shadow-lg ring-2 ring-offset-0", corPrimaria.glow, corPrimaria.ring)}
          fallbackBg={tipo === "closer"
            ? "linear-gradient(135deg,#34d399,#059669)"
            : "linear-gradient(135deg,#3b82f6,#4338ca)"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-black text-foreground">{nome}</p>
            <span className={cn(
              "rounded-full px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest",
              tipo === "closer" ? "bg-emerald-500/15 text-emerald-300" : "bg-blue-500/15 text-blue-300"
            )}>
              {tipo === "closer" ? "Closer" : "SDR"}
            </span>
          </div>
          <p className="mt-0.5 text-[10px] uppercase tracking-widest text-muted-foreground/60">{realizadoLabel}</p>
          <p className="text-base font-black tabular-nums text-foreground">{realizadoFmt(realizadoComOuro)}</p>
        </div>
        <Gauge pct={score} size={56} stroke={5} label="score" />
        <div className="absolute right-2 top-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onHide && (
            <button onClick={onHide} title="Ocultar"
              className="rounded-md bg-card/80 p-1 text-muted-foreground/70 hover:bg-amber-500/20 hover:text-amber-400 transition-colors">
              <EyeOff className="h-3 w-3" />
            </button>
          )}
          {editando && onRemove && (
            <button onClick={onRemove} title="Remover meta"
              className="rounded-md bg-card/80 p-1 text-muted-foreground/70 hover:bg-rose-500/20 hover:text-rose-400 transition-colors">
              <Minus className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Grid de métricas */}
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {children}
      </div>
    </div>
  );
}

// ─── Filtro de visualização ────────────────────────────────────────────────────

type FiltroPessoa = "todos" | "topo" | "risco";

function FiltroPessoasButtons({ value, onChange, total, batidos, risco }: {
  value: FiltroPessoa; onChange: (v: FiltroPessoa) => void;
  total: number; batidos: number; risco: number;
}) {
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-border/15 bg-card/50 backdrop-blur-xl p-1">
      <button onClick={() => onChange("todos")}
        className={cn("flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all",
          value === "todos" ? "bg-foreground/10 text-foreground" : "text-muted-foreground/70 hover:text-foreground")}>
        <Filter className="h-3 w-3" /> Todos
        <span className="rounded-full bg-accent/40 px-1.5 py-0 text-[9px] tabular-nums">{total}</span>
      </button>
      <button onClick={() => onChange("topo")}
        className={cn("flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all",
          value === "topo" ? "bg-emerald-500/20 text-emerald-300" : "text-muted-foreground/70 hover:text-foreground")}>
        <CheckCircle2 className="h-3 w-3" /> Bateram
        <span className="rounded-full bg-emerald-500/20 px-1.5 py-0 text-[9px] tabular-nums">{batidos}</span>
      </button>
      <button onClick={() => onChange("risco")}
        className={cn("flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all",
          value === "risco" ? "bg-rose-500/20 text-rose-300" : "text-muted-foreground/70 hover:text-foreground")}>
        <AlertTriangle className="h-3 w-3" /> Em risco
        <span className="rounded-full bg-rose-500/20 px-1.5 py-0 text-[9px] tabular-nums">{risco}</span>
      </button>
    </div>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Metas() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { filters } = useDashboardFilters();
  const { data: negocios, isLoading } = useNegocios(filters);
  const queryClient = useQueryClient();

  const [periodo, setPeriodo] = useState<string>(mesAtual);
  const { value: leadsManual } = useManualLeads(periodo);
  const [editando, setEditando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [filtroVendedores, setFiltroVendedores] = useState<FiltroPessoa>("todos");
  const [filtroSDRs, setFiltroSDRs] = useState<FiltroPessoa>("todos");

  const savedGlobal = useMetasMes(periodo);
  const savedPessoais = useMetasPessoais(periodo);

  const [draftGlobal, setDraftGlobal] = useState<Record<keyof MetasMes, string>>({
    faturamento:"", faturamentoComercial:"", vendas:"", leads:"", reunioes:"", ticketMedio:"", agendamentos:"",
  });
  const [draftV, setDraftV] = useState<Record<string, DraftV>>({});
  const [draftS, setDraftS] = useState<Record<string, DraftS>>({});
  const { hidden, hideVendedor: persistHideV, hideSDR: persistHideS, showVendedor: persistShowV, showSDR: persistShowS } = useHiddenPeople();
  const { isCloserAprovado, isSDRAprovado } = useTeamApproval();

  useEffect(() => {
    setEditando(false);
    setSalvo(false);
  }, [periodo]);

  useEffect(() => {
    if (!salvo) return;
    const t = setTimeout(() => setSalvo(false), 2000);
    return () => clearTimeout(t);
  }, [salvo]);

  const { stats, nomes } = useMemo(() => {
    if (!negocios) return { stats: null, nomes: { vendedores: [] as string[], sdrs: [] as string[] } };
    const PIPELINES_COMERCIAIS = new Set(["comercial 1 - se tu for eu vou", "comercial"]);
    const isComercial = (n: typeof negocios[number]) => PIPELINES_COMERCIAIS.has((n.pipeline || "").toLowerCase());

    const vendasGlobalArr   = dedupVendas(negocios.filter((n) => inMonth(n.data_venda, periodo) && isCloserAprovado(n.responsavel_reuniao)));
    const faturamento       = vendasGlobalArr.reduce((s, n) => s + (n.total || 0), 0);
    const comerciais        = negocios.filter(isComercial);
    const vendasComerciais  = comerciais.filter((n) => inMonth(n.data_venda, periodo) && isCloserAprovado(n.responsavel_reuniao));
    const faturamentoComercial = vendasComerciais.reduce((s, n) => s + (n.total || 0), 0);
    const totalVendas       = vendasComerciais.length;
    const reunioes     = comerciais.filter((n) => inMonth(n.data_reuniao_realizada, periodo) && reuniaoFoiRealizada(n) && isCloserAprovado(n.responsavel_reuniao)).length;
    const agendamentos = comerciais.filter((n) => inMonth(dataAgendamentoBase(n, periodo), periodo) && isSDRAprovado(n.sdr)).length;
    const leadsSupabase = comerciais.filter((n) => inMonth(n.data_inicio || n.created_at, periodo)).length;
    const leads        = leadsManual ?? leadsSupabase;

    const porV = new Map<string, { reunioes: number; vendas: number; faturamento: number; noShow: number }>();
    negocios.forEach((n) => {
      const v = n.responsavel_reuniao; if (!v) return;
      const c = porV.get(v) ?? { reunioes: 0, vendas: 0, faturamento: 0, noShow: 0 };
      const comercial = isComercial(n);
      porV.set(v, {
        reunioes:    c.reunioes    + (comercial && inMonth(n.data_reuniao_realizada, periodo) && reuniaoFoiRealizada(n) ? 1 : 0),
        vendas:      c.vendas      + (comercial && inMonth(n.data_venda, periodo) ? 1 : 0),
        faturamento: c.faturamento + (comercial && inMonth(n.data_venda, periodo) ? (n.total || 0) : 0),
        noShow:      c.noShow      + (comercial && (
          inMonth(n.data_noshow, periodo) ||
          (eNoShow(n) && inMonth(n.data_reuniao_realizada, periodo))
        ) ? 1 : 0),
      });
    });

    const porS = new Map<string, { agendamentos: number; faturamento: number; reunioes: number; noShow: number }>();
    negocios.forEach((n) => {
      const s = n.sdr; if (!s) return;
      const c = porS.get(s) ?? { agendamentos: 0, faturamento: 0, reunioes: 0, noShow: 0 };
      const comercial = isComercial(n);
      porS.set(s, {
        agendamentos: c.agendamentos + (comercial && inMonth(dataAgendamentoBase(n, periodo), periodo) ? 1 : 0),
        faturamento:  c.faturamento  + (comercial && inMonth(n.data_venda, periodo) ? (n.total || 0) : 0),
        reunioes:     c.reunioes     + (comercial && inMonth(n.data_reuniao_realizada, periodo) && reuniaoFoiRealizada(n) ? 1 : 0),
        noShow:       c.noShow       + (comercial && (
          inMonth(n.data_noshow, periodo) ||
          (eNoShow(n) && inMonth(n.data_reuniao_realizada, periodo))
        ) ? 1 : 0),
      });
    });

    return {
      stats: {
        faturamento, faturamentoComercial,
        vendas: totalVendas, leads, reunioes, agendamentos,
        ticketMedio: totalVendas > 0 ? faturamentoComercial / totalVendas : 0,
        porV, porS,
      },
      nomes: { vendedores: [...porV.keys()], sdrs: [...porS.keys()] },
    };
  }, [negocios, periodo, leadsManual, isCloserAprovado, isSDRAprovado]);

  const vendedoresExibir = useMemo(() => {
    const s = new Set([...Object.keys(savedPessoais.vendedores), ...nomes.vendedores]);
    return [...s].filter(n => !hidden.vendedores.includes(n) && isCloserAprovado(n)).sort();
  }, [savedPessoais.vendedores, nomes.vendedores, hidden.vendedores, isCloserAprovado]);

  const sdrsExibir = useMemo(() => {
    const s = new Set([...Object.keys(savedPessoais.sdrs), ...nomes.sdrs]);
    return [...s].filter(n => !hidden.sdrs.includes(n) && isSDRAprovado(n)).sort();
  }, [savedPessoais.sdrs, nomes.sdrs, hidden.sdrs, isSDRAprovado]);

  // Calcular score composto por pessoa (média dos atingimentos das metas pessoais)
  const scoreVendedores = useMemo(() => {
    const m = new Map<string, number>();
    vendedoresExibir.forEach((n) => {
      const meta = savedPessoais.vendedores[n] ?? EMPTY_META_VENDEDOR;
      const r = stats?.porV.get(n) ?? { reunioes: 0, vendas: 0, faturamento: 0, noShow: 0 };
      const conversao = r.reunioes > 0 ? (r.vendas / r.reunioes) * 100 : 0;
      const tm = r.vendas > 0 ? r.faturamento / r.vendas : 0;
      const pcts = [
        pctOf(r.faturamento, meta.faturamento),
        pctOf(r.vendas, meta.vendas),
        pctOf(r.reunioes, meta.reunioes),
        pctOf(conversao, meta.conversao),
        pctOf(tm, meta.ticketMedio),
        pctOf(r.noShow, meta.noShow, true),
      ].filter((v): v is number => v != null);
      m.set(n, pcts.length > 0 ? pcts.reduce((s, v) => s + v, 0) / pcts.length : 0);
    });
    return m;
  }, [vendedoresExibir, savedPessoais.vendedores, stats]);

  const scoreSDRs = useMemo(() => {
    const m = new Map<string, number>();
    sdrsExibir.forEach((n) => {
      const meta = savedPessoais.sdrs[n] ?? EMPTY_META_SDR;
      const r = stats?.porS.get(n) ?? { agendamentos: 0, faturamento: 0, reunioes: 0, noShow: 0 };
      const tm = r.agendamentos > 0 ? r.faturamento / r.agendamentos : 0;
      const pcts = [
        pctOf(r.agendamentos, meta.agendamentos),
        pctOf(r.faturamento, meta.faturamento),
        pctOf(r.reunioes, meta.reunioes),
        pctOf(tm, meta.ticketMedio),
        pctOf(r.noShow, meta.noShow, true),
      ].filter((v): v is number => v != null);
      m.set(n, pcts.length > 0 ? pcts.reduce((s, v) => s + v, 0) / pcts.length : 0);
    });
    return m;
  }, [sdrsExibir, savedPessoais.sdrs, stats]);

  const aplicaFiltro = (nome: string, score: number, f: FiltroPessoa) => {
    if (f === "topo") return score >= 100;
    if (f === "risco") return score < 70;
    return true;
  };

  const vendedoresFiltrados = useMemo(() => {
    return [...vendedoresExibir]
      .filter((n) => aplicaFiltro(n, scoreVendedores.get(n) ?? 0, filtroVendedores))
      .sort((a, b) => (scoreVendedores.get(b) ?? 0) - (scoreVendedores.get(a) ?? 0));
  }, [vendedoresExibir, scoreVendedores, filtroVendedores]);

  const sdrsFiltrados = useMemo(() => {
    return [...sdrsExibir]
      .filter((n) => aplicaFiltro(n, scoreSDRs.get(n) ?? 0, filtroSDRs))
      .sort((a, b) => (scoreSDRs.get(b) ?? 0) - (scoreSDRs.get(a) ?? 0));
  }, [sdrsExibir, scoreSDRs, filtroSDRs]);

  // Agregação geral (hero KPI)
  const heroSummary = useMemo(() => {
    const metasGlobaisDef = [
      { real: stats?.faturamento ?? 0,          meta: savedGlobal.faturamento },
      { real: stats?.faturamentoComercial ?? 0, meta: savedGlobal.faturamentoComercial },
      { real: stats?.vendas ?? 0,               meta: savedGlobal.vendas },
      { real: stats?.leads ?? 0,                meta: savedGlobal.leads },
      { real: stats?.reunioes ?? 0,             meta: savedGlobal.reunioes },
      { real: stats?.ticketMedio ?? 0,          meta: savedGlobal.ticketMedio },
      { real: stats?.agendamentos ?? 0,         meta: savedGlobal.agendamentos },
    ];
    const comMeta = metasGlobaisDef.filter((m) => m.meta > 0);
    const pctMedio = comMeta.length > 0
      ? comMeta.reduce((s, m) => s + Math.min(130, (m.real / m.meta) * 100), 0) / comMeta.length
      : 0;
    const batidasGlobais = comMeta.filter((m) => m.real >= m.meta).length;

    const closersBatidos = [...scoreVendedores.values()].filter((s) => s >= 100).length;
    const closersRisco   = [...scoreVendedores.values()].filter((s) => s > 0 && s < 70).length;
    const sdrsBatidos    = [...scoreSDRs.values()].filter((s) => s >= 100).length;
    const sdrsRisco      = [...scoreSDRs.values()].filter((s) => s > 0 && s < 70).length;

    return {
      pctMedio,
      batidasGlobais, totalGlobais: comMeta.length,
      pessoasBatidas: closersBatidos + sdrsBatidos,
      pessoasRisco:   closersRisco + sdrsRisco,
      totalPessoas:   vendedoresExibir.length + sdrsExibir.length,
    };
  }, [stats, savedGlobal, scoreVendedores, scoreSDRs, vendedoresExibir.length, sdrsExibir.length]);

  function handleEdit() {
    setDraftGlobal({
      faturamento:          savedGlobal.faturamento          > 0 ? String(savedGlobal.faturamento)          : "",
      faturamentoComercial: savedGlobal.faturamentoComercial > 0 ? String(savedGlobal.faturamentoComercial) : "",
      vendas:               savedGlobal.vendas               > 0 ? String(savedGlobal.vendas)               : "",
      leads:                savedGlobal.leads                > 0 ? String(savedGlobal.leads)                : "",
      reunioes:             savedGlobal.reunioes             > 0 ? String(savedGlobal.reunioes)             : "",
      ticketMedio:          savedGlobal.ticketMedio          > 0 ? String(savedGlobal.ticketMedio)          : "",
      agendamentos:         savedGlobal.agendamentos         > 0 ? String(savedGlobal.agendamentos)         : "",
    });
    const dv: Record<string, DraftV> = {};
    const ds: Record<string, DraftS> = {};
    vendedoresExibir.forEach((n) => { dv[n] = savedPessoais.vendedores[n] ? metaVToDraft(savedPessoais.vendedores[n]) : emptyDraftV(); });
    sdrsExibir.forEach((n) => { ds[n] = savedPessoais.sdrs[n] ? metaSToDraft(savedPessoais.sdrs[n]) : emptyDraftS(); });
    setDraftV(dv); setDraftS(ds);
    setEditando(true);
  }

  async function commitSave(feedback = true) {
    const g = buildGlobalMetas(draftGlobal);
    const p: MetasPessoais = {
      vendedores: Object.fromEntries(Object.entries(draftV).map(([n, d]) => [n, draftToMetaV(d)])),
      sdrs: Object.fromEntries(Object.entries(draftS).map(([n, d]) => [n, draftToMetaS(d)])),
    };
    setSalvando(true);
    try {
      await writeMetas(periodo, g);
      await writeMetasPessoais(periodo, p);
      queryClient.invalidateQueries({ queryKey: ["metas_config", periodo] });
      setEditando(false);
      if (feedback) setSalvo(true);
    } finally {
      setSalvando(false);
    }
  }

  async function navegarComSave(delta: number) {
    if (editando) await commitSave(false);
    setPeriodo((p) => navegarMes(p, delta));
  }

  const changeG = useCallback((k: keyof MetasMes, v: string) => setDraftGlobal((p) => ({ ...p, [k]: v })), []);
  const changeV = useCallback((nome: string, k: keyof MetasVendedor, v: string) =>
    setDraftV((p) => ({ ...p, [nome]: { ...(p[nome] ?? emptyDraftV()), [k]: v } })), []);
  const changeS = useCallback((nome: string, k: keyof MetasSDR, v: string) =>
    setDraftS((p) => ({ ...p, [nome]: { ...(p[nome] ?? emptyDraftS()), [k]: v } })), []);

  const removeVendedor = useCallback(async (nome: string) => {
    setDraftV(prev => { const n = { ...prev }; delete n[nome]; return n; });
    try { await deleteMetaPessoal(periodo, "vendedor", nome); } catch { /* silent */ }
    queryClient.invalidateQueries({ queryKey: ["metas_config", periodo] });
  }, [periodo, queryClient]);

  const removeSDR = useCallback(async (nome: string) => {
    setDraftS(prev => { const n = { ...prev }; delete n[nome]; return n; });
    try { await deleteMetaPessoal(periodo, "sdr", nome); } catch { /* silent */ }
    queryClient.invalidateQueries({ queryKey: ["metas_config", periodo] });
  }, [periodo, queryClient]);

  const isAtual = periodo === mesAtual();

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={cn("flex-1 transition-all duration-300 p-5 md:p-6 space-y-6 overflow-x-hidden", sidebarCollapsed ? "ml-16" : "ml-56")}>

        {/* ── Header ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/25">
              <Target className="h-5 w-5 text-brand-teal" />
            </div>
            <div>
              <div className="eyebrow">Performance comercial</div>
              <h1 className="mt-0.5 font-display text-2xl tracking-tight text-foreground md:text-[1.75rem]">
                Metas <span className="serif-italic text-brand-lime">& Atingimento</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 overflow-hidden rounded-2xl border border-border/15 bg-card/60 backdrop-blur-xl px-2 py-1.5">
              <button onClick={() => navegarComSave(-1)} className="rounded p-0.5 text-muted-foreground/70 hover:bg-accent hover:text-foreground transition-colors">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[120px] text-center text-xs font-medium text-foreground">
                {formatMesAno(periodo)}
                {isAtual && <span className="ml-1.5 rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary">Atual</span>}
              </span>
              <button onClick={() => navegarComSave(1)} className="rounded p-0.5 text-muted-foreground/70 hover:bg-accent hover:text-foreground transition-colors">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {salvo && (
              <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" /> Salvo!
              </span>
            )}

            {editando ? (
              <div className="flex gap-2">
                <button onClick={() => setEditando(false)} className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-muted-foreground/70 hover:bg-accent border border-border/20 transition-colors">
                  <X className="h-3.5 w-3.5" /> Cancelar
                </button>
                <button onClick={() => commitSave()} disabled={salvando} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/30 px-3 py-1.5 text-xs font-semibold text-brand-teal hover:opacity-90 transition-opacity disabled:opacity-60">
                  <Save className="h-3.5 w-3.5" /> {salvando ? "Salvando…" : "Salvar Metas"}
                </button>
              </div>
            ) : (
              <button onClick={handleEdit} className="flex items-center gap-1.5 rounded-xl border border-border/30 px-3 py-1.5 text-xs text-muted-foreground/70 hover:bg-accent hover:text-foreground transition-colors">
                <Pencil className="h-3.5 w-3.5" /> Editar Metas
              </button>
            )}
          </div>
        </div>

        {/* ── Hero KPI ── */}
        <div className="relative overflow-hidden rounded-3xl border border-border/15 bg-gradient-to-br from-brand-teal-soft/25 via-brand-teal-light/10 to-card/40 backdrop-blur-2xl p-6 shadow-xl">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-brand-lime/12 blur-3xl pointer-events-none" />
          <div className="absolute -left-12 -bottom-12 h-56 w-56 rounded-full bg-brand-teal-soft/25 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col md:flex-row items-center gap-6">
            <div className="flex items-center gap-5">
              <Gauge pct={heroSummary.pctMedio} size={132} stroke={11} showValue={false} />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Atingimento médio</p>
                <p className="text-5xl font-black tabular-nums leading-none mt-1"
                  style={{ color: heroSummary.pctMedio >= 100 ? "#10b981" : heroSummary.pctMedio >= 70 ? "#f59e0b" : "#f43f5e" }}>
                  {heroSummary.pctMedio.toFixed(0)}%
                </p>
                <p className="mt-1 text-xs text-muted-foreground/70">
                  {heroSummary.batidasGlobais > 0 ? <><b className="text-foreground">{heroSummary.batidasGlobais}</b> de {heroSummary.totalGlobais} metas globais batidas</> : "Defina metas globais para acompanhar"}
                </p>
              </div>
            </div>

            <div className="md:ml-auto grid grid-cols-3 gap-3 w-full md:w-auto">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-300/80">Bateram meta</p>
                <p className="mt-1 text-2xl font-black tabular-nums text-emerald-300">{heroSummary.pessoasBatidas}</p>
                <p className="text-[10px] text-muted-foreground/60">de {heroSummary.totalPessoas} pessoas</p>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-amber-300/80">Em risco</p>
                <p className="mt-1 text-2xl font-black tabular-nums text-amber-300">{heroSummary.pessoasRisco}</p>
                <p className="text-[10px] text-muted-foreground/60">abaixo de 70%</p>
              </div>
              <div className="rounded-xl border border-border/15 bg-card/40 px-4 py-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/70">Período</p>
                <p className="mt-1 text-2xl font-black text-foreground leading-tight">{formatMesAno(periodo).split(" / ")[0]}</p>
                <p className="text-[10px] text-muted-foreground/60">{formatMesAno(periodo).split(" / ")[1]}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── SEÇÃO 1: Metas Globais ────────────────────────────────────────── */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-md shadow-brand-lime/30">
              <TrendingUp className="h-3.5 w-3.5 text-brand-teal" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Metas Globais</h2>
              <p className="text-[10px] text-muted-foreground/60">Refletem nas métricas do dashboard</p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              <MetaGlobalCard label="Faturamento Global"   icon={Sparkles}  accent="bg-emerald-500" realizado={stats?.faturamento ?? 0}          meta={savedGlobal.faturamento}          formatValue={fmt}    editando={editando} inputValue={draftGlobal.faturamento}          onInputChange={(v) => changeG("faturamento", v)} />
              <MetaGlobalCard label="Faturamento Comercial" icon={TrendingUp} accent="bg-blue-500"    realizado={stats?.faturamentoComercial ?? 0} meta={savedGlobal.faturamentoComercial} formatValue={fmt}    editando={editando} inputValue={draftGlobal.faturamentoComercial} onInputChange={(v) => changeG("faturamentoComercial", v)} />
              <MetaGlobalCard label="Vendas Fechadas"      icon={CheckCircle2} accent="bg-amber-500" realizado={stats?.vendas ?? 0}              meta={savedGlobal.vendas}               formatValue={fmtNum} editando={editando} inputValue={draftGlobal.vendas}               onInputChange={(v) => changeG("vendas", v)} />
              <MetaGlobalCard label="Total de Leads"       icon={Users}     accent="bg-fuchsia-500" realizado={stats?.leads ?? 0}                meta={savedGlobal.leads}                formatValue={fmtNum} editando={editando} inputValue={draftGlobal.leads}                onInputChange={(v) => changeG("leads", v)} />
              <MetaGlobalCard label="Reuniões"             icon={Award}     accent="bg-violet-500"  realizado={stats?.reunioes ?? 0}             meta={savedGlobal.reunioes}             formatValue={fmtNum} editando={editando} inputValue={draftGlobal.reunioes}             onInputChange={(v) => changeG("reunioes", v)} />
              <MetaGlobalCard label="Ticket Médio"         icon={Target}    accent="bg-rose-500"    realizado={stats?.ticketMedio ?? 0}          meta={savedGlobal.ticketMedio}          formatValue={fmt}    editando={editando} inputValue={draftGlobal.ticketMedio}          onInputChange={(v) => changeG("ticketMedio", v)} />
              <MetaGlobalCard label="Agendamentos (SDRs)"  icon={Users}     accent="bg-cyan-500"    realizado={stats?.agendamentos ?? 0}         meta={savedGlobal.agendamentos}         formatValue={fmtNum} editando={editando} inputValue={draftGlobal.agendamentos}         onInputChange={(v) => changeG("agendamentos", v)} />
            </div>
          )}
        </section>

        {/* ── SEÇÃO 2: Vendedores (Closers) ────────────────────────────────── */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-500 shadow-md shadow-emerald-500/30">
                <Award className="h-3.5 w-3.5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">Closers</h2>
                <p className="text-[10px] text-muted-foreground/60">Realizado vs meta — ordenado por score</p>
              </div>
            </div>
            <div className="ml-auto">
              <FiltroPessoasButtons
                value={filtroVendedores} onChange={setFiltroVendedores}
                total={vendedoresExibir.length}
                batidos={[...scoreVendedores.values()].filter((s) => s >= 100).length}
                risco={[...scoreVendedores.values()].filter((s) => s > 0 && s < 70).length}
              />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}</div>
          ) : vendedoresFiltrados.length === 0 ? (
            <p className="rounded-2xl border border-border/10 border-dashed bg-card/30 py-8 text-center text-sm text-muted-foreground/60">
              {filtroVendedores === "todos" ? "Nenhum closer encontrado no período" : "Nenhum closer no filtro selecionado"}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {vendedoresFiltrados.map((nome) => {
                const r = stats?.porV.get(nome) ?? { reunioes: 0, vendas: 0, faturamento: 0, noShow: 0 };
                const meta = savedPessoais.vendedores[nome] ?? EMPTY_META_VENDEDOR;
                const conversao = r.reunioes > 0 ? (r.vendas / r.reunioes) * 100 : 0;
                const tm = r.vendas > 0 ? r.faturamento / r.vendas : 0;
                const score = scoreVendedores.get(nome) ?? 0;
                const draft = draftV[nome] ?? emptyDraftV();
                return (
                  <PessoaCard
                    key={nome} nome={nome} tipo="closer" score={score}
                    realizadoComOuro={r.faturamento} realizadoLabel="Faturamento" realizadoFmt={fmt}
                    editando={editando}
                    onRemove={() => removeVendedor(nome)}
                    onHide={() => persistHideV(nome)}>
                    <MetricaLinha label="Vendas"      valor={r.vendas}      formatValue={fmtNum} meta={meta.vendas}      editando={editando} draftValue={draft.vendas}      onDraft={(v) => changeV(nome, "vendas", v)} />
                    <MetricaLinha label="Reuniões"    valor={r.reunioes}    formatValue={fmtNum} meta={meta.reunioes}    editando={editando} draftValue={draft.reunioes}    onDraft={(v) => changeV(nome, "reunioes", v)} />
                    <MetricaLinha label="Conversão"   valor={conversao}     formatValue={fmtPct} meta={meta.conversao}   editando={editando} draftValue={draft.conversao}   onDraft={(v) => changeV(nome, "conversao", v)} />
                    <MetricaLinha label="Ticket Médio" valor={tm}            formatValue={fmt}    meta={meta.ticketMedio} editando={editando} draftValue={draft.ticketMedio} onDraft={(v) => changeV(nome, "ticketMedio", v)} isMonetary />
                    <MetricaLinha label="No-Show"     valor={r.noShow}      formatValue={fmtNum} meta={meta.noShow}      editando={editando} draftValue={draft.noShow}      onDraft={(v) => changeV(nome, "noShow", v)} invert />
                    <MetricaLinha label="Faturamento" valor={r.faturamento} formatValue={fmt}    meta={meta.faturamento} editando={editando} draftValue={draft.faturamento} onDraft={(v) => changeV(nome, "faturamento", v)} isMonetary />
                  </PessoaCard>
                );
              })}
            </div>
          )}
        </section>

        {/* ── SEÇÃO 3: SDRs ──────────────────────────────────────────────────── */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/30">
                <Users className="h-3.5 w-3.5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">SDRs</h2>
                <p className="text-[10px] text-muted-foreground/60">Realizado vs meta — ordenado por score</p>
              </div>
            </div>
            <div className="ml-auto">
              <FiltroPessoasButtons
                value={filtroSDRs} onChange={setFiltroSDRs}
                total={sdrsExibir.length}
                batidos={[...scoreSDRs.values()].filter((s) => s >= 100).length}
                risco={[...scoreSDRs.values()].filter((s) => s > 0 && s < 70).length}
              />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">{[...Array(2)].map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
          ) : sdrsFiltrados.length === 0 ? (
            <p className="rounded-2xl border border-border/10 border-dashed bg-card/30 py-8 text-center text-sm text-muted-foreground/60">
              {filtroSDRs === "todos" ? "Nenhum SDR encontrado no período" : "Nenhum SDR no filtro selecionado"}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {sdrsFiltrados.map((nome) => {
                const r = stats?.porS.get(nome) ?? { agendamentos: 0, faturamento: 0, reunioes: 0, noShow: 0 };
                const meta = savedPessoais.sdrs[nome] ?? EMPTY_META_SDR;
                const tm = r.agendamentos > 0 ? r.faturamento / r.agendamentos : 0;
                const score = scoreSDRs.get(nome) ?? 0;
                const draft = draftS[nome] ?? emptyDraftS();
                return (
                  <PessoaCard
                    key={nome} nome={nome} tipo="sdr" score={score}
                    realizadoComOuro={r.agendamentos} realizadoLabel="Agendamentos" realizadoFmt={fmtNum}
                    editando={editando}
                    onRemove={() => removeSDR(nome)}
                    onHide={() => persistHideS(nome)}>
                    <MetricaLinha label="Reuniões"      valor={r.reunioes}    formatValue={fmtNum} meta={meta.reunioes}    editando={editando} draftValue={draft.reunioes}    onDraft={(v) => changeS(nome, "reunioes", v)} />
                    <MetricaLinha label="Receita orig." valor={r.faturamento} formatValue={fmt}    meta={meta.faturamento} editando={editando} draftValue={draft.faturamento} onDraft={(v) => changeS(nome, "faturamento", v)} isMonetary />
                    <MetricaLinha label="Ticket Médio"  valor={tm}            formatValue={fmt}    meta={meta.ticketMedio} editando={editando} draftValue={draft.ticketMedio} onDraft={(v) => changeS(nome, "ticketMedio", v)} isMonetary />
                    <MetricaLinha label="No-Show"       valor={r.noShow}      formatValue={fmtNum} meta={meta.noShow}      editando={editando} draftValue={draft.noShow}      onDraft={(v) => changeS(nome, "noShow", v)} invert />
                    <MetricaLinha label="Agendamentos"  valor={r.agendamentos} formatValue={fmtNum} meta={meta.agendamentos} editando={editando} draftValue={draft.agendamentos} onDraft={(v) => changeS(nome, "agendamentos", v)} />
                  </PessoaCard>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Pessoas Ocultas ──────────────────────────────────────────────── */}
        {(hidden.vendedores.length > 0 || hidden.sdrs.length > 0) && (
          <section className="space-y-3 animate-fade-in-up">
            <div className="flex items-center gap-2 border-b border-border/20 pb-2">
              <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-amber-400 to-orange-500"><EyeOff className="h-3 w-3 text-white" /></div>
              <div>
                <h2 className="text-sm font-bold text-foreground">Pessoas Ocultas</h2>
                <p className="text-[11px] text-muted-foreground/60">Não aparecem em nenhum relatório. Clique para restaurar.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {hidden.vendedores.map((nome) => (
                <button key={`v-${nome}`} onClick={() => persistShowV(nome)}
                  className="flex items-center gap-1.5 rounded-xl border border-border/20 bg-card/60 backdrop-blur-xl px-3 py-1.5 text-xs text-muted-foreground hover:border-emerald-500/30 hover:text-emerald-400 transition-colors">
                  <Eye className="h-3.5 w-3.5" />
                  {nome}
                  <span className="text-[9px] text-muted-foreground/40 ml-1">Closer</span>
                </button>
              ))}
              {hidden.sdrs.map((nome) => (
                <button key={`s-${nome}`} onClick={() => persistShowS(nome)}
                  className="flex items-center gap-1.5 rounded-xl border border-border/20 bg-card/60 backdrop-blur-xl px-3 py-1.5 text-xs text-muted-foreground hover:border-blue-500/30 hover:text-blue-400 transition-colors">
                  <Eye className="h-3.5 w-3.5" />
                  {nome}
                  <span className="text-[9px] text-muted-foreground/40 ml-1">SDR</span>
                </button>
              ))}
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
