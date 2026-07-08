import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  /** destaque visual do card (só cor do ícone/realce). */
  tone?: "lime" | "teal" | "neutral";
  className?: string;
}

/** Card de indicador (um número grande + rótulo + dica). */
export function KpiCard({ icon: Icon, label, value, hint, tone = "neutral", className }: KpiCardProps) {
  return (
    <div
      className={cn(
        "card-glow relative overflow-hidden rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl transition-transform hover:-translate-y-0.5 md:p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1.5 font-display text-2xl tracking-tight text-foreground md:text-[1.7rem]">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            tone === "lime" && "bg-gradient-to-br from-brand-lime to-brand-lime-dark text-brand-teal shadow-md shadow-brand-lime/25",
            tone === "teal" && "bg-brand-teal-soft/40 text-brand-lime",
            tone === "neutral" && "bg-accent/40 text-muted-foreground",
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
    </div>
  );
}
