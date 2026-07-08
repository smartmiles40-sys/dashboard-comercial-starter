import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Mapa `mes_ano` → investimento (custo de mídia) de todos os meses já lançados
 * em `dashboard_overrides_mensal`. Usado pela tendência de CPL.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => supabase.from("dashboard_overrides_mensal" as any);

export function useInvestimentoHistorico() {
  return useQuery({
    queryKey: ["investimento-historico"],
    refetchInterval: 60_000,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await db().select("mes_ano, investimento");
      if (error) throw error;
      const map: Record<string, number> = {};
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const row of (data as any[]) ?? []) {
        if (row?.mes_ano != null && row?.investimento != null) {
          map[row.mes_ano] = Number(row.investimento);
        }
      }
      return map;
    },
  });
}
