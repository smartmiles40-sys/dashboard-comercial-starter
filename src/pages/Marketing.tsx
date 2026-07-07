import { Megaphone } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SectionPlaceholder } from "@/components/dashboard/SectionPlaceholder";

/**
 * Marketing — página do esqueleto (sem lógica de negócio ainda).
 * Crie um hook de dados (ex.: useMarketing) e substitua os SectionPlaceholder
 * pelos seus KPIs / gráficos / tabelas.
 */
export default function Marketing() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={Megaphone}
        eyebrow="Aquisição"
        title="Marketing"
        titleAccent="& Tráfego"
      />
      <SectionPlaceholder title="Investimento & ROAS" hint="Some o investimento (ex.: Meta Ads) e cruze com a receita para o ROAS." />
      <SectionPlaceholder title="Leads por origem" hint="Distribuição de leads por canal/origem — gráfico de pizza ou barras." />
    </DashboardLayout>
  );
}
