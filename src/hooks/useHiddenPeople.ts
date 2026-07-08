import { useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface HiddenPeople {
  vendedores: string[];
  sdrs: string[];
}

const EMPTY: HiddenPeople = { vendedores: [], sdrs: [] };
const SETTINGS_KEY = "hidden_people";
const QUERY_KEY = ["settings", SETTINGS_KEY];

async function readHidden(): Promise<HiddenPeople> {
  const { data, error } = await supabase
    .from("settings")
    .select("value")
    .eq("key", SETTINGS_KEY)
    .maybeSingle();
  if (error) throw error;
  if (!data?.value) return EMPTY;
  const v = data.value as Record<string, unknown>;
  return {
    vendedores: Array.isArray(v.vendedores) ? (v.vendedores as string[]) : [],
    sdrs: Array.isArray(v.sdrs) ? (v.sdrs as string[]) : [],
  };
}

async function writeHidden(val: HiddenPeople) {
  const row: Record<string, unknown> = {
    key: SETTINGS_KEY,
    value: val as unknown as Record<string, unknown>,
    updated_at: new Date().toISOString(),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from("settings").upsert(row as any, { onConflict: "key" });
  if (error) throw error;
}

export function useHiddenPeople() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("hidden-people")
      .on("postgres_changes", { event: "*", schema: "public", table: "settings", filter: `key=eq.${SETTINGS_KEY}` }, () => {
        queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: readHidden,
    placeholderData: EMPTY,
  });

  const hidden = data ?? EMPTY;

  const hideVendedor = useCallback(async (nome: string) => {
    const current = queryClient.getQueryData<HiddenPeople>(QUERY_KEY) ?? EMPTY;
    if (current.vendedores.includes(nome)) return;
    const next = { ...current, vendedores: [...current.vendedores, nome] };
    queryClient.setQueryData(QUERY_KEY, next);
    await writeHidden(next);
  }, [queryClient]);

  const showVendedor = useCallback(async (nome: string) => {
    const current = queryClient.getQueryData<HiddenPeople>(QUERY_KEY) ?? EMPTY;
    const next = { ...current, vendedores: current.vendedores.filter((n) => n !== nome) };
    queryClient.setQueryData(QUERY_KEY, next);
    await writeHidden(next);
  }, [queryClient]);

  const hideSDR = useCallback(async (nome: string) => {
    const current = queryClient.getQueryData<HiddenPeople>(QUERY_KEY) ?? EMPTY;
    if (current.sdrs.includes(nome)) return;
    const next = { ...current, sdrs: [...current.sdrs, nome] };
    queryClient.setQueryData(QUERY_KEY, next);
    await writeHidden(next);
  }, [queryClient]);

  const showSDR = useCallback(async (nome: string) => {
    const current = queryClient.getQueryData<HiddenPeople>(QUERY_KEY) ?? EMPTY;
    const next = { ...current, sdrs: current.sdrs.filter((n) => n !== nome) };
    queryClient.setQueryData(QUERY_KEY, next);
    await writeHidden(next);
  }, [queryClient]);

  const isVendedorHidden = useCallback((nome: string) => hidden.vendedores.includes(nome), [hidden.vendedores]);
  const isSDRHidden = useCallback((nome: string) => hidden.sdrs.includes(nome), [hidden.sdrs]);

  return { hidden, hideVendedor, showVendedor, hideSDR, showSDR, isVendedorHidden, isSDRHidden };
}
