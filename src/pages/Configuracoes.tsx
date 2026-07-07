import { Settings } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SectionPlaceholder } from "@/components/dashboard/SectionPlaceholder";

/**
 * Configurações — página do esqueleto (sem lógica de negócio ainda).
 * Crie um hook de dados (ex.: useConfigurações) e substitua os SectionPlaceholder
 * pelos seus KPIs / gráficos / tabelas.
 */
export default function Configuracoes() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={Settings}
        eyebrow="Ajustes"
        title="Configurações"
      />
      <SectionPlaceholder title="Time & permissões" hint="Gerencie usuários e papéis (admin/membro) — lê a tabela profiles." />
      <SectionPlaceholder title="Integrações" hint="Chaves e webhooks (n8n, CRM, ads). Nunca exponha segredos no front." />
    </DashboardLayout>
  );
}
