import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNegocios } from "@/hooks/useNegocios";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import {
  EMPTY_META_VENDEDOR, EMPTY_META_SDR,
  type MetasVendedor, type MetasSDR, type MetasPessoais,
} from "@/hooks/useMetasPessoais";
import { useHiddenPeople } from "@/hooks/useHiddenPeople";
import { useTeamApproval } from "@/hooks/useTeamMembers";
import { useRankConfig, type CloserMetricKey, type SDRMetricKey } from "@/hooks/useRankConfig";
import { supabase } from "@/integrations/supabase/client";
import { inMonth } from "@/lib/dateUtils";
import { dataAgendamentoBase } from "@/lib/agendamentoBase";
import { reuniaoFoiRealizada, eNoShow } from "@/lib/reuniaoStatus";

// Versão local sem realtime channel — evita loop de re-subscribe quando o periodo muda
// muito rápido na navegação prev/next. As metas são gravadas em /metas e essa página apenas lê.
function useMetasPessoaisRead(periodo: string): MetasPessoais {
  const { data } = useQuery<MetasPessoais>({
    queryKey: ["metas_config_rank_read", periodo],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas_config")
        .select("tipo,nome,dados")
        .eq("periodo", periodo)
        .in("tipo", ["vendedor", "sdr"]);
      if (error) throw error;

      const result: MetasPessoais = { vendedores: {}, sdrs: {} };
      for (const row of data ?? []) {
        const d = row.dados as Record<string, number> | null;
        if (!d) continue;
        if (row.tipo === "vendedor" && row.nome) {
          result.vendedores[row.nome] = { ...EMPTY_META_VENDEDOR, ...(d as Partial<MetasVendedor>) };
        } else if (row.tipo === "sdr" && row.nome) {
          result.sdrs[row.nome] = { ...EMPTY_META_SDR, ...(d as Partial<MetasSDR>) };
        }
      }
      return result;
    },
    placeholderData: { vendedores: {}, sdrs: {} },
  });
  return data ?? { vendedores: {}, sdrs: {} };
}

export interface CloserRankRow {
  nome: string;
  reunioes: number;
  vendas: number;
  faturamento: number;
  noShow: number;
  conversao: number;
  ticketMedio: number;
  meta: MetasVendedor;
  // Score composto (0-100+) usado para ordenar — média dos atingimentos das métricas selecionadas na config.
  // Cai pra faturamento bruto se nenhuma métrica selecionada tiver meta.
  score: number;
  pctFaturamento: number | null;
  pctVendas: number | null;
  pctReunioes: number | null;
  pctConversao: number | null;
  pctTicketMedio: number | null;
  pctNoShow: number | null;
  posicao: number;
}

export interface SDRRankRow {
  nome: string;
  agendamentos: number;
  reunioes: number;
  faturamento: number;
  noShow: number;
  ticketMedio: number;
  meta: MetasSDR;
  score: number;
  pctAgendamentos: number | null;
  pctFaturamento: number | null;
  pctReunioes: number | null;
  pctTicketMedio: number | null;
  pctNoShow: number | null;
  posicao: number;
}

export interface RankData {
  periodo: string;
  closers: CloserRankRow[];
  sdrs: SDRRankRow[];
  isLoading: boolean;
}

const PIPELINES_COMERCIAIS = new Set(["comercial 1 - se tu for eu vou", "comercial"]);

// Para "no-show" (quanto menor melhor), inverte: 100% se realizado <= meta, decai linearmente.
function pctInvertido(realizado: number, meta: number): number {
  if (meta <= 0) return 0;
  if (realizado <= meta) return 100;
  return Math.max(0, (1 - (realizado - meta) / meta) * 100);
}

