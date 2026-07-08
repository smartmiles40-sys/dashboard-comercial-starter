import { useEffect, useState } from "react";
import { currentMesAno, useCurrentMonth } from "./useCurrentMonth";

export interface DashboardFilters {
  lead_fonte?: string;
  mes_ano?: string; // "YYYY-MM", ex: "2026-04"
}

export function useDashboardFilters() {
  const mesAtualReal = useCurrentMonth();

  const [filters, setFilters] = useState<DashboardFilters>(() => ({
    mes_ano: currentMesAno(),
  }));

  // Auto-segue o calendário enquanto o usuário não selecionou outro mês.
  // Vira false assim que o usuário muda manualmente; volta a true se ele
  // reescolher o mês corrente.
  const [autoMonth, setAutoMonth] = useState(true);

  useEffect(() => {
    if (!autoMonth) return;
    setFilters((prev) =>
      prev.mes_ano === mesAtualReal ? prev : { ...prev, mes_ano: mesAtualReal },
    );
  }, [autoMonth, mesAtualReal]);

  const updateFilter = <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => {
    if (key === "mes_ano") {
      setAutoMonth(value === currentMesAno());
    }
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setAutoMonth(true);
    setFilters({ mes_ano: currentMesAno() });
  };

  const activeCount = [
    filters.lead_fonte,
    filters.mes_ano !== mesAtualReal ? filters.mes_ano : undefined,
  ].filter(Boolean).length;

  return { filters, updateFilter, resetFilters, activeCount };
}
