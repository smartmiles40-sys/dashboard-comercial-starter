/**
 * Definição central de quais pipelines do Bitrix entram em cada métrica.
 *
 * Decisão (jun/2026): o funil comercial é alimentado por DUAS pipelines —
 *   • "Comercial 1 - Se tu for eu vou"  → onde o funil avança (MQL, agendamento,
 *      reunião, venda). É a pipeline-mãe.
 *   • "Pré-Vendas - Comercial"          → onde a pré-venda registra a ENTRADA do
 *      lead. Esses registros só têm `data_inicio`; agendamento/reunião/venda
 *      ficam nulos (a progressão é feita na Comercial 1). Por isso somá-la ao
 *      conjunto aumenta a contagem de LEADS sem duplicar etapas posteriores.
 *
 * "Comercial" (legado, 7 registros) é mantido por compatibilidade.
 *
 * IMPORTANTE: use SEMPRE estes helpers — não recrie Sets inline. Dashboard e
 * Marketing precisam enxergar exatamente o mesmo recorte.
 */

/** Funil completo: Comercial 1 + Pré-Vendas + legado. Base de leads e funil. */
export const PIPELINES_FUNIL = new Set([
  "comercial 1 - se tu for eu vou",
  "comercial",
  "pré-vendas - comercial",
  "pre-vendas - comercial", // tolera variação sem acento vinda do CRM
]);

/** Apenas a pipeline-mãe — usada em faturamento/vendas comerciais. */
export const PIPELINES_COMERCIAL = new Set([
  "comercial 1 - se tu for eu vou",
  "comercial",
]);

type ComPipeline = { pipeline?: string | null };

/** Normaliza o nome da pipeline para comparação (caixa baixa + trim). */
function norm(n: ComPipeline): string {
  return (n.pipeline || "").toLowerCase().trim();
}

/** Pertence ao funil de marketing/pré-venda (Comercial 1 + Pré-Vendas)? */
export function isFunil(n: ComPipeline): boolean {
  return PIPELINES_FUNIL.has(norm(n));
}

/** É da pipeline comercial-mãe (para faturamento/vendas comerciais)? */
export function isComercial(n: ComPipeline): boolean {
  return PIPELINES_COMERCIAL.has(norm(n));
}
