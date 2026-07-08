import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CorKey = "emerald" | "indigo" | "amber" | "sky" | "violet" | "rose";

export interface Expedicao {
  id: string;
  nome: string;
  rota: string;
  inicio: string;       // YYYY-MM-DD
  fim: string;
  confirmados: number;
  capacidade: number;
  cor: CorKey;
  /** URL de foto (override manual); quando vazio, é resolvida automaticamente da web. */
  foto_url?: string | null;
}

export interface ExpedicaoInput {
  id?: string;
  nome: string;
  rota: string;
  inicio: string;
  fim: string;
  confirmados: number;
  capacidade: number;
  cor: CorKey;
  foto_url?: string | null;
}

// Tabela ainda não está nos types autogerados — usar `as any` (mesmo padrão do usePlanejamento).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => supabase.from("expedicoes" as any);

export function useExpedicoes() {
  return useQuery({
    queryKey: ["expedicoes"],
    queryFn: async (): Promise<Expedicao[]> => {
      const { data, error } = await db().select("*").order("inicio", { ascending: true });
      if (error) throw error;
      return (data as unknown as Expedicao[]) ?? [];
    },
  });
}

export function useSaveExpedicao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (exp: ExpedicaoInput) => {
      const payload: Record<string, unknown> = {
        nome: exp.nome,
        rota: exp.rota,
        inicio: exp.inicio,
        fim: exp.fim,
        confirmados: Math.max(0, Math.min(exp.confirmados, exp.capacidade)),
        capacidade: exp.capacidade,
        cor: exp.cor,
      };
      // Só envia foto_url se foi definido — evita erro caso a coluna ainda não exista.
      if (exp.foto_url !== undefined) payload.foto_url = exp.foto_url;
      if (exp.id) {
        const { error } = await db().update(payload).eq("id", exp.id);
        if (error) throw error;
      } else {
        const { error } = await db().insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expedicoes"] }),
  });
}

export function useDeleteExpedicao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expedicoes"] }),
  });
}
