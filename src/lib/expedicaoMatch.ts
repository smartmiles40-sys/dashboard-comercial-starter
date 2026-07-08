import type { Negocio } from "@/hooks/useNegocios";

/**
 * Contagem automática de confirmados por expedição.
 *
 * Liga a venda (negócio com `data_venda`) à expedição pelo campo
 * `nome_expedicao`, casando de forma tolerante com o `nome` da expedição
 * cadastrada (acentos/caixa/separadores ignorados).
 *
 * O `confirmados` manual segue existindo como override — ver `confirmadosEfetivo`.
 */

function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[&·,/\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tokens significativos (>= 3 letras) de um nome de expedição. */
function tokens(s: string): string[] {
  return normalizar(s).split(" ").filter((t) => t.length >= 3);
}

/**
 * True se o `nome_expedicao` do negócio bate com o nome da expedição.
 * Estratégia: substring direta OU interseção de pelo menos um token forte
 * (ex.: "Japão & China" casa com "Expedição Japão - Turma 1").
 */
export function casaExpedicao(nomeExpedicao: string | null | undefined, nomeCadastro: string): boolean {
  if (!nomeExpedicao) return false;
  const a = normalizar(nomeExpedicao);
  const b = normalizar(nomeCadastro);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const ta = new Set(tokens(nomeExpedicao));
  const tb = tokens(nomeCadastro);
  return tb.some((t) => ta.has(t));
}

/** Conta vendas (data_venda preenchida) cujo nome_expedicao casa com o cadastro. */
export function contarVendasExpedicao(negocios: Negocio[] | undefined, nomeCadastro: string): number {
  if (!negocios) return 0;
  return negocios.filter((n) => n.data_venda && casaExpedicao(n.nome_expedicao, nomeCadastro)).length;
}

/**
 * Confirmados efetivos = override manual quando informado (> 0),
 * senão a contagem automática de vendas batidas por nome.
 */
export function confirmadosEfetivo(
  manual: number,
  auto: number,
): { valor: number; fonte: "manual" | "auto" } {
  if (manual > 0) return { valor: manual, fonte: "manual" };
  return { valor: auto, fonte: "auto" };
}
