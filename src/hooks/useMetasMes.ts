import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MetasMes {
  faturamento: number;
  faturamentoComercial: number;
  vendas: number;
  leads: number;
  reunioes: number;
  ticketMedio: number;
  agendamentos: number;
}

export const EMPTY_METAS: MetasMes = {
  faturamento: 0,
  faturamentoComercial: 0,
  vendas: 0,
  leads: 0,
  reunioes: 0,
  ticketMedio: 0,
  agendamentos: 0,
};

export function mesAtualKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export async function writeMetas(periodo: string, data: MetasMes) {
  const row: Record<string, unknown> = {
    periodo, tipo: "global", nome: "",
    dados: data as unknown as Record<string, unknown>,
    updated_at: new Date().toISOString(),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from("metas_config").upsert(row as any, { onConflict: "periodo,tipo,nome" });
  if (error) throw error;
}

export function useMetasMes(periodo: string): MetasMes {
  const queryClient = useQueryClient();

  // Realtime: atualiza quando qualquer cliente salvar metas
  useEffect(() => {
    const channel = supabase
      .channel(`metas-global-${periodo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "metas_config" }, () => {
        queryClient.invalidateQueries({ queryKey: ["metas_config", periodo] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [periodo, queryClient]);

  const { data } = useQuery({
    queryKey: ["metas_config", periodo, "global"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas_config")
        .select("dados")
        .eq("periodo", periodo)
        .eq("tipo", "global")
        .eq("nome", "")
        .maybeSingle();
      if (error) throw error;
      return data?.dados ? { ...EMPTY_METAS, ...(data.dados as Partial<MetasMes>) } : EMPTY_METAS;
    },
    placeholderData: EMPTY_METAS,
  });

  return data ?? EMPTY_METAS;
}
