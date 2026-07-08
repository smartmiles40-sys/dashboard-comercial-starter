import { useMemo, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNegocios } from "@/hooks/useNegocios";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";

/**
 * useTeamMembers — descoberta automática de Closers/SDRs a partir dos negócios
 * com flag de aprovação persistido em `settings.team_approval`.
 *
 * Política: default = APROVADO. Quem está fora dos settings é considerado aprovado
 * (compatibilidade reversa — não quebra nada ao introduzir a feature). Pra demitir,
 * o usuário desaprova explicitamente.
 *
 * Filtro por papel:
 *   - faturamento, vendas, reuniões → contam se o Closer (responsavel_reuniao) está aprovado
 *   - agendamentos                  → contam se o SDR (sdr) está aprovado
 *   - um SDR aprovado pode trabalhar com Closer reprovado e vice-versa.
 */

export type MemberRole = "closer" | "sdr";

export interface TeamMember {
  nome: string;
  tipo: MemberRole;
  aprovado: boolean;
  avatar: string | null;       // data URL (base64) opcional
  totalNegocios: number;
  ultimaAtividade: string | null; // ISO date
}

interface TeamApproval {
  closers: Record<string, { aprovado: boolean; avatar?: string }>;
  sdrs:    Record<string, { aprovado: boolean; avatar?: string }>;
}

const EMPTY: TeamApproval = { closers: {}, sdrs: {} };
const SETTINGS_KEY = "team_approval";
const QUERY_KEY = ["settings", SETTINGS_KEY];

async function readApproval(): Promise<TeamApproval> {
  const { data, error } = await supabase
    .from("settings")
    .select("value")
    .eq("key", SETTINGS_KEY)
    .maybeSingle();
  if (error) throw error;
  if (!data?.value) return EMPTY;
  const v = data.value as Record<string, unknown>;
  return {
    closers: typeof v.closers === "object" && v.closers != null ? v.closers as TeamApproval["closers"] : {},
    sdrs:    typeof v.sdrs    === "object" && v.sdrs    != null ? v.sdrs    as TeamApproval["sdrs"]    : {},
  };
}

async function writeApproval(val: TeamApproval) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row: any = { key: SETTINGS_KEY, value: val as unknown as Record<string, unknown>, updated_at: new Date().toISOString() };
  const { error } = await supabase.from("settings").upsert(row, { onConflict: "key" });
  if (error) throw error;
}

// ─── Hook leve só pra LER aprovação (filtro) ─────────────────────────────────
// Usado no Dashboard, Rank, Metas, Resumo — sem precisar carregar negócios pra
// descobrir nomes (já vêm da própria query).

export function useTeamApproval() {
  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: readApproval,
    placeholderData: EMPTY,
    refetchInterval: 60_000,
  });
  const approval = data ?? EMPTY;

  // Default = aprovado (true). Nome vazio passa (não interfere em métricas sem responsável,
  // tipo leads/MQL/SQL). Só descarta se o nome existir e estiver explicitamente reprovado.
  const isCloserAprovado = useCallback((nome: string | null | undefined) => {
    if (!nome) return true;
    const reg = approval.closers[nome];
    return reg ? reg.aprovado : true;
  }, [approval]);

  const isSDRAprovado = useCallback((nome: string | null | undefined) => {
    if (!nome) return true;
    const reg = approval.sdrs[nome];
    return reg ? reg.aprovado : true;
  }, [approval]);

  // Avatar lookup — funciona pra qualquer pessoa, independente de tipo.
  // (Mesmo nome pode estar em ambos closers/sdrs; a foto fica acessível por qualquer um.)
  const getAvatar = useCallback((nome: string | null | undefined) => {
    if (!nome) return null;
    return approval.closers[nome]?.avatar ?? approval.sdrs[nome]?.avatar ?? null;
  }, [approval]);

  return { approval, isCloserAprovado, isSDRAprovado, getAvatar };
}

// ─── Hook completo pra Configurações (descobre + estatísticas) ───────────────

