import { cn } from "@/lib/utils";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

/**
 * Variação percentual vs. período anterior.
 * `lowerIsBetter` inverte as cores (ex.: CPL caindo é bom = verde).
 */

interface DeltaProps {
  atual: number | null | undefined;
  anterior: number | null | undefined;
  lowerIsBetter?: boolean;
  /** Texto pós-percentual, ex.: "vs. mês anterior". */
  sufixo?: string;
  className?: string;
}

export function Delta({ atual, anterior, lowerIsBetter = false, sufixo, className }: DeltaProps) {
  const a = atual ?? 0;
  const b = anterior ?? 0;

  // Sem base de comparação confiável
  if (anterior == null || !isFinite(b) || b === 0) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground/40", className)}>
        <Minus className="h-3 w-3" /> sem base{sufixo ? ` ${sufixo}` : ""}
      </span>
    );
  }

  const variacao = ((a - b) / Math.abs(b)) * 100;
  const subiu = variacao > 0.05;
  const desceu = variacao < -0.05;
  const bom = lowerIsBetter ? desceu : subiu;
  const ruim = lowerIsBetter ? subiu : desceu;

  const cor = bom ? "text-emerald-400" : ruim ? "text-rose-400" : "text-muted-foreground/50";
  const Icon = subiu ? ArrowUpRight : desceu ? ArrowDownRight : Minus;

  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums", cor, className)}>
      <Icon className="h-3 w-3" />
      {Math.abs(variacao).toFixed(0)}%
      {sufixo && <span className="ml-0.5 font-medium text-muted-foreground/40">{sufixo}</span>}
    </span>
  );
}
