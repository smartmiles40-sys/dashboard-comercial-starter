import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface PlanejamentoData {
  id?: string;
  mes_ano: string;
  // ── Planejado (manual) ─────────────────────────────────────────────────────
  investimento: number | null;
  cpl: number | null;                   // Custo por Lead
  leads: number | null;
  pct_lead_mql: number | null;        // % Lead → MQL
  pct_mql_rm: number | null;          // % MQL → Reunião Marcada
  pct_rm_rr: number | null;           // % RM → Reunião Realizada
  pct_rr_venda: number | null;        // % RR → Venda
  mql: number | null;
  reuniao_marcada: number | null;
  reuniao_realizada: number | null;
  vendas: number | null;
  ticket_medio: number | null;
  faturamento: number | null;
  ltv_recompra: number | null;
  margem_contribuicao: number | null;
  // ── Realizado (apenas os campos manuais — os automáticos vêm do banco) ────
  investimento_real: number | null;   // manual
  leads_real: number | null;          // manual
  mql_real: number | null;            // manual
  ltv_recompra_real: number | null;   // manual
  // Overrides manuais para campos que normalmente vêm automáticos
  reuniao_marcada_real: number | null;
  reuniao_realizada_real: number | null;
  vendas_real: number | null;
  faturamento_real: number | null;
  faturamento_comercial_real: number | null;
  ticket_medio_real: number | null;
  // ── Dimensionamento Comercial ─────────────────────────────────────────────
  cap_lead_dia: number | null;          // capacidade: leads por dia por pré-venda (default 40)
  cap_reuniao_dia: number | null;       // capacidade: reuniões por dia por closer (default 4)
  dim_pre_venda_real: number | null;
  dim_closer_real: number | null;
}

const EMPTY = (mes_ano: string): PlanejamentoData => ({
  mes_ano,
  investimento: null, cpl: null, leads: null,
  pct_lead_mql: null, pct_mql_rm: null, pct_rm_rr: null, pct_rr_venda: null,
  mql: null, reuniao_marcada: null, reuniao_realizada: null,
  vendas: null, ticket_medio: null, faturamento: null,
  ltv_recompra: 2, margem_contribuicao: null,
  investimento_real: null, leads_real: null, mql_real: null, ltv_recompra_real: null,
  reuniao_marcada_real: null, reuniao_realizada_real: null, vendas_real: null,
  faturamento_real: null, faturamento_comercial_real: null, ticket_medio_real: null,
  cap_lead_dia: 40, cap_reuniao_dia: 4, dim_pre_venda_real: null, dim_closer_real: null,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase.from("planejamento_mensal" as any);

export function usePlanejamento(mesAno: string) {
  return useQuery({
    queryKey: ["planejamento", mesAno],
    queryFn: async () => {
      const { data, error } = await db
        .select("*")
        .eq("mes_ano", mesAno)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as PlanejamentoData | null) ?? EMPTY(mesAno);
    },
  });
}

// Hook para visões agregadas (trimestre, semestre, anual).
// Busca várias linhas de uma vez. Linhas inexistentes viram EMPTY.
export function usePlanejamentoMultiMes(mesesAno: string[]) {
  return useQuery({
    queryKey: ["planejamento-range", mesesAno.join(",")],
    queryFn: async () => {
      const { data, error } = await db
        .select("*")
        .in("mes_ano", mesesAno);
      if (error) throw error;
      const map = new Map<string, PlanejamentoData>();
      (data as unknown as PlanejamentoData[] | null)?.forEach(r => map.set(r.mes_ano, r));
      return mesesAno.map(m => map.get(m) ?? EMPTY(m));
    },
    enabled: mesesAno.length > 0,
  });
}

export function useSavePlanejamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: PlanejamentoData) => {
      const { error } = await db.upsert(payload, { onConflict: "mes_ano" });
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["planejamento", variables.mes_ano] });
    },
  });
}
