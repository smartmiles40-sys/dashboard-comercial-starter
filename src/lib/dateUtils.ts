import type { Negocio } from "@/hooks/useNegocios";

/** 'YYYY-MM' de uma data ISO (ou null se vazio). */
export function mesKey(iso: string | null | undefined): string | null {
  if (!iso) return null;
  return iso.slice(0, 7);
}

/** Rótulo amigável de um mês 'YYYY-MM' → ex.: "jun/2026". */
export function mesLabel(mes: string): string {
  const [ano, m] = mes.split("-");
  const nomes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return `${nomes[Number(m) - 1] ?? m}/${ano}`;
}

/** Lista de meses presentes nos negócios (por data do lead), do mais recente ao mais antigo. */
export function mesesDisponiveis(negocios: Negocio[]): string[] {
  const set = new Set<string>();
  for (const n of negocios) {
    const k = mesKey(n.data_lead ?? n.created_at);
    if (k) set.add(k);
  }
  return [...set].sort().reverse();
}

/**
 * Filtra os negócios de um mês. A referência é a data do lead (quando o negócio
 * entrou), que é o padrão para medir aquisição. Se quiser medir por data de
 * fechamento, troque para `n.data_venda` na sua versão.
 */
export function negociosNoMes(negocios: Negocio[], mes: string | "todos"): Negocio[] {
  if (mes === "todos") return negocios;
  return negocios.filter((n) => mesKey(n.data_lead ?? n.created_at) === mes);
}
