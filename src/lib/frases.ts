export interface Frase {
  texto: string;
  autor: string;
}

// Frases focadas em vendas, conversão, processo comercial e disciplina de funil.
// Mistura clássicos de vendas com observações de processo (mensuração, follow-up, escuta).
export const FRASES: Frase[] = [
  { texto: "Pessoas não gostam de ser vendidas. Mas adoram comprar.", autor: "Jeffrey Gitomer" },
  { texto: "Você não fecha uma venda — você abre uma relação.", autor: "Patricia Fripp" },
  { texto: "Aproxime-se de cada cliente com a ideia de ajudá-lo a resolver um problema. O resto vem como consequência.", autor: "Brian Tracy" },
  { texto: "Quem não mede não gerencia. Quem não gerencia não melhora.", autor: "Peter Drucker" },
  { texto: "O melhor vendedor não é o que mais fala. É o que melhor escuta.", autor: "Anonymous" },
  { texto: "Cada \"não\" te aproxima do próximo \"sim\".", autor: "Anonymous" },
  { texto: "O dinheiro está no follow-up. A maioria desiste no terceiro contato — quando o sim costuma vir no quinto.", autor: "Anonymous" },
  { texto: "Funil sem disciplina é só uma lista de promessas.", autor: "Anonymous" },
  { texto: "Conversão não é sorte. É processo, repetido todos os dias.", autor: "Anonymous" },
  { texto: "Vender é transferir confiança.", autor: "Anonymous" },
  { texto: "Não venda produto. Venda transformação.", autor: "Anonymous" },
  { texto: "Vendedor mediano espera o cliente. Vendedor de elite cria o momento.", autor: "Anonymous" },
  { texto: "Cada lead é uma história. Entenda antes de oferecer o final.", autor: "Anonymous" },
  { texto: "Meta é só um número. Resultado é o que muda a vida.", autor: "Anonymous" },
  { texto: "A pior taxa de conversão é a que você não mede.", autor: "Anonymous" },
  { texto: "Foco não é sobre dizer sim. É sobre dizer não para o que distrai.", autor: "Steve Jobs" },
  { texto: "A disciplina é a ponte entre metas e conquistas.", autor: "Jim Rohn" },
  { texto: "O sucesso é a soma de pequenos esforços repetidos dia após dia.", autor: "Robert Collier" },
];

export function fraseAleatoria(): Frase {
  return FRASES[Math.floor(Math.random() * FRASES.length)];
}
