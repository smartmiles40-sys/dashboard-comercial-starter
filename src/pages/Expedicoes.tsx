import { useEffect, useMemo, useState, type FormEvent, type ComponentType } from "react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Layers, Plus, ChevronDown, Pencil, Trash2, Check, Users, Calendar, CheckCircle2, Sparkles, Loader2,
} from "lucide-react";
import {
  useExpedicoes, useSaveExpedicao, useDeleteExpedicao,
  type Expedicao, type CorKey, type ExpedicaoInput,
} from "@/hooks/useExpedicoes";
import { getExpedicaoFoto } from "@/lib/expedicaoFoto";
import { useRealtimeTabelas } from "@/hooks/useRealtimeTabelas";
import { useRealtimeNegocios } from "@/hooks/useRealtimeNegocios";
import { useNegocios } from "@/hooks/useNegocios";
import { contarVendasExpedicao, confirmadosEfetivo } from "@/lib/expedicaoMatch";

// ─── Paleta (espelha TopKPICard / mockup) ───────────────────────────────────

interface CorTokens {
  grad: string; glow: string; bar: string;
  badgeBg: string; badgeText: string; ring: string;
}

const CORES: Record<CorKey, CorTokens> = {
  emerald: { grad: "from-emerald-400 to-teal-500",   glow: "shadow-emerald-500/25", bar: "from-emerald-400 to-teal-400",  badgeBg: "bg-emerald-500/15", badgeText: "text-emerald-300", ring: "border-emerald-500/20" },
  indigo:  { grad: "from-indigo-400 to-violet-500",  glow: "shadow-indigo-500/25",  bar: "from-indigo-400 to-violet-500", badgeBg: "bg-indigo-500/15",  badgeText: "text-indigo-300",  ring: "border-indigo-500/20" },
  amber:   { grad: "from-amber-400 to-orange-500",   glow: "shadow-amber-500/25",   bar: "from-amber-400 to-yellow-400",  badgeBg: "bg-amber-500/15",   badgeText: "text-amber-300",   ring: "border-amber-500/20" },
  sky:     { grad: "from-sky-400 to-blue-500",       glow: "shadow-sky-400/25",     bar: "from-sky-400 to-blue-500",      badgeBg: "bg-sky-500/15",     badgeText: "text-sky-300",     ring: "border-sky-500/20" },
  violet:  { grad: "from-violet-400 to-purple-500",  glow: "shadow-violet-500/25",  bar: "from-violet-400 to-purple-500", badgeBg: "bg-violet-500/15",  badgeText: "text-violet-300",  ring: "border-violet-500/20" },
  rose:    { grad: "from-red-400 to-rose-500",       glow: "shadow-red-500/25",     bar: "from-red-400 to-rose-500",      badgeBg: "bg-red-500/15",     badgeText: "text-red-300",     ring: "border-red-500/20" },
};

// ─── Seed inicial (botão "Carregar lista padrão" usa essa lista) ────────────

const SEED: ExpedicaoInput[] = [
  { nome: "Japão & China",    rota: "Turma 1 · primavera · sakura",  inicio: "2027-03-20", fim: "2027-03-31", confirmados: 0, capacidade: 20, cor: "rose"    },
  { nome: "Turquia & Grécia", rota: "Capadócia · Egeu",              inicio: "2027-05-05", fim: "2027-05-16", confirmados: 0, capacidade: 20, cor: "sky"     },
  { nome: "Peru",             rota: "Cusco · Machu Picchu",          inicio: "2027-06-10", fim: "2027-06-19", confirmados: 0, capacidade: 20, cor: "amber"   },
  { nome: "Islândia",         rota: "Anel Sul · cascatas e geysers", inicio: "2027-07-14", fim: "2027-07-24", confirmados: 0, capacidade: 20, cor: "indigo"  },
  { nome: "Amazônia",         rota: "Manaus · Rio Negro",            inicio: "2027-08-08", fim: "2027-08-15", confirmados: 0, capacidade: 20, cor: "emerald" },
  { nome: "Japão & China",    rota: "Turma 2 · outono · momiji",     inicio: "2027-09-18", fim: "2027-09-29", confirmados: 0, capacidade: 20, cor: "violet"  },
  { nome: "Egito",            rota: "Cairo · Nilo · Luxor",          inicio: "2027-10-14", fim: "2027-10-23", confirmados: 0, capacidade: 20, cor: "amber"   },
  { nome: "Tailândia",        rota: "Bangkok · Chiang Mai · ilhas",  inicio: "2027-11-09", fim: "2027-11-21", confirmados: 0, capacidade: 40, cor: "rose"    },
];

