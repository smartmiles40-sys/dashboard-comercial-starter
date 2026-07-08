import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { ORIGEM_TOKENS } from "@/lib/leadOrigem";
import type { MarketingStats } from "@/hooks/useMarketingStats";

interface MarketingFunnelProps {
  stats: MarketingStats;
  onStageClick?: (key: "leads" | "mqls" | "sqls" | "vendas") => void;
}

const STAGE_ACCENT: Record<string, string> = {
  leads:  "from-rose-500 to-red-600",
  mqls:   "from-amber-400 to-orange-500",
  sqls:   "from-lime-400 to-emerald-500",
  vendas: "from-teal-400 to-emerald-600",
};

function fmtPct(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return v.toFixed(1).replace(".", ",") + "%";
}

export function MarketingFunnel({ stats, onStageClick }: MarketingFunnelProps) {
  const maxTotal = Math.max(1, ...stats.funnel.map((s) => s.split.total));

  const taxas = [
    stats.taxaLeadMql,
    stats.taxaMqlSql,
    stats.taxaSqlVenda,
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          Funil de Marketing
        </h3>
        {/* Legenda */}
        <div className="flex items-center gap-3 text-[10px] font-semibold text-muted-foreground/60">
          <span className="flex items-center gap-1.5">
            <span className={cn("h-2.5 w-2.5 rounded-sm bg-gradient-to-br", ORIGEM_TOKENS.trafego.gradient)} />
            Tráfego
          </span>
          <span className="flex items-center gap-1.5">
            <span className={cn("h-2.5 w-2.5 rounded-sm bg-gradient-to-br", ORIGEM_TOKENS.organico.gradient)} />
            Orgânico
          </span>
        </div>
      </div>

      <div className="px-5 pb-5 space-y-1">
        {stats.funnel.map((stage, i) => {
          const { total, trafego, organico } = stage.split;
          const widthPct = (total / maxTotal) * 100;
          const trafPct = total > 0 ? (trafego / total) * 100 : 0;
          const orgPct = total > 0 ? (organico / total) * 100 : 0;
          const taxa = i > 0 ? taxas[i - 1] : null;

          return (
            <div key={stage.key}>
              {/* Conector com taxa de conversão entre etapas */}
              {i > 0 && (
                <div className="flex items-center gap-2 py-1 pl-1">
                  <ChevronDown className="h-3 w-3 text-muted-foreground/30" />
                  <span className="text-[10px] font-mono font-semibold text-muted-foreground/45">
                    {fmtPct(taxa)} de conversão
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => onStageClick?.(stage.key)}
                disabled={!onStageClick}
                className={cn(
                  "flex w-full items-center gap-4 rounded-lg px-1 py-1 text-left transition-colors",
                  onStageClick && "hover:bg-accent/15 cursor-pointer",
                )}
                title={onStageClick ? `Ver ${stage.label}` : undefined}
              >
                {/* Rótulo + total */}
                <div className="w-28 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 rounded-md bg-gradient-to-br shadow-sm", STAGE_ACCENT[stage.key])} />
                    <span className="text-sm font-bold text-foreground">{stage.label}</span>
                  </div>
                  <span className="text-2xl font-extrabold tabular-nums leading-none text-foreground">{total}</span>
                </div>

                {/* Barra empilhada tráfego/orgânico */}
                <div className="flex-1 min-w-0">
                  <div
                    className="flex h-9 overflow-hidden rounded-lg bg-accent/20 transition-all duration-700 ease-out"
                    style={{ width: `${Math.max(widthPct, 6)}%` }}
                  >
                    {trafego > 0 && (
                      <div
                        className={cn("flex items-center justify-center bg-gradient-to-r", ORIGEM_TOKENS.trafego.gradient)}
                        style={{ width: `${trafPct}%` }}
                        title={`Tráfego: ${trafego}`}
                      >
                        {trafPct > 14 && <span className="text-[11px] font-bold text-white tabular-nums">{trafego}</span>}
                      </div>
                    )}
                    {organico > 0 && (
                      <div
                        className={cn("flex items-center justify-center bg-gradient-to-r", ORIGEM_TOKENS.organico.gradient)}
                        style={{ width: `${orgPct}%` }}
                        title={`Orgânico: ${organico}`}
                      >
                        {orgPct > 14 && <span className="text-[11px] font-bold text-white tabular-nums">{organico}</span>}
                      </div>
                    )}
                  </div>
                  <div className="mt-1 flex gap-3 text-[10px] font-medium text-muted-foreground/55">
                    <span className={ORIGEM_TOKENS.trafego.text}>Tráfego {trafego}</span>
                    <span className={ORIGEM_TOKENS.organico.text}>Orgânico {organico}</span>
                  </div>
                </div>
              </button>
            </div>
          );
        })}

        {/* Rodapé: conversão geral lead → venda */}
        <div className="mt-3 flex items-center justify-between rounded-xl border border-border/10 bg-background/30 px-4 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/55">
            Conversão geral · Lead → Venda
          </span>
          <span className="text-lg font-extrabold tabular-nums text-emerald-300">
            {fmtPct(stats.taxaLeadVenda)}
          </span>
        </div>
      </div>
    </div>
  );
}
