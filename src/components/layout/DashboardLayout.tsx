import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { cn } from "@/lib/utils";

/**
 * Casca padrão das páginas internas: sidebar fixa à esquerda + área de conteúdo
 * que se ajusta quando a sidebar recolhe. Envolva o conteúdo de cada página
 * com <DashboardLayout> … </DashboardLayout>.
 */
export function DashboardLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <main
        className={cn(
          "min-h-screen transition-all duration-300",
          collapsed ? "pl-16" : "pl-56",
        )}
      >
        <div className="mx-auto max-w-[1400px] space-y-5 p-5 md:p-6">{children}</div>
      </main>
    </div>
  );
}
