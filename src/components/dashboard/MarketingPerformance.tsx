import { useState, useRef, useEffect } from "react";
import {
  DollarSign, TrendingUp, Target, Users, CheckCircle2,
  ShoppingCart, BarChart3, Pencil, Receipt, ListFilter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Delta } from "@/components/dashboard/Delta";
import type { MarketingStats } from "@/hooks/useMarketingStats";

/**
 * Performance de mídia do pipeline de Marketing.
 * Espelha o visual do antigo "Performance Comercial" (que saiu do Dashboard),
 * agora com os custos por etapa do funil de marketing.
 */

interface Props {
  stats: MarketingStats;
  statsPrev?: MarketingStats | null;
  onSaveInvestimento: (v: number | null) => void;
  /** true quando o investimento exibido veio automaticamente do Meta Ads (sem override manual). */
  investimentoAuto?: boolean;
}

function fmtBRL(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 }).format(v);
}
function fmtNum(v: number | null, d = 1) {
  if (v == null || !isFinite(v)) return "—";
  return v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function fmtPct(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return v.toFixed(2).replace(".", ",") + "%";
}

type Tone = "rose" | "emerald" | "indigo" | "amber" | "orange" | "lime" | "sky" | "violet";
const TONES: Record<Tone, { ring: string; icon: string; text: string }> = {
  rose:    { ring: "ring-rose-500/15",    icon: "from-rose-400 to-red-500",      text: "text-rose-300"    },
  emerald: { ring: "ring-emerald-500/15", icon: "from-emerald-400 to-teal-500",  text: "text-emerald-300" },
  indigo:  { ring: "ring-indigo-500/15",  icon: "from-indigo-400 to-violet-500", text: "text-indigo-300"  },
  amber:   { ring: "ring-amber-500/15",   icon: "from-amber-400 to-orange-500",  text: "text-amber-300"   },
  orange:  { ring: "ring-orange-500/15",  icon: "from-orange-400 to-amber-500",  text: "text-orange-300"  },
  lime:    { ring: "ring-lime-500/15",    icon: "from-lime-400 to-emerald-500",  text: "text-lime-300"    },
  sky:     { ring: "ring-sky-500/15",     icon: "from-sky-400 to-cyan-500",      text: "text-sky-300"     },
  violet:  { ring: "ring-violet-500/15",  icon: "from-violet-400 to-purple-500", text: "text-violet-300"  },
};

function KPI({ label, value, icon: Icon, tone, sub, delta }: { label: string; value: string; icon: React.ElementType; tone: Tone; sub?: string; delta?: React.ReactNode }) {
  const t = TONES[tone];
  return (
    <div className={cn("rounded-2xl border border-border/10 bg-background/30 backdrop-blur-sm p-4 transition-all duration-300 hover:bg-accent/20 hover:border-border/25 ring-1", t.ring)}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">{label}</span>
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", t.icon)}>
          <Icon className="h-3.5 w-3.5 text-white" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <p className={cn("text-2xl font-extrabold tabular-nums leading-none", t.text)}>{value}</p>
        {delta}
      </div>
      {sub && <p className="mt-1.5 text-[10px] text-muted-foreground/50 font-medium">{sub}</p>}
    </div>
  );
}

function EditableInvestimento({ value, onSave, auto }: { value: number | null; onSave: (v: number | null) => void; auto?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const t = TONES.rose;

  useEffect(() => { if (editing) { ref.current?.focus(); ref.current?.select(); } }, [editing]);

  function open() { setRaw(value != null ? String(value) : ""); setEditing(true); }
  function commit() {
    const trimmed = raw.trim().replace(/\./g, "").replace(",", ".");
    const parsed = trimmed === "" ? null : Number(trimmed);
    if (parsed !== null && (!isFinite(parsed) || parsed < 0)) { setEditing(false); return; }
    onSave(parsed);
    setEditing(false);
  }

  return (
    <div
      className={cn("rounded-2xl border border-border/10 bg-background/30 backdrop-blur-sm p-4 group transition-all duration-300 hover:bg-accent/20 hover:border-border/25 ring-1 cursor-pointer", t.ring)}
      onClick={() => !editing && open()}
      title="Clique para editar o investimento do mês"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">Investimento</span>
        <div className="flex items-center gap-1.5">
          {auto && !editing && (
            <span className="rounded-full bg-emerald-500/15 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-emerald-300">Auto</span>
          )}
          <Pencil className="h-3 w-3 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", t.icon)}>
            <DollarSign className="h-3.5 w-3.5 text-white" />
          </div>
        </div>
      </div>
      {editing ? (
        <input
          ref={ref} type="number" inputMode="decimal" step="0.01" value={raw}
          onChange={(e) => setRaw(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false); }}
          onClick={(e) => e.stopPropagation()} placeholder="0,00"
          className={cn("mt-3 w-full bg-transparent border-b border-rose-500/40 px-0 py-0 text-2xl font-extrabold tabular-nums leading-none focus:outline-none", t.text)}
        />
      ) : (
        <p className={cn("mt-3 text-2xl font-extrabold tabular-nums leading-none", t.text)}>{fmtBRL(value)}</p>
      )}
      <p className="mt-1.5 text-[10px] text-muted-foreground/50 font-medium">
        {auto ? "automático · Meta Ads" : value != null ? "custo de mídia (manual)" : "clique para preencher"}
      </p>
    </div>
  );
}

