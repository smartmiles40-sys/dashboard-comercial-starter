// Alguns negócios chegam do Bitrix com no_show=true mas a fase já avançou
// (Em Negociação, Venda realizada) — o closer esqueceu de desmarcar a flag
// quando a reunião aconteceu. A fase é fonte de verdade nesses casos.

type Rec = { no_show?: boolean | null; fase?: string | null };

const FASES_POS_REUNIAO = new Set([
  "em negociação",
  "em negociacao",
  "venda realizada",
  "vendas realizadas / vendas relacionamento",
]);

export function fasePosReuniao(fase: string | null | undefined): boolean {
  return FASES_POS_REUNIAO.has((fase || "").toLowerCase().trim());
}

// True quando o registro deve contar como reunião realizada.
// O caller já filtra por data_reuniao_realizada — aqui só desambigua no_show vs. fase.
export function reuniaoFoiRealizada(n: Rec): boolean {
  if (!n.no_show) return true;
  return fasePosReuniao(n.fase);
}

// True quando o registro deve contar como no-show real.
// Exige no_show=true E fase ainda compatível com no-show (não progrediu).
export function eNoShow(n: Rec): boolean {
  if (!n.no_show) return false;
  return !fasePosReuniao(n.fase);
}
