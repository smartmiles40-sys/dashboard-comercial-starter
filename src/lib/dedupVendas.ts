import type { Negocio } from "@/hooks/useNegocios";

/**
 * Remove vendas duplicadas entre pipelines "Comercial" e "Vendas Realizadas".
 *
 * Quando uma venda do pipeline "Vendas Realizadas" tem equivalente (mesmo
 * nome/nome_deal + mesma data_venda) no pipeline "Comercial", é descartada —
 * o Comercial é a fonte da verdade. Pipelines sem slash no nome (ex.:
 * "Comercial 1 - Se tu for eu vou") têm prioridade.
 */
export function dedupVendas(negocios: Negocio[]): Negocio[] {
  const chaveComercial = new Set<string>();
  for (const n of negocios) {
    if (!((n.pipeline || "").toLowerCase().startsWith("comercial"))) continue;
    const nome = ((n.nome || n.nome_deal || "") as string).toLowerCase().trim();
    const data = n.data_venda || "";
    if (!nome || !data) continue;
    chaveComercial.add(`${nome}|${data}`);
  }

  return negocios.filter((n) => {
    if ((n.pipeline || "").toLowerCase() !== "vendas realizadas") return true;
    const nome = ((n.nome || n.nome_deal || "") as string).toLowerCase().trim();
    const data = n.data_venda || "";
    if (!nome || !data) return true;
    return !chaveComercial.has(`${nome}|${data}`);
  });
}
