import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CloserMetricKey = "faturamento" | "vendas" | "reunioes" | "conversao" | "ticketMedio" | "noShow";
export type SDRMetricKey = "agendamentos" | "faturamento" | "reunioes" | "ticketMedio" | "noShow";

export interface RankConfig {
  closer: CloserMetricKey[];
  sdr: SDRMetricKey[];
}

export const ALL_CLOSER_METRICS: { key: CloserMetricKey; label: string; hint: string; invert?: boolean }[] = [
  { key: "faturamento", label: "Faturamento",  hint: "Total em R$ vendido no mês" },
  { key: "vendas",      label: "Vendas",       hint: "Quantidade de vendas fechadas" },
  { key: "reunioes",    label: "Reuniões",     hint: "Reuniões realizadas (sem no-show)" },
  { key: "conversao",   label: "Conversão",    hint: "% de vendas / reuniões" },
  { key: "ticketMedio", label: "Ticket Médio", hint: "Faturamento / vendas" },
  { key: "noShow",      label: "No-show",      hint: "Quanto menor melhor",      invert: true },
];

export const ALL_SDR_METRICS: { key: SDRMetricKey; label: string; hint: string; invert?: boolean }[] = [
  { key: "agendamentos", label: "Agendamentos",      hint: "Reuniões agendadas no mês" },
  { key: "reunioes",     label: "Reuniões",          hint: "Reuniões realizadas (sem no-show)" },
  { key: "faturamento",  label: "Receita Originada", hint: "Faturamento gerado pelos agendamentos" },
  { key: "ticketMedio",  label: "Ticket Médio",      hint: "Receita / agendamentos" },
  { key: "noShow",       label: "No-show",           hint: "Quanto menor melhor",      invert: true },
];

const DEFAULT_CONFIG: RankConfig = {
  closer: ["faturamento", "vendas", "reunioes", "conversao"],
  sdr:    ["agendamentos", "faturamento", "reunioes"],
};

const ROW_KEY = { periodo: "_global", tipo: "rank_config", nome: "" };

export async function writeRankConfig(config: RankConfig) {
  const row: Record<string, unknown> = {
    ...ROW_KEY,
    dados: config as unknown as Record<string, unknown>,
    updated_at: new Date().toISOString(),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from("metas_config").upsert(row as any, { onConflict: "periodo,tipo,nome" });
  if (error) throw error;
}

export function useRankConfig(): RankConfig {
  const { data } = useQuery({
    queryKey: ["rank_config"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas_config")
        .select("dados")
        .eq("periodo", ROW_KEY.periodo)
        .eq("tipo", ROW_KEY.tipo)
        .eq("nome", ROW_KEY.nome)
        .maybeSingle();
      if (error) throw error;
      const stored = data?.dados as Partial<RankConfig> | undefined;
      return {
        closer: stored?.closer && stored.closer.length > 0 ? stored.closer : DEFAULT_CONFIG.closer,
        sdr:    stored?.sdr    && stored.sdr.length    > 0 ? stored.sdr    : DEFAULT_CONFIG.sdr,
      } satisfies RankConfig;
    },
    placeholderData: DEFAULT_CONFIG,
  });

  return data ?? DEFAULT_CONFIG;
}
