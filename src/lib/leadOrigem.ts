/**
 * Classificação de origem do lead a partir do campo `lead_fonte`.
 *
 * A partir de jun/2026 começamos a separar o tráfego pago da entrada orgânica.
 * Regra acordada: tudo que tiver "Tráfego" no `lead_fonte` é tratado como
 * TRÁFEGO (pago); qualquer outra coisa (inclusive vazio) é ORGÂNICO.
 *
 * Reutilizado pelo funil de Marketing e pela Performance por Origem.
 */

export type LeadOrigem = "trafego" | "organico";

/** Remove acentos (combining marks U+0300–U+036F) e baixa a caixa. */
function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** Classifica um `lead_fonte` em tráfego (pago) ou orgânico. */
export function classificarOrigem(leadFonte: string | null | undefined): LeadOrigem {
  if (!leadFonte) return "organico";
  return normalizar(leadFonte).includes("trafego") ? "trafego" : "organico";
}

export const ORIGEM_LABEL: Record<LeadOrigem, string> = {
  trafego: "Tráfego",
  organico: "Orgânico",
};

/** Cores-assinatura de cada origem (espelham a paleta da marca:
 *  tráfego = lime, a cor de ação; orgânico = teal/esmeralda). */
export const ORIGEM_TOKENS: Record<LeadOrigem, { hex: string; gradient: string; text: string }> = {
  trafego:  { hex: "#D7F264", gradient: "from-brand-lime to-brand-lime-dark", text: "text-brand-lime" },
  organico: { hex: "#34d399", gradient: "from-emerald-400 to-teal-500",       text: "text-emerald-300" },
};
