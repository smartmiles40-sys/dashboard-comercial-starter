import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetchAllRows";
import type { Tables } from "@/integrations/supabase/types";
import type { DashboardFilters } from "./useDashboardFilters";

export type Negocio = Tables<"negocios">;

/**
 * Busca negócios do Supabase. A invalidação em tempo real é feita
 * centralmente por useRealtimeNegocios() — NÃO crie outro canal aqui.
 * refetchInterval de 30s garante atualização mesmo se o WebSocket cair.
 */
export function useNegocios(filters?: DashboardFilters) {
  return useQuery({
    queryKey: ["negocios", filters],
    queryFn: async () => {
      // Pagina (range 1000 em 1000): a tabela já passa de 1000 linhas e o
      // PostgREST trunca silenciosamente — o que sumia justo com os negócios
      // mais antigos (2025), subestimando faturamento histórico e o Comparativo
      // Anual. `id` como desempate garante paginação estável.
      const data = await fetchAllRows<Negocio>(() => {
        let q = supabase
          .from("negocios")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id", { ascending: true });
        if (filters?.lead_fonte) {
          q = q.eq("lead_fonte", filters.lead_fonte);
        }
        return q;
      });
      return data as Negocio[];
    },
    refetchInterval: 30_000,
  });
}

export function useFilterOptions() {
  return useQuery({
    queryKey: ["filter-options"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("negocios")
        .select("responsavel_reuniao, sdr, pipeline, fonte, utm_source, lead_fonte, origem_marketing");

      if (error) throw error;

      const unique = (arr: (string | null)[]) =>
        [...new Set(arr.filter((v): v is string => !!v && v.trim() !== ""))].sort();

      return {
        responsaveis: unique(data.map((d) => d.responsavel_reuniao)),
        sdrs: unique(data.map((d) => d.sdr)),
        pipelines: unique(data.map((d) => d.pipeline)),
        fontes: unique([...data.map((d) => d.fonte), ...data.map((d) => d.utm_source)]),
        lead_fontes: unique(data.map((d) => d.lead_fonte)),
        origens: unique(data.map((d) => d.origem_marketing)),
      };
    },
  });
}
