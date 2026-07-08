import { useState } from "react";

const OPENAI_KEY = import.meta.env.VITE_OPENAI_API_KEY as string;

interface AnalysisInput {
  mes: string;
  diasUteis: number;
  diasRestantes: number;
  planejado: Record<string, number | null>;
  realizado: Record<string, number | null>;
}

export function useOpenAIAnalysis() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyze(input: AnalysisInput) {
    setLoading(true);
    setError(null);
    setResult(null);

    const prompt = `Você é um consultor comercial especialista em vendas B2B e marketing digital. Analise os dados abaixo do planejamento comercial e gere um plano de ação detalhado e prático para aumentar as vendas.

## Contexto
- Mês: ${input.mes}
- Dias úteis no mês: ${input.diasUteis}
- Dias úteis restantes: ${input.diasRestantes}

## Dados Planejados
- Investimento: R$ ${input.planejado.investimento ?? "não definido"}
- Leads: ${input.planejado.leads ?? "não definido"}
- % Lead → MQL: ${input.planejado.pctLeadMql ?? "não definido"}%
- MQL: ${input.planejado.mql ?? "não definido"}
- % MQL → Reunião Marcada: ${input.planejado.pctMqlRm ?? "não definido"}%
- Reunião Marcada: ${input.planejado.reuniaoMarcada ?? "não definido"}
- % RM → Reunião Realizada: ${input.planejado.pctRmRr ?? "não definido"}%
- Reunião Realizada: ${input.planejado.reuniaoRealizada ?? "não definido"}
- % RR → Venda: ${input.planejado.pctRrVenda ?? "não definido"}%
- Vendas: ${input.planejado.vendas ?? "não definido"}
- Ticket Médio: R$ ${input.planejado.ticketMedio ?? "não definido"}
- Faturamento: R$ ${input.planejado.faturamento ?? "não definido"}

## Dados Realizados (até agora)
- Investimento: R$ ${input.realizado.investimento ?? "não informado"}
- Leads: ${input.realizado.leads ?? 0}
- MQL: ${input.realizado.mql ?? 0}
- Reunião Marcada: ${input.realizado.reuniaoMarcada ?? 0}
- Reunião Realizada: ${input.realizado.reuniaoRealizada ?? 0}
- Vendas: ${input.realizado.vendas ?? 0}
- Faturamento: R$ ${input.realizado.faturamento ?? 0}

## Instruções
1. Compare planejado vs realizado e identifique os gaps mais críticos
2. Calcule o ritmo necessário para bater a meta nos dias restantes
3. Identifique os gargalos no funil (onde as taxas de conversão estão abaixo do planejado)
4. Dê ações concretas para cada gargalo (máximo 3-4 ações por gargalo)
5. Priorize as ações por impacto
6. Seja direto e prático — sem enrolação

Responda em português brasileiro. Use markdown para formatação.`;

    if (!OPENAI_KEY) {
      setError("Chave da OpenAI não configurada (VITE_OPENAI_API_KEY). Configure no .env.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `Erro ${res.status}`);
      }

      const data = await res.json();
      setResult(data.choices?.[0]?.message?.content ?? "Sem resposta");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }

  return { analyze, loading, result, error, clear: () => setResult(null) };
}
