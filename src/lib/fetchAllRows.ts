/**
 * O Supabase/PostgREST limita cada resposta a 1000 linhas (`max-rows`). Tabelas
 * que já passam disso (`negocios`, `meta_ads_insights`) seriam truncadas em
 * SILÊNCIO — subestimando faturamento/investimento sem nenhum erro. Este helper
 * varre em páginas de 1000 até esgotar e devolve TODAS as linhas.
 *
 * IMPORTANTE: a query passada precisa ter um `order` ESTÁVEL e único (ex.: `id`
 * ou `chave`) — senão a paginação por `range()` pode pular ou repetir linhas
 * entre as páginas. Use um campo único como desempate quando ordenar por outro.
 *
 * Uso:
 *   const linhas = await fetchAllRows<Negocio>(() =>
 *     supabase.from("negocios").select("*").order("id", { ascending: true }));
 */
const PAGE_SIZE = 1000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchAllRows<T>(buildQuery: () => any): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await buildQuery().range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return all;
}
