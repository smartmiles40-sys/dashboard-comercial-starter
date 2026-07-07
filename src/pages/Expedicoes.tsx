import { Layers } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SectionPlaceholder } from "@/components/dashboard/SectionPlaceholder";

/**
 * Expedições — página do esqueleto (sem lógica de negócio ainda).
 * Crie um hook de dados (ex.: useExpedições) e substitua os SectionPlaceholder
 * pelos seus KPIs / gráficos / tabelas.
 */
export default function Expedicoes() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={Layers}
        eyebrow="Produtos"
        title="Expedições"
        titleAccent="/ Produtos"
      />
      <SectionPlaceholder title="Vagas & ocupação" hint="Lista de produtos/expedições com vagas, preço e ocupação." />
    </DashboardLayout>
  );
}
