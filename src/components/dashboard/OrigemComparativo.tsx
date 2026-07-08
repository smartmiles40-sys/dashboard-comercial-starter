import { cn } from "@/lib/utils";
import { Zap, Sprout } from "lucide-react";
import { ORIGEM_TOKENS } from "@/lib/leadOrigem";
import type { MarketingStats, OrigemPerf } from "@/hooks/useMarketingStats";

/**
 * Comparativo de performance: Tráfego (pago) vs Orgânico.
 * Deixa explícito o custo real do pago e qual origem converte melhor.
 */

interface Props {
  stats: MarketingStats;
}

function fmtBRL(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 }).format(v);
}
function fmtPct(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return v.toFixed(1).replace(".", ",") + "%";
}

function Coluna({ titulo, icon: Icon, perf, gradient, accentText, isCpl }: {
  titulo: string; icon: React.ElementType; perf: OrigemPerf; gradient: string; accentText: string; isCpl: boolean;
}) {
  return (
    <div className="rounded-xl border border-border/10 bg-background/25 p-4">
      <div className="flex items-center gap-2">
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", gradient)}>
          <Icon className="h-3.5 w-3.5 text-white" />
        </div>
        <span className={cn("text-sm font-extrabold", accentText)}>{titulo}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Leads</p>
          <p className="text-xl font-extrabold tabular-nums text-foreground">{perf.leads}</p>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Vendas</p>
          <p className="text-xl font-extrabold tabular-nums text-foreground">{perf.vendas}</p>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Conversão</p>
          <p className="text-base font-bold tabular-nums text-foreground">{fmtPct(perf.conversao)}</p>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">CPL</p>
          <p className="text-base font-bold tabular-nums text-foreground">
            {isCpl ? fmtBRL(perf.cpl) : <span className="text-muted-foreground/50">—</span>}
          </p>
        </div>
      </div>
      <div className="mt-3 border-t border-border/10 pt-2">
        <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Faturamento</p>
        <p className="text-sm font-extrabold tabular-nums text-emerald-300">{fmtBRL(perf.faturamento)}</p>
      </div>
    </div>
  );
}

export function OrigemComparativo({ stats }: Props) {
  const { trafego, organico } = stats.porOrigem;
  const totalLeads = trafego.leads + organico.leads;
  const trafShare = totalLeads > 0 ? (trafego.leads / totalLeads) * 100 : 0;

  // Quem converte melhor
  const melhor =
    (trafego.conversao ?? 0) === (organico.conversao ?? 0) ? null
    : (trafego.conversao ?? 0) > (organico.conversao ?? 0) ? "trafego" : "organico";

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          Tráfego × Orgânico
        </h3>
        <span className="text-[10px] font-semibold text-muted-foreground/45 tabular-nums">
          {fmtPct(trafShare)} dos leads são pagos
        </span>
      </div>

      <div className="px-5 pb-5">
        {/* Barra de participação */}
        <div className="mb-4 flex h-2 overflow-hidden rounded-full bg-accent/25">
          <div className={cn("bg-gradient-to-r", ORIGEM_TOKENS.trafego.gradient)} style={{ width: `${trafShare}%` }} />
          <div className={cn("bg-gradient-to-r", ORIGEM_TOKENS.organico.gradient)} style={{ width: `${100 - trafShare}%` }} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Coluna titulo="Tráfego" icon={Zap} perf={trafego} gradient={ORIGEM_TOKENS.trafego.gradient} accentText={ORIGEM_TOKENS.trafego.text} isCpl />
          <Coluna titulo="Orgânico" icon={Sprout} perf={organico} gradient={ORIGEM_TOKENS.organico.gradient} accentText={ORIGEM_TOKENS.organico.text} isCpl={false} />
        </div>

        {melhor && (
          <p className="mt-3 text-center text-[10px] font-medium text-muted-foreground/55">
            {melhor === "trafego" ? (
              <>O <span className={ORIGEM_TOKENS.trafego.text}>tráfego pago</span> está convertendo melhor neste mês.</>
            ) : (
              <>O <span className={ORIGEM_TOKENS.organico.text}>orgânico</span> está convertendo melhor — vale reforçar conteúdo.</>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