export function useTeamMembers() {
  const queryClient = useQueryClient();
  const { filters } = useDashboardFilters();
  const { data: negocios, isLoading } = useNegocios(filters);
  const { data: approval } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: readApproval,
    placeholderData: EMPTY,
    refetchInterval: 60_000,
  });

  const members = useMemo<TeamMember[]>(() => {
    const ap = approval ?? EMPTY;
    type Stat = { total: number; ultima: number };
    const closersStats = new Map<string, Stat>();
    const sdrsStats    = new Map<string, Stat>();

    for (const n of negocios ?? []) {
      const ts = (() => {
        const d = n.data_venda || n.data_reuniao_realizada || n.data_agendamento || n.data_inicio || n.created_at;
        if (!d) return 0;
        const t = new Date(d).getTime();
        return Number.isNaN(t) ? 0 : t;
      })();

      if (n.responsavel_reuniao) {
        const c = closersStats.get(n.responsavel_reuniao) ?? { total: 0, ultima: 0 };
        closersStats.set(n.responsavel_reuniao, { total: c.total + 1, ultima: Math.max(c.ultima, ts) });
      }
      if (n.sdr) {
        const c = sdrsStats.get(n.sdr) ?? { total: 0, ultima: 0 };
        sdrsStats.set(n.sdr, { total: c.total + 1, ultima: Math.max(c.ultima, ts) });
      }
    }

    // Inclui também nomes que existem só nos settings (caso a pessoa exista mas não tenha negócios no período)
    for (const nome of Object.keys(ap.closers)) if (!closersStats.has(nome)) closersStats.set(nome, { total: 0, ultima: 0 });
    for (const nome of Object.keys(ap.sdrs))    if (!sdrsStats.has(nome))    sdrsStats.set(nome,    { total: 0, ultima: 0 });

    const toMember = (tipo: MemberRole, stats: Map<string, { total: number; ultima: number }>): TeamMember[] => {
      const reg = tipo === "closer" ? ap.closers : ap.sdrs;
      return [...stats.entries()].map(([nome, s]) => ({
        nome, tipo,
        aprovado: reg[nome] ? reg[nome].aprovado : true,
        avatar: reg[nome]?.avatar ?? ap.closers[nome]?.avatar ?? ap.sdrs[nome]?.avatar ?? null,
        totalNegocios: s.total,
        ultimaAtividade: s.ultima > 0 ? new Date(s.ultima).toISOString() : null,
      }));
    };

    return [...toMember("closer", closersStats), ...toMember("sdr", sdrsStats)]
      .sort((a, b) => {
        if (a.aprovado !== b.aprovado) return a.aprovado ? -1 : 1; // aprovados primeiro
        if (a.tipo !== b.tipo) return a.tipo === "closer" ? -1 : 1; // closers antes
        return a.nome.localeCompare(b.nome);
      });
  }, [negocios, approval]);

  const setAprovado = useCallback(async (tipo: MemberRole, nome: string, aprovado: boolean) => {
    const current = queryClient.getQueryData<TeamApproval>(QUERY_KEY) ?? EMPTY;
    const next: TeamApproval = {
      closers: { ...current.closers },
      sdrs: { ...current.sdrs },
    };
    const reg = tipo === "closer" ? next.closers : next.sdrs;
    reg[nome] = { ...(reg[nome] ?? {}), aprovado };
    queryClient.setQueryData(QUERY_KEY, next);
    await writeApproval(next);
  }, [queryClient]);

  /**
   * Faz upload da foto pro bucket `avatars` no Supabase Storage e salva a
   * URL pública no team_approval. Pra remover, passa null como blob
   * (apaga o objeto e zera o campo).
   *
   * Caminho do arquivo: members/{slug-do-nome}.jpg — sempre o mesmo
   * arquivo por pessoa (upsert), evitando lixo acumulado.
   */
  const setAvatar = useCallback(async (nome: string, blob: Blob | null) => {
    const slug = nome.toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "") // tira acentos
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      || "membro";
    const path = `members/${slug}.jpg`;

    let avatarUrl: string | null = null;
    if (blob) {
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, blob, { upsert: true, contentType: blob.type || "image/jpeg", cacheControl: "0" });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      // Cache-buster pra renderizar a versão nova imediatamente após troca
      avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
    } else {
      // Remove arquivo antigo (silencioso se não existir)
      await supabase.storage.from("avatars").remove([path]).catch(() => undefined);
    }

    const current = queryClient.getQueryData<TeamApproval>(QUERY_KEY) ?? EMPTY;
    const next: TeamApproval = {
      closers: { ...current.closers },
      sdrs:    { ...current.sdrs },
    };
    const apply = (reg: TeamApproval["closers"]) => {
      if (!reg[nome]) return;
      if (avatarUrl) reg[nome] = { ...reg[nome], avatar: avatarUrl };
      else { const { avatar: _omit, ...rest } = reg[nome]; reg[nome] = rest as { aprovado: boolean }; }
    };
    if (!next.closers[nome]) next.closers[nome] = { aprovado: true };
    if (!next.sdrs[nome])    next.sdrs[nome]    = { aprovado: true };
    apply(next.closers);
    apply(next.sdrs);
    queryClient.setQueryData(QUERY_KEY, next);
    await writeApproval(next);
  }, [queryClient]);

  return { members, isLoading, setAprovado, setAvatar };
}
