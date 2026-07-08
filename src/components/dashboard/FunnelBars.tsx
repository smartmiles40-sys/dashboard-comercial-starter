import type { EtapaFunil } from "@/lib/kpis";

/** Funil como barras horizontais (largura = % do topo). Sem libs, só CSS. */
export function FunnelBars({ etapas }: { etapas: EtapaFunil[] }) {
  return (
    <div className="rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5">
      <p className="eyebrow mb-3">Funil de vendas</p>
      <div className="space-y-2.5">
        {etapas.map((e, i) => (
          <div key={e.etapa} className="flex items-center gap-3">
            <div className="w-32 shrink-0 text-right text-xs font-medium text-muted-foreground">{e.etapa}</div>
            <div className="relative h-8 flex-1 overflow-hidden rounded-md bg-accent/25">
              <div
                className="flex h-full items-center rounded-md bg-gradient-to-r from-brand-lime to-brand-lime-dark px-2.5 transition-all"
                style={{ width: `${Math.max(e.pctDoTopo, 6)}%`, opacity: 1 - i * 0.1 }}
              >
                <span className="text-xs font-bold text-brand-teal tabular-nums">{e.valor}</span>
              </div>
            </div>
            <div className="w-12 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
              {e.pctDoTopo.toFixed(0)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
