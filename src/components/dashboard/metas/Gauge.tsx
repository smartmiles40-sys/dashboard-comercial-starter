import { cn } from "@/lib/utils";

interface GaugeProps {
  pct: number;
  size?: number;        // diâmetro
  stroke?: number;      // largura do traço
  showValue?: boolean;
  invert?: boolean;     // pra métricas tipo no-show (quanto menor melhor)
  label?: string;       // pequeno texto sob o número
  className?: string;
}

/**
 * Gauge circular (anel de progresso) usado nos cards de Metas.
 * Cor muda automaticamente conforme atingimento:
 *  - >=100% emerald
 *  - >=70%  amber
 *  - >0%    rose
 *  - 0      muted
 */
export function Gauge({ pct, size = 96, stroke = 8, showValue = true, label, className }: GaugeProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const capped = Math.min(Math.max(pct, 0), 130);
  const offset = c * (1 - Math.min(capped, 100) / 100);

  const color = pct >= 100 ? "#10b981" : pct >= 70 ? "#f59e0b" : pct > 0 ? "#f43f5e" : "#71717a";
  const glow = pct >= 100 ? "drop-shadow(0 0 6px #10b98166)" : pct >= 70 ? "drop-shadow(0 0 4px #f59e0b66)" : "none";

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" width={size} height={size} style={{ filter: glow }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      {showValue && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-black tabular-nums leading-none" style={{ color }}>
            {capped.toFixed(0)}%
          </span>
          {label && <span className="mt-0.5 text-[8px] uppercase tracking-widest text-muted-foreground/60">{label}</span>}
        </div>
      )}
    </div>
  );
}
