import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PlanejamentoData } from "./usePlanejamento";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase.from("planejamento_mensal" as any);

/**
 * Busca os últimos N meses de planejamento para comparação histórica.
 * Retorna array ordenado do mais antigo ao mais recente.
 */
export function usePlanejamentoHistorico(mesAnoAtual: string, meses = 6) {
  const keys = gerarMesesAnteriores(mesAnoAtual, meses);

  return useQuery({
    queryKey: ["planejamento-historico", mesAnoAtual, meses],
    queryFn: async () => {
      const { data, error } = await db
        .select("*")
        .in("mes_ano", keys)
        .order("mes_ano", { ascending: true });
      if (error) throw error;
      return (data as unknown as PlanejamentoData[]) ?? [];
    },
  });
}

function gerarMesesAnteriores(mesAno: string, n: number): string[] {
  const [ano, mes] = mesAno.split("-").map(Number);
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(ano, mes - 1 - i, 1);
    result.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return result;
}
