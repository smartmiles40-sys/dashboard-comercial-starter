/** Retorna o mês anterior a "YYYY-MM" (ex.: "2026-01" → "2025-12"). */
export function prevMesAno(mesAno: string): string {
  const [ano, mes] = mesAno.split("-").map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, 1));
  d.setUTCMonth(d.getUTCMonth() - 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Retorna os últimos N meses até `mesAno` (inclusive), do mais antigo ao mais recente. */
export function ultimosMeses(mesAno: string, n: number): string[] {
  const [ano, mes] = mesAno.split("-").map(Number);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(ano, mes - 1 - i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

/** Rótulo curto "Jan/26" para um "YYYY-MM". */
export function mesLabelCurto(mesAno: string): string {
  const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const [ano, mes] = mesAno.split("-").map(Number);
  return `${MESES[mes - 1]}/${String(ano).slice(2)}`;
}

/** Retorna true se a data pertence ao mês "YYYY-MM". Sem filtro (undefined) sempre retorna true. */
export function inMonth(dateStr: string | null | undefined, mesAno?: string): boolean {
  if (!mesAno) return true;
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const [ano, mes] = mesAno.split("-").map(Number);
  return d.getUTCFullYear() === ano && d.getUTCMonth() + 1 === mes;
}
