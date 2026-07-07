import { LayoutDashboard } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SectionPlaceholder } from "@/components/dashboard/SectionPlaceholder";

/**
 * Dashboard — página do esqueleto (sem lógica de negócio ainda).
 * Crie um hook de dados (ex.: useDashboard) e substitua os SectionPlaceholder
 * pelos seus KPIs / gráficos / tabelas.
 */
export default function Index() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={LayoutDashboard}
        eyebrow="Visão geral"
        title="Dashboard"
        titleAccent="Comercial"
      />
      <SectionPlaceholder title="KPIs do mês" hint="Cards com faturamento, vendas, reuniões, no-show — busque em uma tabela de negócios." />
      <SectionPlaceholder title="Funil de vendas" hint="Lead → MQL → SQL → reunião → venda. Use um gráfico de funil (Recharts)." />
    </DashboardLayout>
  );
}