export function MarketingPerformance({ stats, statsPrev, onSaveInvestimento, investimentoAuto }: Props) {
  const p = statsPrev ?? null;
  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
            <BarChart3 className="h-3 w-3 text-brand-teal" />
          </div>
          Performance de Mídia
        </h3>
        <span className="text-[10px] text-muted-foreground/40 font-semibold uppercase tracking-wider">Mês selecionado</span>
      </div>

      <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3 lg:grid-cols-4">
        <EditableInvestimento value={stats.investimento} onSave={onSaveInvestimento} auto={investimentoAuto} />
        <KPI label="ROAS"              value={stats.roas != null ? `${fmtNum(stats.roas, 1)}×` : "—"} icon={TrendingUp}  tone="emerald" sub={stats.roas != null && stats.roas >= 3 ? "saudável (≥ 3×)" : stats.roas != null ? "abaixo do alvo (3×)" : undefined} delta={<Delta atual={stats.roas} anterior={p?.roas} />} />
        <KPI label="Conversão Lead→Venda" value={fmtPct(stats.taxaLeadVenda)}                          icon={Target}      tone="emerald" sub="do lead à venda" delta={<Delta atual={stats.taxaLeadVenda} anterior={p?.taxaLeadVenda} />} />
        <KPI label="CPL"               value={fmtBRL(stats.cpl)}                                       icon={Users}       tone="amber"   sub="custo por lead" delta={<Delta atual={stats.cpl} anterior={p?.cpl} lowerIsBetter />} />
        <KPI label="Custo por MQL"     value={fmtBRL(stats.custoMql)}                                  icon={CheckCircle2} tone="orange" delta={<Delta atual={stats.custoMql} anterior={p?.custoMql} lowerIsBetter />} />
        <KPI label="Custo por SQL"     value={fmtBRL(stats.custoSql)}                                  icon={ListFilter}  tone="lime"   delta={<Delta atual={stats.custoSql} anterior={p?.custoSql} lowerIsBetter />} />
        <KPI label="CPA"               value={fmtBRL(stats.cpa)}                                       icon={ShoppingCart} tone="violet" sub="custo por venda" delta={<Delta atual={stats.cpa} anterior={p?.cpa} lowerIsBetter />} />
        <KPI label="Ticket Médio"      value={fmtBRL(stats.ticketMedio)}                               icon={Receipt}     tone="sky"     sub="por venda" delta={<Delta atual={stats.ticketMedio} anterior={p?.ticketMedio} />} />
      </div>
    </div>
  );
}
