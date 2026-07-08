import { useMemo, useState } from "react";
import {
  LayoutDashboard,
  DollarSign,
  ShoppingCart,
  Users,
  CalendarCheck,
  UserX,
  Percent,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DemoBanner } from "@/components/dashboard/DemoBanner";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { FunnelBars } from "@/components/dashboard/FunnelBars";
import { FonteChart } from "@/components/dashboard/FonteChart";
import { DealsTable } from "@/components/dashboard/DealsTable";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { Skeleton } from "@/components/ui/skeleton";
import { useNegocios } from "@/hooks/useNegocios";
import { mesesDisponiveis, negociosNoMes } from "@/lib/dateUtils";
import { resumoKpis, funil, porFonte, brl, fmtPct } from "@/lib/kpis";

export default function Index() {
  const { data: negocios, isLoading } = useNegocios();
  const [mes, setMes] = useState<string>("todos");

  const meses = useMemo(() => mesesDisponiveis(negocios ?? []), [negocios]);
  const filtrados = useMemo(() => negociosNoMes(negocios ?? [], mes), [negocios, mes]);
  const k = useMemo(() => resumoKpis(filtrados), [filtrados]);

  return (
    <DashboardLayout>
      <PageHeader icon={LayoutDashboard} eyebrow="Visão geral" title="Dashboard" titleAccent="Comercial">
        <MonthPicker meses={meses} value={mes} onChange={setMes} />
      </PageHeader>

      <DemoBanner />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard icon={DollarSign} tone="lime" label="Faturamento" value={brl(k.faturamento)} hint={`${k.vendas} vendas`} />
            <KpiCard icon={ShoppingCart} label="Ticket médio" value={brl(k.ticketMedio)} />
            <KpiCard icon={Users} label="Leads" value={String(k.leads)} hint={`${k.mql} MQL · ${k.sql} SQL`} />
            <KpiCard icon={Percent} tone="teal" label="Conversão" value={fmtPct(k.vendas, k.leads)} hint="vendas / leads" />
            <KpiCard icon={CalendarCheck} label="Reuniões realizadas" value={String(k.reunioesRealizadas)} hint={`${k.reunioesAgendadas} agendadas`} />
            <KpiCard icon={UserX} label="No-show" value={String(k.noShow)} hint={fmtPct(k.noShow, k.reunioesAgendadas) + " das agendadas"} />
            <KpiCard icon={CalendarCheck} label="Comparecimento" value={fmtPct(k.reunioesRealizadas, k.reunioesAgendadas)} hint="realizadas / agendadas" />
            <KpiCard icon={ShoppingCart} label="Vendas" value={String(k.vendas)} />
          </div>

          {/* Funil + origem */}
          <div className="grid gap-4 lg:grid-cols-2">
            <FunnelBars etapas={funil(filtrados)} />
            <FonteChart dados={porFonte(filtrados)} />
          </div>

          {/* Tabela */}
          <DealsTable negocios={filtrados} />
        </>
      )}
    </DashboardLayout>
  );
}
