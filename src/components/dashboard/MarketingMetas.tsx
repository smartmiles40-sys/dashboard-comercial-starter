import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Target, Pencil, Check, X } from "lucide-react";
import type { MarketingStats } from "@/hooks/useMarketingStats";
import { useMetasMarketing, type MetasMarketing } from "@/hooks/useMetasMarketing";

/**
 * Meta x Realizado do pipeline de Marketing.
 * Alvos editáveis (leads, teto de CPL, alvo de ROAS), persistidos por mês.
 */

interface Props {
  stats: MarketingStats;
  periodo: string;
}

function fmtBRL(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 }).format(v);
}

export function MarketingMetas({ stats, periodo }: Props) {
  const { metas, save } = useMetasMarketing(periodo);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<MetasMarketing>(metas);

  useEffect(() => { if (!editing) setDraft(metas); }, [metas, editing]);

  const temMeta = metas.leads > 0 || metas.cpl > 0 || metas.roas > 0;

  // realizado, meta, progresso, lowerIsBetter
  const linhas = [
    {
      label: "Leads", real: stats.leads.total, meta: metas.leads,
      fmt: (v: number) => String(Math.round(v)), lowerIsBetter: false,
    },
    {
      label: "CPL (teto)", real: stats.cpl ?? 0, meta: metas.cpl,
      fmt: (v: number) => fmtBRL(v), lowerIsBetter: true,
    },
    {
      label: "ROAS (alvo)", real: stats.roas ?? 0, meta: metas.roas,
      fmt: (v: number) => `${v.toFixed(1).replace(".", ",")}×`, lowerIsBetter: false,
    },
  ];

  function commit() { save(draft); setEditing(false); }
  function cancel() { setDraft(metas); setEditing(false); }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-teal-500 shadow-sm shadow-emerald-500/20">
            <Target className="h-3 w-3 text-white" />
          </div>
          Meta x Realizado · Marketing
        </h3>
        {editing ? (
          <div className="flex items-center gap-1">
            <button onClick={commit} className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition" title="Salvar">
              <Check className="h-3.5 w-3.5" />
            </button>
            <button onClick={cancel} className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/30 text-muted-foreground hover:text-foreground transition" title="Cancelar">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold text-muted-foreground/60 hover:text-foreground transition" title="Editar metas">
            <Pencil className="h-3 w-3" /> Editar
          </button>
        )}
      </div>

      <div className="px-5 pb-5 space-y-4">
        {editing ? (
          <div className="grid grid-cols-3 gap-3">
            <Field label="Meta de Leads" value={draft.leads} onChange={(v) => setDraft((d) => ({ ...d, leads: v }))} />
            <Field label="Teto de CPL (R$)" value={draft.cpl} onChange={(v) => setDraft((d) => ({ ...d, cpl: v }))} step="0.01" />
            <Field label="Alvo de ROAS (×)" value={draft.roas} onChange={(v) => setDraft((d) => ({ ...d, roas: v }))} step="0.1" />
          </div>
        ) : !temMeta ? (
          <p className="text-xs text-muted-foreground/60">
            Nenhuma meta de marketing definida. Clique em <span className="font-semibold text-foreground/80">Editar</span> para definir leads, teto de CPL e alvo de ROAS.
          </p>
        ) : (
          linhas.filter((l) => l.meta > 0).map((l) => {
            // Para CPL (lowerIsBetter), "bom" = real <= meta → progresso = meta/real.
            const p = l.lowerIsBetter
              ? (l.real > 0 ? Math.min((l.meta / l.real) * 100, 100) : 100)
              : Math.min((l.real / l.meta) * 100, 100);
            const atingiu = l.lowerIsBetter ? (l.real > 0 && l.real <= l.meta) : l.real >= l.meta;
            const barGrad = atingiu ? "from-emerald-400 to-green-500" : p >= 70 ? "from-amber-400 to-yellow-500" : "from-rose-400 to-red-500";
            return (
              <div key={l.label} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground/60">{l.label}</span>
                  <span className={cn("font-bold tabular-nums", atingiu ? "text-emerald-400" : p >= 70 ? "text-amber-400" : "text-foreground")}>
                    {l.fmt(l.real)} <span className="font-normal text-muted-foreground/40">/ {l.fmt(l.meta)}</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-accent/20">
                  <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out", barGrad)} style={{ width: `${p}%` }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, step = "1" }: { label: string; value: number; onChange: (v: number) => void; step?: string }) {
  return (
    <div>
      <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">{label}</label>
      <input
        type="number" min={0} step={step} value={value || ""}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        placeholder="0"
        className="w-full rounded-lg border border-border/30 bg-accent/40 px-2.5 py-1.5 text-sm tabular-nums outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
      />
    </div>
  );
}
