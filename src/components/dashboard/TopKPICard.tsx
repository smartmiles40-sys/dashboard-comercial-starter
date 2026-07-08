import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface TopKPICardProps {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  accent: string;
  sparkColor?: string;
  realizado?: number;
  meta?: number;
  fmtMeta?: (v: number) => string;
}

const ACCENT_MAP: Record<string, { gradient: string; glow: string; text: string; ring: string; bgGlow: string; glyph: string }> = {
  "bg-success":      { gradient: "from-emerald-400 to-teal-500",      glow: "shadow-emerald-500/25", text: "text-emerald-400", ring: "ring-emerald-500/20", bgGlow: "hsl(160 84% 44% / 0.06)", glyph: "text-white" },
  "bg-emerald-500":  { gradient: "from-emerald-400 to-cyan-500",      glow: "shadow-emerald-400/25", text: "text-emerald-400", ring: "ring-emerald-400/20", bgGlow: "hsl(160 84% 44% / 0.06)", glyph: "text-white" },
  "bg-primary":      { gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/25",  text: "text-brand-lime",  ring: "ring-brand-lime/20",  bgGlow: "hsl(74 83% 67% / 0.07)", glyph: "text-brand-teal" },
  "bg-sky-500":      { gradient: "from-sky-400 to-blue-500",          glow: "shadow-sky-400/25",     text: "text-sky-400",     ring: "ring-sky-400/20",     bgGlow: "hsl(199 89% 48% / 0.06)", glyph: "text-white" },
  "bg-violet-500":   { gradient: "from-violet-400 to-purple-500",     glow: "shadow-violet-500/25",  text: "text-violet-400",  ring: "ring-violet-500/20",  bgGlow: "hsl(280 70% 55% / 0.06)", glyph: "text-white" },
  "bg-destructive":  { gradient: "from-red-400 to-rose-500",          glow: "shadow-red-500/25",     text: "text-red-400",     ring: "ring-red-500/20",     bgGlow: "hsl(0 72% 51% / 0.06)",  glyph: "text-white" },
  "bg-blue-500":     { gradient: "from-blue-400 to-indigo-500",       glow: "shadow-blue-400/25",    text: "text-blue-400",    ring: "ring-blue-400/20",    bgGlow: "hsl(217 91% 60% / 0.06)", glyph: "text-white" },
};

export function TopKPICard({
  label, value, sub, icon: Icon, accent, sparkColor,
  realizado, meta, fmtMeta,
}: TopKPICardProps) {
  const colors = ACCENT_MAP[accent] || ACCENT_MAP["bg-primary"];

  const hasMeta = meta != null && meta > 0;
  const pct = hasMeta ? Math.min((realizado ?? 0) / meta * 100, 100) : 0;
  const over = hasMeta && (realizado ?? 0) >= meta;
  const barGradient = over
    ? "from-emerald-400 to-teal-400"
    : pct >= 70
      ? "from-amber-400 to-yellow-400"
      : colors.gradient;

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border border-border/15 bg-card/70 backdrop-blur-xl p-5 transition-all duration-500",
      "hover:border-border/30 hover:shadow-2xl hover:-translate-y-0.5",
      colors.glow
    )}>
      {/* Ambient glow — subtle colored radial behind the icon */}
      <div
        className="absolute -top-8 -right-8 h-32 w-32 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
        style={{ background: colors.bgGlow }}
      />

      {/* Gradient border on hover */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, ${colors.bgGlow}, transparent 60%)`,
        }}
      />

      <div className="relative flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/60 leading-tight">
            {label}
          </p>
          <p className="mt-2.5 text-[1.75rem] font-extrabold tracking-tight text-foreground leading-none">
            {value}
          </p>

          {hasMeta ? (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground/50 font-medium">
                  Meta: {fmtMeta ? fmtMeta(meta) : meta}
                </span>
                <span className={cn(
                  "text-[10px] font-bold font-mono",
                  over ? "text-emerald-400" : pct >= 70 ? "text-amber-400" : "text-muted-foreground/50"
                )}>
                  {pct.toFixed(0)}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-accent/20 overflow-hidden progress-bar">
                <div
                  className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-1000 ease-out", barGradient)}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          ) : sub ? (
            <p className="mt-1.5 text-[11px] text-muted-foreground/50 font-medium">{sub}</p>
          ) : null}
        </div>

        {/* Icon */}
        <div className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg ml-3 transition-transform duration-500 group-hover:scale-105",
          colors.gradient, colors.glow
        )}>
          <Icon className={cn("h-5 w-5 drop-shadow-sm", colors.glyph)} />
        </div>
      </div>
    </div>
  );
}
