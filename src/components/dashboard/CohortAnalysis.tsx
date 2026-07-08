import { GitMerge } from "lucide-react";
import { cn } from "@/lib/utils";

interface CohortItem {
  label: string;
  sublabel?: string;
  value: string;
  color?: string;
}

interface CohortAnalysisProps {
  items: CohortItem[];
}

export function CohortAnalysis({ items }: CohortAnalysisProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="px-5 pt-4 pb-2">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
            <GitMerge className="h-3 w-3 text-brand-teal" />
          </div>
          Análise de Cohort
        </h3>
      </div>
      <div className="px-2 pb-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between rounded-xl px-3 py-3 transition-all duration-300 hover:bg-accent/15"
          >
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground/50 font-semibold">{item.label}</p>
              {item.sublabel && (
                <p className="mt-0.5 text-[10px] text-muted-foreground/30">{item.sublabel}</p>
              )}
            </div>
            <span className={cn("text-lg font-extrabold tracking-tight tabular-nums font-mono", item.color || "text-brand-lime")}>
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
