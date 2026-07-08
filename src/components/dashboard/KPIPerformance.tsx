import { useState, useRef, useEffect } from "react";
import {
  DollarSign, TrendingUp, Target,
  Users, CheckCircle2, CalendarCheck, Presentation, ShoppingCart,
  BarChart3, Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KPIPerformanceProps {
  investimento: number | null;
  onSaveInvestimento: (v: number | null) => void;
  roas: number | null;
  taxaConversao: number | null;
  cpl: number | null;
  custoMql: number | null;
  custoAgendamento: number | null;
  custoReuniao: number | null;
  cpa: number | null;
}

function fmtBRL(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0,
  }).format(v);
}

function fmtNum(v: number | null, decimals = 1) {
  if (v == null || !isFinite(v)) return "—";
  return v.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtPct(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return v.toFixed(2).replace(".", ",") + "%";
}

type Tone = "rose" | "emerald" | "indigo" | "amber" | "orange" | "yellow" | "lime" | "sky" | "violet";

const TONES: Record<Tone, { ring: string; icon: string; text: string }> = {
  rose:    { ring: "ring-rose-500/15",    icon: "from-rose-400 to-red-500",       text: "text-rose-300"    },
  emerald: { ring: "ring-emerald-500/15", icon: "from-emerald-400 to-teal-500",   text: "text-emerald-300" },
  indigo:  { ring: "ring-indigo-500/15",  icon: "from-indigo-400 to-violet-500",  text: "text-indigo-300"  },
  amber:   { ring: "ring-amber-500/15",   icon: "from-amber-400 to-orange-500",   text: "text-amber-300"   },
  orange:  { ring: "ring-orange-500/15",  icon: "from-orange-400 to-amber-500",   text: "text-orange-300"  },
  yellow:  { ring: "ring-yellow-500/15",  icon: "from-yellow-400 to-lime-500",    text: "text-yellow-300"  },
  lime:    { ring: "ring-lime-500/15",    icon: "from-lime-400 to-emerald-500",   text: "text-lime-300"    },
  sky:     { ring: "ring-sky-500/15",     icon: "from-sky-400 to-cyan-500",       text: "text-sky-300"     },
  violet:  { ring: "ring-violet-500/15",  icon: "from-violet-400 to-purple-500",  text: "text-violet-300"  },
};

function KPI({
  label, value, icon: Icon, tone, sub,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  tone: Tone;
  sub?: string;
}) {
  const t = TONES[tone];
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/10 bg-background/30 backdrop-blur-sm p-4",
        "transition-all duration-300 hover:bg-accent/20 hover:border-border/25 ring-1",
        t.ring,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">
          {label}
        </span>
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", t.icon)}>
          <Icon className="h-3.5 w-3.5 text-white" />
        </div>
      </div>
      <p className={cn("mt-3 text-2xl font-extrabold tabular-nums leading-none", t.text)}>
        {value}
      </p>
      {sub && (
        <p className="mt-1.5 text-[10px] text-muted-foreground/50 font-medium">{sub}</p>
      )}
    </div>
  );
}

function EditableInvestimentoKPI({
  value, onSave,
}: {
  value: number | null;
  onSave: (v: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const t = TONES.rose;

  useEffect(() => {
    if (editing) {
      ref.current?.focus();
      ref.current?.select();
    }
  }, [editing]);

  function open() {
    setRaw(value != null ? String(value) : "");
    setEditing(true);
  }

  function commit() {
    const trimmed = raw.trim().replace(/\./g, "").replace(",", ".");
    const parsed = trimmed === "" ? null : Number(trimmed);
    if (parsed !== null && (!isFinite(parsed) || parsed < 0)) {
      setEditing(false);
      return;
    }
    onSave(parsed);
    setEditing(false);
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/10 bg-background/30 backdrop-blur-sm p-4 group",
        "transition-all duration-300 hover:bg-accent/20 hover:border-border/25 ring-1 cursor-pointer",
        t.ring,
      )}
      onClick={() => !editing && open()}
      title="Clique para editar o investimento do mês"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">
          Investimento
        </span>
        <div className="flex items-center gap-1.5">
          <Pencil className="h-3 w-3 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", t.icon)}>
            <DollarSign className="h-3.5 w-3.5 text-white" />
          </div>
        </div>
      </div>

      {editing ? (
        <input
          ref={ref}
          type="number"
          inputMode="decimal"
          step="0.01"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          onClick={(e) => e.stopPropagation()}
          placeholder="0,00"
          className={cn(
            "mt-3 w-full bg-transparent border-b border-rose-500/40 px-0 py-0",
            "text-2xl font-extrabold tabular-nums leading-none focus:outline-none",
            t.text,
          )}
        />
      ) : (
        <p className={cn("mt-3 text-2xl font-extrabold tabular-nums leading-none", t.text)}>
          {fmtBRL(value)}
        </p>
      )}

      <p className="mt-1.5 text-[10px] text-muted-foreground/50 font-medium">
        {value != null ? "custo de mídia (manual)" : "clique para preencher"}
      </p>
    </div>
  );
}

export function KPIPerformance({
  investimento, onSaveInvestimento, roas, taxaConversao,
  cpl, custoMql, custoAgendamento, custoReuniao, cpa,
}: KPIPerformanceProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
            <BarChart3 className="h-3 w-3 text-brand-teal" />
          </div>
          Performance Comercial
        </h3>
        <span className="text-[10px] text-muted-foreground/40 font-semibold uppercase tracking-wider">
          Mês selecionado
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3 lg:grid-cols-4">
        <EditableInvestimentoKPI value={investimento} onSave={onSaveInvestimento} />
        <KPI label="ROAS"                  value={roas != null ? `${fmtNum(roas, 1)}×` : "—"} icon={TrendingUp}    tone="emerald" sub={roas != null && roas >= 3 ? "saudável (≥ 3×)" : roas != null ? "abaixo do alvo (3×)" : undefined} />
        <KPI label="Taxa de Conversão"     value={fmtPct(taxaConversao)}                       icon={Target}        tone="emerald" sub="lead → venda" />
        <KPI label="CPL"                   value={fmtBRL(cpl)}                                 icon={Users}         tone="amber"   sub="custo por lead" />
        <KPI label="Custo por MQL"         value={fmtBRL(custoMql)}                            icon={CheckCircle2}  tone="orange" />
        <KPI label="Custo por Agendamento" value={fmtBRL(custoAgendamento)}                    icon={CalendarCheck} tone="yellow" />
        <KPI label="Custo por Reunião"     value={fmtBRL(custoReuniao)}                        icon={Presentation}  tone="lime" />
        <KPI label="CPA"                   value={fmtBRL(cpa)}                                 icon={ShoppingCart}  tone="violet"  sub="custo por venda" />
      </div>
    </div>
  );
}
