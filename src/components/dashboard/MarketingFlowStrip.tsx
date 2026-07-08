import { DollarSign, Users, ShoppingCart, Target, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Delta } from "@/components/dashboard/Delta";
import type { MarketingStats } from "@/hooks/useMarketingStats";

/**
 * Faixa-fluxo logo abaixo do cabeçalho de Marketing:
 *   Investimento total → CPL → Leads → Vendas
 * Conta a história do dinheiro em uma linha: quanto entrou de mídia, quanto
 * custou cada lead, quantos leads vieram e quantas vendas saíram.
 * Todos os valores são automáticos (CPL/Leads/Vendas do funil; investimento do Meta Ads).
 */

function fmtBRL(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL",
    maximumFractionDigits: v < 100 ? 2 : 0,
  }).format(v);
}

interface StepProps {
  label: string;
  value: string;
  icon: React.ElementType;
  gradient: string;
  text: string;
  sub?: React.ReactNode;
  auto?: boolean;
  delay: number;
}

function Step({ label, value, icon: Icon, gradient, text, sub, auto, delay }: StepProps) {
  return (
    <div
      className="group relative flex-1 animate-fade-in-up rounded-2xl border border-border/10 bg-background/30 p-4 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-border/25 hover:bg-accent/15"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">{label}</span>
        <div className="flex items-center gap-1.5">
          {auto && (
            <span className="rounded-full bg-emerald-500/15 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-emerald-300">Auto</span>
          )}
          <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm transition-transform group-hover:scale-110", gradient)}>
            <Icon className="h-3.5 w-3.5 text-white" />
          </div>
        </div>
      </div>
      <p className={cn("mt-3 text-2xl font-extrabold tabular-nums leading-none", text)}>{value}</p>
      {sub && <div className="mt-1.5 text-[10px] font-medium text-muted-foreground/55">{sub}</div>}
    </div>
  );
}

function Connector() {
  return (
    <div className="hidden shrink-0 items-center self-center px-0.5 sm:flex" aria-hidden>
      <ArrowRight className="h-4 w-4 text-muted-foreground/30" />
    </div>
  );
}

export function MarketingFlowStrip({
  stats, statsPrev, investimentoAuto,
}: {
  stats: MarketingStats;
  statsPrev?: MarketingStats | null;
  investimentoAuto?: boolean;
}) {
  const p = statsPrev ?? null;
  return (
    <div className="animate-fade-in-up flex flex-col gap-2 rounded-2xl border border-border/10 bg-card/55 p-3 backdrop-blur-xl sm:flex-row sm:items-stretch sm:gap-0">
      <Step
        label="Investimento total"
        value={fmtBRL(stats.investimento)}
        icon={DollarSign}
        gradient="from-rose-400 to-red-500"
        text="text-rose-300"
        sub="mídia no mês"
        auto={investimentoAuto}
        delay={40}
      />
      <Connector />
      <Step
        label="CPL"
        value={fmtBRL(stats.cpl)}
        icon={Target}
        gradient="from-amber-400 to-orange-500"
        text="text-amber-300"
        sub={<Delta atual={stats.cpl} anterior={p?.cpl} lowerIsBetter sufixo="vs. mês ant." />}
        delay={90}
      />
      <Connector />
      <Step
        label="Leads"
        value={String(stats.leads.total)}
        icon={Users}
        gradient="from-sky-400 to-cyan-500"
        text="text-sky-300"
        sub={<Delta atual={stats.leads.total} anterior={p?.leads.total} sufixo="vs. mês ant." />}
        delay={140}
      />
      <Connector />
      <Step
        label="Vendas"
        value={String(stats.vendas.total)}
        icon={ShoppingCart}
        gradient="from-emerald-400 to-teal-500"
        text="text-emerald-300"
        sub={<Delta atual={stats.vendas.total} anterior={p?.vendas.total} sufixo="vs. mês ant." />}
        delay={190}
      />
    </div>
  );
}
