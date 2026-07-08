import { cn } from "@/lib/utils";

interface FunnelStage {
  label: string;
  value: number;
  percentage: string;
  meta: string;
  color: string;
  darkColor?: string;
}

interface CommercialFunnelProps {
  stages: FunnelStage[];
  total: number;
}

const STAGE_GRADIENTS: Record<string, string> = {
  "#FF4D6A": "from-rose-500 to-red-600",
  "#FFC107": "from-amber-400 to-orange-500",
  "#CDDC39": "from-lime-400 to-emerald-500",
  "#26A69A": "from-teal-400 to-emerald-600",
};

const STAGE_GLOWS: Record<string, string> = {
  "#FF4D6A": "hsl(350 80% 55% / 0.3)",
  "#FFC107": "hsl(38 92% 50% / 0.25)",
  "#CDDC39": "hsl(80 60% 50% / 0.2)",
  "#26A69A": "hsl(170 60% 45% / 0.25)",
};

export function CommercialFunnel({ stages }: CommercialFunnelProps) {
  const svgWidth = 700;
  const cx = svgWidth / 2;
  const maxHW = 320;
  const minHW = 40;
  const stageH = 70;
  const gap = 6;
  const padY = 15;
  const svgHeight = padY * 2 + stages.length * stageH + (stages.length - 1) * gap;

  const getStage = (i: number) => {
    const t0 = i / stages.length;
    const t1 = (i + 1) / stages.length;
    const topHW = maxHW - (maxHW - minHW) * t0;
    const botHW = maxHW - (maxHW - minHW) * t1;
    const y = padY + i * (stageH + gap);
    return {
      path: `M${cx - topHW},${y} L${cx + topHW},${y} L${cx + botHW},${y + stageH} L${cx - botHW},${y + stageH} Z`,
      cy: y + stageH / 2,
    };
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="px-5 pt-5 pb-2">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          Funil Comercial
        </h3>
      </div>
      <div className="px-5 pb-5">
        <div className="flex items-center gap-6">
          <div className="flex-1 min-w-0">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full" preserveAspectRatio="xMidYMid meet">
              <defs>
                {stages.map((stage, i) => (
                  <linearGradient key={`grad-${i}`} id={`funnel-grad-${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={stage.color} stopOpacity="0.95" />
                    <stop offset="100%" stopColor={stage.darkColor || stage.color} stopOpacity="1" />
                  </linearGradient>
                ))}
                {stages.map((stage, i) => (
                  <filter key={`glow-${i}`} id={`funnel-glow-${i}`}>
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feFlood floodColor={STAGE_GLOWS[stage.color] || "hsl(0 0% 50% / 0.2)"} result="color" />
                    <feComposite in="color" in2="blur" operator="in" result="shadow" />
                    <feMerge>
                      <feMergeNode in="shadow" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                ))}
              </defs>
              {stages.map((stage, i) => {
                const { path, cy } = getStage(i);
                return (
                  <g key={stage.label} className="transition-all duration-300" style={{ cursor: "default" }}>
                    <path d={path} fill={`url(#funnel-grad-${i})`} filter={`url(#funnel-glow-${i})`} />
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="white"
                      fontWeight="800"
                      fontSize="22"
                      fontFamily="'Outfit', system-ui, sans-serif"
                      style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.4))" }}
                    >
                      {stage.value}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-col justify-between shrink-0 gap-4" style={{ minHeight: "240px" }}>
            {stages.map((stage) => {
              const gradient = STAGE_GRADIENTS[stage.color] || "from-gray-400 to-gray-500";
              return (
                <div key={stage.label} className="flex items-center gap-3 group">
                  <div className={cn("h-3 w-3 rounded-md bg-gradient-to-br shadow-sm transition-transform duration-300 group-hover:scale-125", gradient)} />
                  <div>
                    <p className="text-sm font-bold text-foreground">{stage.label}</p>
                    <p className="text-xs text-muted-foreground/50 font-medium">
                      {stage.percentage} <span className="opacity-50">(meta: {stage.meta})</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
