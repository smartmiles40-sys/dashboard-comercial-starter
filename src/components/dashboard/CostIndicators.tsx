import { TrendingDown } from "lucide-react";

interface CostIndicator {
  label: string;
  value: string;
}

interface CostIndicatorsProps {
  items: CostIndicator[];
}

const ITEM_COLORS = [
  { dot: "from-red-400 to-rose-500", text: "text-red-400" },
  { dot: "from-orange-400 to-amber-500", text: "text-orange-400" },
  { dot: "from-amber-400 to-yellow-500", text: "text-amber-400" },
  { dot: "from-yellow-400 to-lime-500", text: "text-yellow-400" },
];

export function CostIndicators({ items }: CostIndicatorsProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="px-5 pt-4 pb-2">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-red-400 to-rose-500 shadow-sm shadow-red-500/20">
            <TrendingDown className="h-3 w-3 text-white" />
          </div>
          Indicadores de Custo
        </h3>
      </div>
      <div className="px-2 pb-2">
        {items.map((item, i) => {
          const color = ITEM_COLORS[i] || ITEM_COLORS[1];
          return (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-xl px-3 py-3 transition-all duration-300 hover:bg-accent/15"
            >
              <div className="flex items-center gap-2.5">
                <div className={`h-2 w-2 rounded-full bg-gradient-to-br ${color.dot} shadow-sm`} />
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground/50 font-semibold">{item.label}</span>
              </div>
              <span className={`text-sm font-bold tabular-nums font-mono ${color.text}`}>
                {item.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