export function useRankData(periodoOverride?: string): RankData {
  const { filters } = useDashboardFilters();
  const periodo = periodoOverride ?? filters.mes_ano;
  const { data: negocios, isLoading } = useNegocios(filters);
  const savedPessoais = useMetasPessoaisRead(periodo);
  const { hidden } = useHiddenPeople();
  const { isCloserAprovado, isSDRAprovado } = useTeamApproval();
  const config = useRankConfig();

  return useMemo<RankData>(() => {
    if (!negocios) return { periodo, closers: [], sdrs: [], isLoading };

    const isComercial = (n: typeof negocios[number]) => PIPELINES_COMERCIAIS.has((n.pipeline || "").toLowerCase());

    const porV = new Map<string, { reunioes: number; vendas: number; faturamento: number; noShow: number }>();
    const porS = new Map<string, { agendamentos: number; faturamento: number; reunioes: number; noShow: number }>();

    for (const n of negocios) {
      const comercial = isComercial(n);
      if (!comercial) continue;

      if (n.responsavel_reuniao) {
        const c = porV.get(n.responsavel_reuniao) ?? { reunioes: 0, vendas: 0, faturamento: 0, noShow: 0 };
        porV.set(n.responsavel_reuniao, {
          reunioes:    c.reunioes    + (inMonth(n.data_reuniao_realizada, periodo) && reuniaoFoiRealizada(n) ? 1 : 0),
          vendas:      c.vendas      + (inMonth(n.data_venda, periodo) ? 1 : 0),
          faturamento: c.faturamento + (inMonth(n.data_venda, periodo) ? (n.total || 0) : 0),
          noShow:      c.noShow      + (inMonth(n.data_noshow, periodo) || (eNoShow(n) && inMonth(n.data_reuniao_realizada, periodo)) ? 1 : 0),
        });
      }
      if (n.sdr) {
        const c = porS.get(n.sdr) ?? { agendamentos: 0, faturamento: 0, reunioes: 0, noShow: 0 };
        porS.set(n.sdr, {
          agendamentos: c.agendamentos + (inMonth(dataAgendamentoBase(n, periodo), periodo) ? 1 : 0),
          faturamento:  c.faturamento  + (inMonth(n.data_venda, periodo) ? (n.total || 0) : 0),
          reunioes:     c.reunioes     + (inMonth(n.data_reuniao_realizada, periodo) && reuniaoFoiRealizada(n) ? 1 : 0),
          noShow:       c.noShow       + (inMonth(n.data_noshow, periodo) || (eNoShow(n) && inMonth(n.data_reuniao_realizada, periodo)) ? 1 : 0),
        });
      }
    }

    const closersUnion = new Set([...Object.keys(savedPessoais.vendedores), ...porV.keys()]);
    const closers: CloserRankRow[] = [...closersUnion]
      .filter((nome) => !hidden.vendedores.includes(nome) && isCloserAprovado(nome))
      .map((nome) => {
        const r = porV.get(nome) ?? { reunioes: 0, vendas: 0, faturamento: 0, noShow: 0 };
        const meta = savedPessoais.vendedores[nome] ?? EMPTY_META_VENDEDOR;
        const conversao = r.reunioes > 0 ? (r.vendas / r.reunioes) * 100 : 0;
        const ticketMedio = r.vendas > 0 ? r.faturamento / r.vendas : 0;

        const pctFaturamento = meta.faturamento > 0 ? (r.faturamento / meta.faturamento) * 100 : null;
        const pctVendas      = meta.vendas      > 0 ? (r.vendas      / meta.vendas)      * 100 : null;
        const pctReunioes    = meta.reunioes    > 0 ? (r.reunioes    / meta.reunioes)    * 100 : null;
        const pctConversao   = meta.conversao   > 0 ? (conversao     / meta.conversao)   * 100 : null;
        const pctTicketMedio = meta.ticketMedio > 0 ? (ticketMedio   / meta.ticketMedio) * 100 : null;
        const pctNoShow      = meta.noShow      > 0 ? pctInvertido(r.noShow, meta.noShow) : null;

        const candidatos: Record<CloserMetricKey, number | null> = {
          faturamento: pctFaturamento, vendas: pctVendas, reunioes: pctReunioes,
          conversao: pctConversao, ticketMedio: pctTicketMedio, noShow: pctNoShow,
        };
        const ativos = config.closer.map((k) => candidatos[k]).filter((v): v is number => v != null);
        const score = ativos.length > 0 ? ativos.reduce((s, v) => s + v, 0) / ativos.length : -1;

        return {
          nome, reunioes: r.reunioes, vendas: r.vendas, faturamento: r.faturamento, noShow: r.noShow,
          conversao, ticketMedio, meta, score,
          pctFaturamento, pctVendas, pctReunioes, pctConversao, pctTicketMedio, pctNoShow,
          posicao: 0,
        };
      });

    const maxFaturamentoCloser = Math.max(1, ...closers.map((c) => c.faturamento));
    closers.forEach((c) => {
      if (c.score < 0) c.score = (c.faturamento / maxFaturamentoCloser) * 100;
    });
    closers.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.faturamento !== a.faturamento) return b.faturamento - a.faturamento;
      return b.vendas - a.vendas;
    });
    closers.forEach((c, i) => { c.posicao = i + 1; });

    const sdrsUnion = new Set([...Object.keys(savedPessoais.sdrs), ...porS.keys()]);
    const sdrs: SDRRankRow[] = [...sdrsUnion]
      .filter((nome) => !hidden.sdrs.includes(nome) && isSDRAprovado(nome))
      .map((nome) => {
        const r = porS.get(nome) ?? { agendamentos: 0, faturamento: 0, reunioes: 0, noShow: 0 };
        const meta = savedPessoais.sdrs[nome] ?? EMPTY_META_SDR;
        const ticketMedio = r.agendamentos > 0 ? r.faturamento / r.agendamentos : 0;

        const pctAgendamentos = meta.agendamentos > 0 ? (r.agendamentos / meta.agendamentos) * 100 : null;
        const pctFaturamento  = meta.faturamento  > 0 ? (r.faturamento  / meta.faturamento)  * 100 : null;
        const pctReunioes     = meta.reunioes     > 0 ? (r.reunioes     / meta.reunioes)     * 100 : null;
        const pctTicketMedio  = meta.ticketMedio  > 0 ? (ticketMedio    / meta.ticketMedio)  * 100 : null;
        const pctNoShow       = meta.noShow       > 0 ? pctInvertido(r.noShow, meta.noShow) : null;

        const candidatos: Record<SDRMetricKey, number | null> = {
          agendamentos: pctAgendamentos, faturamento: pctFaturamento, reunioes: pctReunioes,
          ticketMedio: pctTicketMedio, noShow: pctNoShow,
        };
        const ativos = config.sdr.map((k) => candidatos[k]).filter((v): v is number => v != null);
        const score = ativos.length > 0 ? ativos.reduce((s, v) => s + v, 0) / ativos.length : -1;

        return {
          nome, agendamentos: r.agendamentos, reunioes: r.reunioes, faturamento: r.faturamento, noShow: r.noShow,
          ticketMedio, meta, score,
          pctAgendamentos, pctFaturamento, pctReunioes, pctTicketMedio, pctNoShow,
          posicao: 0,
        };
      });

    const maxAgSDR = Math.max(1, ...sdrs.map((s) => s.agendamentos));
    sdrs.forEach((s) => {
      if (s.score < 0) s.score = (s.agendamentos / maxAgSDR) * 100;
    });
    sdrs.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.agendamentos !== a.agendamentos) return b.agendamentos - a.agendamentos;
      return b.reunioes - a.reunioes;
    });
    sdrs.forEach((s, i) => { s.posicao = i + 1; });

    return { periodo, closers, sdrs, isLoading };
  }, [negocios, periodo, savedPessoais, hidden, isLoading, config, isCloserAprovado, isSDRAprovado]);
}
