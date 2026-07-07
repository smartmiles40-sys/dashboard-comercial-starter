import { ClipboardList } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SectionPlaceholder } from "@/components/dashboard/SectionPlaceholder";

/**
 * Plano — página do esqueleto (sem lógica de negócio ainda).
 * Crie um hook de dados (ex.: usePlano) e substitua os SectionPlaceholder
 * pelos seus KPIs / gráficos / tabelas.
 */
export default function Planejamento() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={ClipboardList}
        eyebrow="Planejamento"
        title="Plano"
        titleAccent="Comercial"
      />
      <SectionPlaceholder title="Projeções" hint="Metas planejadas por mês e a projeção de fechamento." />
    </DashboardLayout>
  );
}
