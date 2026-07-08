import { Crown, Medal, Trophy, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CloserRankRow, SDRRankRow } from "@/hooks/useRankData";
import { MemberAvatar } from "@/components/dashboard/MemberAvatar";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const fmtNum = (v: number) => new Intl.NumberFormat("pt-BR").format(v);

type Row = CloserRankRow | SDRRankRow;
type Variant = "closer" | "sdr";

interface Props {
  closers: CloserRankRow[];
  sdrs: SDRRankRow[];
  variant: Variant;
}

function getMain(row: Row, variant: Variant) {
  if (variant === "closer") {
    const c = row as CloserRankRow;
    return { primaryLabel: "Faturamento", primaryValue: fmt(c.faturamento), secondaryLabel: "Vendas", secondaryValue: fmtNum(c.vendas) };
  }
  const s = row as SDRRankRow;
  return { primaryLabel: "Agendamentos", primaryValue: fmtNum(s.agendamentos), secondaryLabel: "Reuniões", secondaryValue: fmtNum(s.reunioes) };
}

const POSITION_STYLES = [
  { gradient: "from-amber-300 via-yellow-400 to-amber-500", glow: "shadow-amber-400/40", height: "h-44 md:h-52", label: "1º LUGAR", icon: Crown, ring: "ring-amber-400/40" },
  { gradient: "from-slate-200 via-zinc-300 to-slate-400", glow: "shadow-slate-300/30", height: "h-32 md:h-40", label: "2º LUGAR", icon: Medal, ring: "ring-slate-300/30" },
  { gradient: "from-orange-400 via-amber-600 to-orange-700", glow: "shadow-orange-500/30", height: "h-28 md:h-36", label: "3º LUGAR", icon: Trophy, ring: "ring-orange-400/30" },
];

export function RankPodio({ closers, sdrs, variant }: Props) {
  const rows: Row[] = variant === "closer" ? closers : sdrs;

  if (rows.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground/60">Sem dados de {variant === "closer" ? "closers" : "SDRs"} no período.</p>;
  }

  const top3 = rows.slice(0, 3);
  const resto = rows.slice(3);
  const order = [1, 0, 2];

  return (
    <div className="space-y-8">
      {/* Pódio */}
      <div className="grid grid-cols-3 items-end gap-2 md:gap-4">
        {order.map((idx) => {
          const row = top3[idx];
          if (!row) return <div key={idx} />;
          const style = POSITION_STYLES[idx];
          const Icon = style.icon;
          const main = getMain(row, variant);
          return (
            <div key={row.nome} className="flex flex-col items-center gap-3">
              <div className={cn("flex flex-col items-center", idx === 0 && "animate-pulse-slow")}>
                <Icon className={cn("h-8 w-8 mb-1", idx === 0 ? "text-amber-400" : idx === 1 ? "text-slate-300" : "text-orange-400")} />
                <MemberAvatar
                  nome={row.nome}
                  size={80}
                  className={cn("ring-4 shadow-2xl", style.ring, style.glow)}
                  fallbackBg={`linear-gradient(135deg, ${idx === 0 ? "#fcd34d, #f59e0b" : idx === 1 ? "#e2e8f0, #94a3b8" : "#fb923c, #c2410c"})`}
                  fallbackColor="rgba(0,0,0,0.85)"
                />
                <p className="mt-2 text-center text-sm md:text-base font-bold text-foreground line-clamp-1">{row.nome}</p>
                <p className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-muted-foreground/70">{style.label}</p>
              </div>
              <div className={cn(
                "flex w-full flex-col items-center justify-center rounded-t-2xl bg-gradient-to-t shadow-xl",
                style.gradient, style.glow, style.height
              )}>
                <p className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-black/60">{main.primaryLabel}</p>
                <p className="text-lg md:text-2xl font-black text-black/90">{main.primaryValue}</p>
                <div className="mt-1 rounded-full bg-black/15 px-2 py-0.5 text-[9px] md:text-[10px] font-bold text-black/80">
                  {main.secondaryLabel}: {main.secondaryValue}
                </div>
                <div className="mt-2 rounded-full bg-black/30 px-2 py-0.5 text-[9px] md:text-[10px] font-bold text-white">
                  Score {row.score.toFixed(0)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Resto */}
      {resto.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 border-b border-border/20 pb-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-muted-foreground/60" />
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/70">Demais Posições</h3>
          </div>
          <div className="space-y-1.5">
            {resto.map((row) => {
              const main = getMain(row, variant);
              return (
                <div key={row.nome} className="flex items-center gap-3 rounded-xl border border-border/10 bg-card/50 backdrop-blur-md px-3 py-2.5 hover:bg-card/70 transition-colors">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/40 text-sm font-bold text-muted-foreground">{row.posicao}</span>
                  <MemberAvatar nome={row.nome} size={36} className="ring-1 ring-border/20"
                    fallbackBg="linear-gradient(135deg,rgba(99,102,241,0.6),rgba(139,92,246,0.6))" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{row.nome}</p>
                    <p className="text-[10px] text-muted-foreground/60">{main.secondaryLabel}: {main.secondaryValue}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">{main.primaryValue}</p>
                    <p className="text-[10px] text-muted-foreground/60">Score {row.score.toFixed(0)}%</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
