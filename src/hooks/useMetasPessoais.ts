import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface MetasVendedor {
  reunioes: number;
  vendas: number;
  faturamento: number;
  conversao: number;
  noShow: number;
  ticketMedio: number;
}

export interface MetasSDR {
  agendamentos: number;
  faturamento: number;
  reunioes: number;
  noShow: number;
  ticketMedio: number;
}

export interface MetasPessoais {
  vendedores: Record<string, MetasVendedor>;
  sdrs: Record<string, MetasSDR>;
}

export const EMPTY_META_VENDEDOR: MetasVendedor = {
  reunioes: 0, vendas: 0, faturamento: 0, conversao: 0, noShow: 0, ticketMedio: 0,
};

export const EMPTY_META_SDR: MetasSDR = {
  agendamentos: 0, faturamento: 0, reunioes: 0, noShow: 0, ticketMedio: 0,
};

const EMPTY_PESSOAIS: MetasPessoais = { vendedores: {}, sdrs: {} };

// ─── Write ────────────────────────────────────────────────────────────────────

export async function writeMetasPessoais(periodo: string, data: MetasPessoais) {
  const rows: Record<string, unknown>[] = [
    ...Object.entries(data.vendedores).map(([nome, dados]) => ({
      periodo, tipo: "vendedor", nome, dados: dados as unknown as Record<string, unknown>, updated_at: new Date().toISOString(),
    })),
    ...Object.entries(data.sdrs).map(([nome, dados]) => ({
      periodo, tipo: "sdr", nome, dados: dados as unknown as Record<string, unknown>, updated_at: new Date().toISOString(),
    })),
  ];
  if (rows.length === 0) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from("metas_config").upsert(rows as any, { onConflict: "periodo,tipo,nome" });
  if (error) throw error;
}

export async function deleteMetaPessoal(periodo: string, tipo: "vendedor" | "sdr", nome: string) {
  const { error } = await supabase
    .from("metas_config")
    .delete()
    .eq("periodo", periodo)
    .eq("tipo", tipo)
    .eq("nome", nome);
  if (error) throw error;
}

// ─── Hook reativo ─────────────────────────────────────────────────────────────

export function useMetasPessoais(periodo: string): MetasPessoais {
  const queryClient = useQueryClient();

  // Realtime: atualiza quando qualquer cliente salvar metas
  useEffect(() => {
    const channel = supabase
      .channel(`metas-pessoais-${periodo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "metas_config" }, () => {
        queryClient.invalidateQueries({ queryKey: ["metas_config", periodo] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [periodo, queryClient]);

  const { data } = useQuery({
    queryKey: ["metas_config", periodo, "pessoais"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas_config")
        .select("tipo,nome,dados")
        .eq("periodo", periodo)
        .in("tipo", ["vendedor", "sdr"]);
      if (error) throw error;

      const result: MetasPessoais = { vendedores: {}, sdrs: {} };
      for (const row of data ?? []) {
        const d = row.dados as Record<string, number> | null;
        if (!d) continue;
        if (row.tipo === "vendedor" && row.nome) {
          result.vendedores[row.nome] = { ...EMPTY_META_VENDEDOR, ...(d as Partial<MetasVendedor>) };
        } else if (row.tipo === "sdr" && row.nome) {
          result.sdrs[row.nome] = { ...EMPTY_META_SDR, ...(d as Partial<MetasSDR>) };
        }
      }
      return result;
    },
    placeholderData: EMPTY_PESSOAIS,
  });

  return data ?? EMPTY_PESSOAIS;
}
