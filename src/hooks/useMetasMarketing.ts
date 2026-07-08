import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Metas do pipeline de Marketing — persistidas na mesma tabela `metas_config`
 * usada pelas metas comerciais, mas com `tipo = "marketing"` (campo `dados` é
 * JSON, então não precisa de mudança de schema).
 */

export interface MetasMarketing {
  leads: number;   // meta de leads no mês
  cpl: number;     // teto de custo por lead (R$)
  roas: number;    // alvo de ROAS (×)
}

export const EMPTY_METAS_MKT: MetasMarketing = { leads: 0, cpl: 0, roas: 0 };

const TIPO = "marketing";

export function useMetasMarketing(periodo: string) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!periodo) return;
    const channel = supabase
      .channel(`metas-marketing-${periodo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "metas_config" }, () => {
        qc.invalidateQueries({ queryKey: ["metas_config", periodo, TIPO] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [periodo, qc]);

  const q = useQuery({
    queryKey: ["metas_config", periodo, TIPO],
    enabled: !!periodo,
    refetchInterval: 30_000,
    placeholderData: EMPTY_METAS_MKT,
    queryFn: async (): Promise<MetasMarketing> => {
      const { data, error } = await supabase
        .from("metas_config")
        .select("dados")
        .eq("periodo", periodo)
        .eq("tipo", TIPO)
        .eq("nome", "")
        .maybeSingle();
      if (error) throw error;
      return data?.dados ? { ...EMPTY_METAS_MKT, ...(data.dados as Partial<MetasMarketing>) } : EMPTY_METAS_MKT;
    },
  });

  const m = useMutation({
    mutationFn: async (metas: MetasMarketing) => {
      const row: Record<string, unknown> = {
        periodo, tipo: TIPO, nome: "",
        dados: metas as unknown as Record<string, unknown>,
        updated_at: new Date().toISOString(),
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from("metas_config").upsert(row as any, { onConflict: "periodo,tipo,nome" });
      if (error) throw error;
    },
    onMutate: async (metas) => {
      await qc.cancelQueries({ queryKey: ["metas_config", periodo, TIPO] });
      const prev = qc.getQueryData<MetasMarketing>(["metas_config", periodo, TIPO]);
      qc.setQueryData(["metas_config", periodo, TIPO], metas);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["metas_config", periodo, TIPO], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["metas_config", periodo, TIPO] }),
  });

  return {
    metas: q.data ?? EMPTY_METAS_MKT,
    save: (metas: MetasMarketing) => m.mutate(metas),
    isLoading: q.isLoading,
  };
}
