import { Trophy } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SectionPlaceholder } from "@/components/dashboard/SectionPlaceholder";

/**
 * Rank — página do esqueleto (sem lógica de negócio ainda).
 * Crie um hook de dados (ex.: useRank) e substitua os SectionPlaceholder
 * pelos seus KPIs / gráficos / tabelas.
 */
export default function Rank() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={Trophy}
        eyebrow="Ranking"
        title="Rank"
        titleAccent="do time"
      />
      <SectionPlaceholder title="Pódio" hint="Top 3 do período com destaque visual." />
      <SectionPlaceholder title="Placar geral" hint="Tabela ordenável com pontuação de cada membro do time." />
    </DashboardLayout>
  );
}
