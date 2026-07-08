// Cutover do campo base de agendamentos.
//
// Ate abril/2026 a metrica usa data_agendamento (data da reuniao).
// A partir de maio/2026 usa data_quando_agendou (data em que o SDR marcou),
// que reflete a produtividade real do SDR no mes correto.

export const AGENDAMENTO_CUTOVER_YM = "2026-05";

type AgendFields = {
  data_agendamento?: string | null;
  data_quando_agendou?: string | null;
};

// Escolhe o campo correto pra um dado mes (yyyy-mm).
export function dataAgendamentoBase(n: AgendFields, mesAno: string): string | null | undefined {
  return mesAno >= AGENDAMENTO_CUTOVER_YM ? n.data_quando_agendou : n.data_agendamento;
}

// Pra checks record-level sem periodo especifico — considera marcado se qualquer um dos campos estiver setado.
export function temAgendamento(n: AgendFields): boolean {
  return !!(n.data_quando_agendou || n.data_agendamento);
}
