import { useMemo, useState } from "react";
import { Megaphone, Banknote, TrendingUp, Users, Target } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DemoBanner } from "@/components/dashboard/DemoBanner";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { FonteChart } from "@/components/dashboard/FonteChart";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { Skeleton } from "@/components/ui/skeleton";
import { useNegocios, useInvestimentos } from "@/hooks/useNegocios";
import { mesesDisponiveis, negociosNoMes } from "@/lib/dateUtils";
import { resumoKpis, porFonte, totalInvestimento, investimentoPorCanal, roas, brl } from "@/lib/kpis";

export default function Marketing() {
  const { data: negocios, isLoading } = useNegocios();
  const { data: investimentos } = useInvestimentos();
  const [mes, setMes] = useState<string>("todos");

  const meses = useMemo(() => mesesDisponiveis(negocios ?? []), [negocios]);
  const filtrados = useMemo(() => negociosNoMes(negocios ?? [], mes), [negocios, mes]);
  const k = useMemo(() => resumoKpis(filtrados), [filtrados]);
  const investimento = totalInvestimento(investimentos ?? [], mes);
  const porCanal = investimentoPorCanal(investimentos ?? [], mes);
  const maxCanal = Math.max(1, ...porCanal.map((c) => c.valor));
  const cac = k.vendas === 0 ? 0 : investimento / k.vendas;

  return (
    <DashboardLayout>
      <PageHeader icon={Megaphone} eyebrow="Aquisição" title="Marketing" titleAccent="& Tráfego">
        <MonthPicker meses={meses} value={mes} onChange={setMes} />
      </PageHeader>

      <DemoBanner />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard icon={Banknote} label="Investimento" value={brl(investimento)} hint="mídia paga" />
            <KpiCard icon={TrendingUp} tone="lime" label="ROAS" value={`${roas(k.faturamento, investimento).toFixed(2)}x`} hint="retorno / investimento" />
            <KpiCard icon={Target} label="CAC" value={brl(cac)} hint="custo por venda" />
            <KpiCard icon={Users} label="Leads" value={String(k.leads)} hint={brl(k.leads ? investimento / k.leads : 0) + " por lead"} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Investimento por canal */}
            <div className="rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5">
              <p className="eyebrow mb-3">Investimento por canal</p>
              <div className="space-y-2.5">
                {porCanal.map((c) => (
                  <div key={c.canal} className="flex items-center gap-3">
                    <div className="w-24 shrink-0 text-right text-xs font-medium text-muted-foreground">{c.canal}</div>
                    <div className="relative h-8 flex-1 overflow-hidden rounded-md bg-accent/25">
                      <div
                        className="flex h-full items-center rounded-md bg-gradient-to-r from-brand-teal-soft to-brand-lime-dark px-2.5"
                        style={{ width: `${Math.max((c.valor / maxCanal) * 100, 12)}%` }}
                      >
                        <span className="text-xs font-bold text-brand-teal tabular-nums">{brl(c.valor)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <FonteChart dados={porFonte(filtrados)} />
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
