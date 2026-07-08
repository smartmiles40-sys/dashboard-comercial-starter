import { useQuery } from "@tanstack/react-query";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";

// -----------------------------------------------------------------------------
// Tipos do domínio (o "contrato" que o dashboard consome).
// Espelham as tabelas em supabase/schema.sql.
// -----------------------------------------------------------------------------

/** Um negócio/lead percorrendo o funil comercial. */
export interface Negocio {
  id: string;
  nome: string | null;
  fonte: string | null; // origem do lead (ex.: "Meta Ads")
  pipeline: string | null;
  fase: string | null; // etapa atual (texto livre)
  vendedor: string | null; // closer responsável
  sdr: string | null; // pré-vendas
  valor: number; // ticket da venda (0 quando ainda não vendeu)
  data_lead: string | null;
  // Flags do funil + a data em que cada etapa aconteceu.
  mql: boolean;
  data_mql: string | null;
  sql_qualificado: boolean;
  data_sql: string | null;
  reuniao_agendada: boolean;
  data_reuniao: string | null;
  reuniao_realizada: boolean;
  no_show: boolean;
  venda: boolean;
  data_venda: string | null;
  created_at: string;
}

/** Investimento de mídia por mês e canal. */
export interface Investimento {
  id: string;
  mes: string; // 'YYYY-MM'
  canal: string;
  valor: number;
  leads_gerados: number | null;
}

// -----------------------------------------------------------------------------
// Busca paginada no Supabase (o PostgREST devolve no máx. 1000 linhas por vez).
// -----------------------------------------------------------------------------
async function fetchAll<T>(table: "negocios" | "investimentos"): Promise<T[]> {
  const PAGE = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/**
 * Lista de negócios.
 * - Sem Supabase configurado → devolve os dados de exemplo (preview instantâneo).
 * - Com Supabase → lê a tabela `negocios` (paginado).
 */
export function useNegocios() {
  return useQuery({
    queryKey: ["negocios", isSupabaseConfigured],
    queryFn: async (): Promise<Negocio[]> => {
      if (!isSupabaseConfigured) {
        const { sampleNegocios } = await import("@/lib/sampleData");
        return sampleNegocios;
      }
      return fetchAll<Negocio>("negocios");
    },
  });
}

/** Investimentos de mídia (mesma lógica de fallback do useNegocios). */
export function useInvestimentos() {
  return useQuery({
    queryKey: ["investimentos", isSupabaseConfigured],
    queryFn: async (): Promise<Investimento[]> => {
      if (!isSupabaseConfigured) {
        const { sampleInvestimentos } = await import("@/lib/sampleData");
        return sampleInvestimentos;
      }
      return fetchAll<Investimento>("investimentos");
    },
  });
}
