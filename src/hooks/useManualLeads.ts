import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Leads manuais por mês — persistido em Supabase na tabela
 * `dashboard_overrides_mensal`. Substitui o localStorage anterior.
 * API `{ value, set }` mantida idêntica para compatibilidade com o Index.tsx.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => supabase.from("dashboard_overrides_mensal" as any);

const qkey = (mesAno: string) => ["override-leads", mesAno] as const;

export function useManualLeads(mesAno: string) {
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: qkey(mesAno),
    enabled: !!mesAno,
    queryFn: async (): Promise<number | null> => {
      const { data, error } = await db()
        .select("leads_manual")
        .eq("mes_ano", mesAno)
        .maybeSingle();
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const v = (data as any)?.leads_manual;
      return v == null ? null : Number(v);
    },
  });

  const m = useMutation({
    mutationFn: async (n: number | null) => {
      const { error } = await db()
        .upsert({ mes_ano: mesAno, leads_manual: n }, { onConflict: "mes_ano" });
      if (error) throw error;
    },
    onMutate: async (n) => {
      await qc.cancelQueries({ queryKey: qkey(mesAno) });
      const prev = qc.getQueryData<number | null>(qkey(mesAno));
      qc.setQueryData(qkey(mesAno), n);
      return { prev };
    },
    onError: (_e, _n, ctx) => {
      if (ctx) qc.setQueryData(qkey(mesAno), ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qkey(mesAno) });
    },
  });

  return {
    value: (q.data ?? null) as number | null,
    set: (n: number | null) => m.mutate(n),
    isLoading: q.isLoading,
  };
}