// Collapse state continua no localStorage — é preferência de UI, não dado.
const COLLAPSE_KEY = "setufor_expedicoes_collapse_v2";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MESES_ABR = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];

function pad(n: number) { return String(n).padStart(2, "0"); }

function fmtRange(ini: string, fim: string) {
  if (!ini || !fim) return "—";
  const [yi, mi, di] = ini.split("-");
  const [yf, mf, df] = fim.split("-");
  if (mi === mf && yi === yf) return `${parseInt(di, 10)}–${parseInt(df, 10)} ${MESES_ABR[parseInt(mi, 10) - 1]} ${yi}`;
  if (yi === yf) return `${parseInt(di, 10)} ${MESES_ABR[parseInt(mi, 10) - 1]} – ${parseInt(df, 10)} ${MESES_ABR[parseInt(mf, 10) - 1]} ${yi}`;
  return `${di}/${mi}/${yi} – ${df}/${mf}/${yf}`;
}

function fmtData(iso: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${pad(parseInt(d, 10))} ${MESES_ABR[parseInt(m, 10) - 1]} ${y}`;
}

function diasAte(iso: string): number | null {
  if (!iso) return null;
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(iso); alvo.setHours(0, 0, 0, 0);
  return Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
}

function useCollapsed() {
  const [set, setSet] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(COLLAPSE_KEY) || "[]")); }
    catch { return new Set(); }
  });
  useEffect(() => {
    try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify([...set])); } catch { /* ignore */ }
  }, [set]);
  return [set, setSet] as const;
}

// ─── KPI Card ────────────────────────────────────────────────────────────────

interface KpiProps {
  label: string;
  value: string | number;
  sub?: string;
  pct?: number;
  pctColor?: string;
  barGradient?: string;
  icon: ComponentType<{ className?: string }>;
  iconGradient: string;
  iconShadow: string;
  iconGlyph?: string;
  borderClass?: string;
  glowColor: string;
  delay?: number;
}

function KpiCard({ label, value, sub, pct, pctColor, barGradient, icon: Icon, iconGradient, iconShadow, iconGlyph = "text-white", borderClass, glowColor, delay = 0 }: KpiProps) {
  return (
    <div
      className={cn(
        "kpi-card animate-in-up relative overflow-hidden rounded-xl border bg-card/70 backdrop-blur-xl p-3.5 transition-all duration-500 hover:-translate-y-0.5",
        borderClass || "border-border/15",
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className="absolute -top-6 -right-6 h-20 w-20 rounded-full blur-2xl opacity-30 pointer-events-none"
        style={{ background: glowColor }}
      />
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">{label}</p>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight leading-none tabular-nums truncate">{value}</p>
          {typeof pct === "number" ? (
            <>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1 flex-1 rounded-full bg-accent/40 overflow-hidden progress-bar">
                  <div className={cn("h-full rounded-full bg-gradient-to-r", barGradient)} style={{ width: `${pct}%` }} />
                </div>
                <span className={cn("text-[10px] font-bold font-mono tabular-nums", pctColor)}>{pct}%</span>
              </div>
              {sub && <p className="mt-1 text-[10px] text-muted-foreground/60 font-medium truncate">{sub}</p>}
            </>
          ) : sub ? (
            <p className="mt-1 text-[10px] text-muted-foreground/60 font-medium truncate">{sub}</p>
          ) : null}
        </div>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-md", iconGradient, iconShadow)}>
          <Icon className={cn("h-4 w-4", iconGlyph)} />
        </div>
      </div>
    </div>
  );
}

// ─── Expedição Card ─────────────────────────────────────────────────────────

interface ExpCardProps {
  exp: Expedicao;
  index: number;
  collapsed: boolean;
  onToggle: () => void;
  onEdit: () => void;
  /** Confirmados efetivos (auto pelas vendas ou override manual). */
  confirmadosEf: number;
  /** Origem do número de confirmados. */
  fonteConf: "manual" | "auto";
}

function ExpedicaoCard({ exp, index, collapsed, onToggle, onEdit, confirmadosEf, fonteConf }: ExpCardProps) {
  const cor = CORES[exp.cor] || CORES.indigo;
  const confirmados = Math.max(0, Math.min(confirmadosEf, exp.capacidade));
  const vagas = exp.capacidade - confirmados;
  const pct = exp.capacidade > 0 ? Math.round(confirmados / exp.capacidade * 100) : 0;

  let badgeBg = cor.badgeBg;
  let badgeText = cor.badgeText;
  let badgeLabel = `${vagas} vagas`;
  let ringClass = "border-border/15";
  if (vagas === 0)        { badgeBg = "bg-red-500/15";   badgeText = "text-red-300";   badgeLabel = "Lotada";          ringClass = "border-red-500/20"; }
  else if (vagas <= 2)    { badgeBg = "bg-red-500/15";   badgeText = "text-red-300";   badgeLabel = `Últimas ${vagas}`; ringClass = "border-red-500/20"; }
  else if (vagas <= 5)    { badgeBg = "bg-amber-500/15"; badgeText = "text-amber-300"; badgeLabel = `${vagas} vagas`;  ringClass = "border-amber-500/20"; }

  const pctColor = pct >= 90 ? "text-red-400" : pct >= 70 ? "text-amber-400" : "text-brand-lime";
  const barGrad = pct >= 90 ? "from-red-400 to-rose-500" : pct >= 70 ? "from-amber-400 to-yellow-400" : cor.bar;
  const foto = getExpedicaoFoto({ nome: exp.nome, rota: exp.rota, fotoUrl: exp.foto_url });

  return (
    <article
      className={cn(
        "exp-card group animate-in-up overflow-hidden rounded-xl border bg-card/70 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5",
        ringClass,
      )}
      style={{ animationDelay: `${60 + index * 30}ms` }}
    >
      {/* Banner com a foto do destino */}
      <div className="relative h-28 overflow-hidden">
        <img
          src={foto}
          alt={exp.nome}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/55 to-transparent" />

        {/* Número da expedição */}
        <div className={cn("absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-md", cor.grad, cor.glow)}>
          <span className="text-[11px] font-black text-white tabular-nums">{pad(index + 1)}</span>
        </div>

        {/* Ações */}
        <div className="absolute right-2 top-2 flex items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-black/30 text-white/80 backdrop-blur-sm hover:bg-black/50 hover:text-white transition"
            title="Editar"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggle(); }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-black/30 text-white/80 backdrop-blur-sm hover:bg-black/50 hover:text-white transition"
            title="Minimizar / expandir"
          >
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", collapsed && "-rotate-90")} />
          </button>
        </div>

        {/* Título sobreposto */}
        <button type="button" onClick={onToggle} className="absolute inset-x-0 bottom-0 p-3 text-left">
          <h3 className="text-sm font-extrabold tracking-tight truncate leading-tight text-white drop-shadow">{exp.nome}</h3>
          <p className="text-[10px] truncate leading-tight text-white/75">{exp.rota || "—"}</p>
          <p className="mt-0.5 font-mono text-[9px] text-white/55">{fmtRange(exp.inicio, exp.fim)}</p>
        </button>
      </div>

      <div
        className={cn(
          "overflow-hidden px-3 transition-all duration-300",
          collapsed ? "max-h-0 opacity-0 mt-0 pb-0" : "max-h-40 opacity-100 mt-2.5 pb-3",
        )}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-baseline gap-1">
            <span className="text-base font-extrabold tabular-nums leading-none">{pad(confirmados)}</span>
            <span className="text-[10px] text-muted-foreground/70">/ {exp.capacidade}</span>
            {fonteConf === "auto" && confirmados > 0 && (
              <span className="ml-1 self-center rounded bg-brand-lime/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-lime" title="Contagem automática pelas vendas">
                auto
              </span>
            )}
          </div>
          <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest", badgeBg, badgeText)}>
            {badgeLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-accent/40 overflow-hidden progress-bar">
            <div className={cn("h-full rounded-full bg-gradient-to-r", barGrad)} style={{ width: `${pct}%` }} />
          </div>
          <span className={cn("font-mono text-[10px] font-bold tabular-nums shrink-0", pctColor)}>{pct}%</span>
        </div>
      </div>
    </article>
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────────

interface ModalProps {
  open: boolean;
  editing: Expedicao | null;
  saving: boolean;
  deleting: boolean;
  onClose: () => void;
  onSave: (exp: ExpedicaoInput) => void;
  onDelete: (id: string) => void;
}

const COR_KEYS: CorKey[] = ["emerald", "indigo", "amber", "sky", "violet", "rose"];

function ExpedicaoModal({ open, editing, saving, deleting, onClose, onSave, onDelete }: ModalProps) {
  const [nome, setNome] = useState("");
  const [rota, setRota] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [confirmados, setConfirmados] = useState(0);
  const [capacidade, setCapacidade] = useState(20);
  const [cor, setCor] = useState<CorKey>("indigo");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setNome(editing.nome);
      setRota(editing.rota);
      setInicio(editing.inicio);
      setFim(editing.fim);
      setConfirmados(editing.confirmados);
      setCapacidade(editing.capacidade);
      setCor(editing.cor);
    } else {
      setNome(""); setRota(""); setInicio(""); setFim("");
      setConfirmados(0); setCapacidade(20); setCor("indigo");
    }
  }, [open, editing]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !inicio || !fim) return;
    if (new Date(fim) < new Date(inicio)) { alert("A data de retorno precisa ser depois da saída."); return; }
    onSave({
      id: editing?.id,
      nome: nome.trim(),
      rota: rota.trim(),
      inicio, fim,
      confirmados: Math.max(0, Math.min(confirmados, capacidade)),
      capacidade,
      cor,
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">Calendário 2027</p>
          <DialogTitle className="text-xl font-extrabold tracking-tight">
            {editing ? "Editar expedição" : "Nova expedição"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Formulário para cadastrar ou editar uma expedição.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Destino</label>
            <input
              className="w-full bg-accent/40 border border-border/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
              value={nome} onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Japão & China" required maxLength={40}
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Subtítulo / rota</label>
            <input
              className="w-full bg-accent/40 border border-border/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
              value={rota} onChange={(e) => setRota(e.target.value)}
              placeholder="Ex: Turma 1 · primavera · sakura" maxLength={60}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Saída</label>
              <input
                type="date"
                className="w-full bg-accent/40 border border-border/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                value={inicio} onChange={(e) => setInicio(e.target.value)} required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Retorno</label>
              <input
                type="date"
                className="w-full bg-accent/40 border border-border/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                value={fim} onChange={(e) => setFim(e.target.value)} required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Confirmados</label>
              <input
                type="number" min={0} max={100}
                className="w-full bg-accent/40 border border-border/30 rounded-lg px-3 py-2 text-sm tabular-nums outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                value={confirmados} onChange={(e) => setConfirmados(parseInt(e.target.value, 10) || 0)} required
              />
              <p className="text-[10px] mt-1 font-mono text-muted-foreground/50">0 = automático pelas vendas · &gt;0 sobrescreve</p>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Capacidade</label>
              <input
                type="number" min={1} max={100}
                className="w-full bg-accent/40 border border-border/30 rounded-lg px-3 py-2 text-sm tabular-nums outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                value={capacidade} onChange={(e) => setCapacidade(parseInt(e.target.value, 10) || 1)} required
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1.5 block">Cor de destaque</label>
            <div className="grid grid-cols-6 gap-2">
              {COR_KEYS.map((k) => (
                <button
                  key={k} type="button" onClick={() => setCor(k)}
                  className={cn(
                    "h-9 rounded-lg bg-gradient-to-br ring-2 transition",
                    CORES[k].grad,
                    cor === k ? "ring-white/80" : "ring-transparent",
                  )}
                  title={k}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border/15">
            {editing ? (
              <button
                type="button"
                disabled={deleting}
                onClick={() => { if (confirm("Excluir esta expedição?")) onDelete(editing.id); }}
                className="text-xs font-semibold text-red-400/80 hover:text-red-400 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Excluir
              </button>
            ) : <span />}
            <div className="flex items-center gap-2">
              <button
                type="button" onClick={onClose}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-brand-lime to-brand-lime-dark px-3 py-2 text-xs font-bold text-brand-teal shadow-lg shadow-brand-lime/25 hover:shadow-brand-lime/40 transition disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                {editing ? "Salvar alterações" : "Salvar"}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Página ──────────────────────────────────────────────────────────────────

export default function Expedicoes() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useRealtimeNegocios();
  useRealtimeTabelas();
  const { data: items = [], isLoading, error } = useExpedicoes();
  const { data: negocios = [] } = useNegocios();
  const saveMutation = useSaveExpedicao();
  const deleteMutation = useDeleteExpedicao();

  // Confirmados efetivos por expedição: contagem automática pelas vendas
  // (nome_expedicao casa com o cadastro), com o valor manual vencendo quando > 0.
  const confInfo = useMemo(() => {
    const map = new Map<string, { valor: number; fonte: "manual" | "auto" }>();
    for (const e of items) {
      const auto = contarVendasExpedicao(negocios, e.nome);
      map.set(e.id, confirmadosEfetivo(e.confirmados, auto));
    }
    return map;
  }, [items, negocios]);
  const confEf = (e: Expedicao) => confInfo.get(e.id)?.valor ?? e.confirmados;

  const [collapsed, setCollapsed] = useCollapsed();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expedicao | null>(null);
  const [seeding, setSeeding] = useState(false);

  const stats = useMemo(() => {
    const ativas = items.length;
    const totalVagas = items.reduce((s, e) => s + e.capacidade, 0);
    const confirmados = items.reduce((s, e) => s + Math.min(confEf(e), e.capacidade), 0);
    const disponiveis = Math.max(0, totalVagas - confirmados);
    const pctOcup = totalVagas > 0 ? Math.round(confirmados / totalVagas * 100) : 0;
    const pctDisp = totalVagas > 0 ? Math.round(disponiveis / totalVagas * 100) : 0;

    const proximas = items
      .filter(e => { const d = diasAte(e.inicio); return d != null && d >= 0; })
      .sort((a, b) => (diasAte(a.inicio) || 0) - (diasAte(b.inicio) || 0));
    const prox = proximas[0];
    const proxDias = prox ? diasAte(prox.inicio) : null;

    return { ativas, totalVagas, confirmados, disponiveis, pctOcup, pctDisp, prox, proxDias };
  }, [items, confInfo]);

  const ordenadas = useMemo(
    () => items.slice().sort((a, b) => (a.inicio || "").localeCompare(b.inicio || "")),
    [items],
  );

  const allCollapsed = items.length > 0 && items.every(e => collapsed.has(e.id));

  function handleToggle(id: string) {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function handleToggleAll() {
    setCollapsed(allCollapsed ? new Set() : new Set(items.map(e => e.id)));
  }

  function handleEdit(exp: Expedicao) { setEditing(exp); setModalOpen(true); }
  function handleNew() { setEditing(null); setModalOpen(true); }

  function handleSave(exp: ExpedicaoInput) {
    saveMutation.mutate(exp, {
      onSuccess: () => setModalOpen(false),
      onError: (e) => alert("Erro ao salvar: " + (e as Error).message),
    });
  }

  function handleDelete(id: string) {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        setCollapsed(prev => { const next = new Set(prev); next.delete(id); return next; });
        setModalOpen(false);
      },
      onError: (e) => alert("Erro ao excluir: " + (e as Error).message),
    });
  }

  async function handleSeed() {
    if (!confirm("Carregar 8 expedições padrão (Japão, Turquia, Peru, Islândia, Amazônia, Egito, Tailândia)?")) return;
    setSeeding(true);
    try {
      // Insere sequencialmente — pequeno volume, sem necessidade de bulk.
      for (const s of SEED) await new Promise<void>((res, rej) => saveMutation.mutate(s, { onSuccess: () => res(), onError: rej }));
    } catch (e) {
      alert("Erro ao carregar lista padrão: " + (e as Error).message);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(s => !s)} />

      <main className={cn("transition-all duration-300 px-6 py-5", sidebarCollapsed ? "ml-16" : "ml-56")}>
        {/* Header */}
        <header className="mb-4 animate-in-up flex items-end justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="hidden h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-teal ring-1 ring-brand-lime/30 shadow-lg shadow-brand-lime/15 sm:flex">
              <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="h-full w-full object-cover" />
            </div>
            <div>
              <div className="eyebrow">Operação 2027</div>
              <h1 className="mt-0.5 font-display text-2xl tracking-tight text-foreground md:text-[1.75rem]">
                Expedições <span className="serif-italic text-brand-lime">& Vagas</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleAll}
              disabled={items.length === 0}
              className="flex items-center gap-1.5 rounded-lg border border-border/15 bg-card/60 backdrop-blur-xl px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-border/30 transition disabled:opacity-50"
            >
              <ChevronDown className="h-3 w-3" />
              {allCollapsed ? "Expandir todos" : "Minimizar todos"}
            </button>
            <button
              onClick={handleNew}
              className="flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-brand-lime to-brand-lime-dark px-3 py-1.5 text-xs font-bold text-brand-teal shadow-lg shadow-brand-lime/25 hover:shadow-brand-lime/40 transition"
            >
              <Plus className="h-3 w-3" />
              Nova expedição
            </button>
          </div>
        </header>

        {/* Divisória */}
        <div className="h-px bg-gradient-to-r from-transparent via-border/40 to-transparent mb-4" />

        {/* Erro de carregamento */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
            Erro ao carregar expedições: {(error as Error).message}
          </div>
        )}

        {/* KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-3">
          <KpiCard
            label="Expedições abertas"
            value={pad(stats.ativas)}
            sub={`${stats.ativas} grupo${stats.ativas === 1 ? "" : "s"} no calendário`}
            icon={Layers}
            iconGradient="from-amber-400 to-orange-500"
            iconShadow="shadow-amber-500/25"
            glowColor="hsl(38 92% 50% / 0.2)"
            delay={60}
          />
          <KpiCard
            label="Vagas disponíveis"
            value={stats.disponiveis}
            sub={`de ${stats.totalVagas} totais`}
            pct={stats.pctDisp}
            pctColor="text-emerald-400"
            barGradient="from-emerald-400 to-teal-400"
            icon={CheckCircle2}
            iconGradient="from-emerald-400 to-teal-500"
            iconShadow="shadow-emerald-500/25"
            borderClass="border-emerald-500/20"
            glowColor="hsl(160 84% 44% / 0.25)"
            delay={120}
          />
          <KpiCard
            label="Viajantes confirmados"
            value={stats.confirmados}
            sub="Ocupação geral"
            pct={stats.pctOcup}
            pctColor={stats.pctOcup >= 70 ? "text-amber-400" : "text-brand-lime"}
            barGradient={stats.pctOcup >= 70 ? "from-amber-400 to-yellow-400" : "from-brand-lime to-brand-lime-dark"}
            icon={Users}
            iconGradient="from-brand-lime to-brand-lime-dark"
            iconShadow="shadow-brand-lime/25"
            iconGlyph="text-brand-teal"
            glowColor="hsl(74 83% 67% / 0.2)"
            delay={180}
          />
          <KpiCard
            label="Próxima saída"
            value={stats.prox ? stats.prox.nome : "—"}
            sub={stats.prox ? `${fmtData(stats.prox.inicio)}${stats.proxDias != null ? ` · em ${stats.proxDias}d` : ""}` : ""}
            icon={Calendar}
            iconGradient="from-sky-400 to-blue-500"
            iconShadow="shadow-sky-400/25"
            glowColor="hsl(199 89% 48% / 0.2)"
            delay={240}
          />
        </section>

        {/* Lista */}
        {isLoading ? (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-[110px] rounded-xl" />
            ))}
          </section>
        ) : items.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border/15 p-9 text-center">
            <p className="text-base font-semibold mb-1 text-foreground/80">Nenhuma expedição cadastrada ainda</p>
            <p className="text-sm text-muted-foreground mb-5">Crie do zero ou carregue a lista padrão de 2027.</p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <button
                onClick={handleSeed}
                disabled={seeding}
                className="inline-flex items-center gap-2 rounded-lg border border-border/15 bg-card/60 px-3 py-2 text-xs font-bold text-foreground hover:border-border/30 transition disabled:opacity-50"
              >
                {seeding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Carregar lista padrão · 8 expedições
              </button>
              <button
                onClick={handleNew}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-brand-lime to-brand-lime-dark px-3 py-2 text-xs font-bold text-brand-teal shadow-lg shadow-brand-lime/25 hover:shadow-brand-lime/40 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova expedição
              </button>
            </div>
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {ordenadas.map((exp, i) => (
              <ExpedicaoCard
                key={exp.id}
                exp={exp}
                index={i}
                collapsed={collapsed.has(exp.id)}
                onToggle={() => handleToggle(exp.id)}
                onEdit={() => handleEdit(exp)}
                confirmadosEf={confInfo.get(exp.id)?.valor ?? exp.confirmados}
                fonteConf={confInfo.get(exp.id)?.fonte ?? "manual"}
              />
            ))}
          </section>
        )}

        <footer className="mt-3 pt-3 border-t border-border/10 flex items-center justify-between text-[10px] font-mono text-muted-foreground/50">
          <p>EXP · {stats.ativas} expediç{stats.ativas === 1 ? "ão" : "ões"} · {stats.totalVagas} vagas · {stats.disponiveis} disponíveis</p>
          <p>Persistido em Supabase · tabela <span className="text-foreground/60">expedicoes</span></p>
        </footer>
      </main>

      <ExpedicaoModal
        open={modalOpen}
        editing={editing}
        saving={saveMutation.isPending}
        deleting={deleteMutation.isPending}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
