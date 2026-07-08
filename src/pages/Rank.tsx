import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { useRankData } from "@/hooks/useRankData";
import { useNegocios } from "@/hooks/useNegocios";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import {
  useRankConfig, writeRankConfig,
  ALL_CLOSER_METRICS, ALL_SDR_METRICS,
  type RankConfig, type CloserMetricKey, type SDRMetricKey,
} from "@/hooks/useRankConfig";
import {
  useDesafios, calcDesafioRanking,
  type Desafio, type DesafioRankRow,
} from "@/hooks/useDesafios";
import { useTeamApproval } from "@/hooks/useTeamMembers";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { inMonth } from "@/lib/dateUtils";
import { dedupVendas } from "@/lib/dedupVendas";
import {
  Trophy, Award, Users, ChevronLeft, ChevronRight, SlidersHorizontal, CheckCircle2, Save,
  Plus, Swords, DollarSign, Briefcase,
} from "lucide-react";
import { RankPodio } from "@/components/dashboard/rank/RankPodio";
import { DesafioEditor } from "@/components/dashboard/desafio/DesafioEditor";
import { DesafioCard } from "@/components/dashboard/desafio/DesafioCard";

function mesAtual(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
function formatMesAno(p: string): string {
  if (!p) return "—";
  const [year, month] = p.split("-");
  const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${meses[parseInt(month, 10) - 1]} / ${year}`;
}
function navegarMes(p: string, delta: number): string {
  const [year, month] = p.split("-").map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const fmtBRL = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

export default function Rank() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [periodo, setPeriodo] = useState<string>(mesAtual);

  const { closers, sdrs, isLoading } = useRankData(periodo);
  const config = useRankConfig();
  const queryClient = useQueryClient();

  // ─── Métricas (popover) ─────────────────────────────────────────────────────
  const [draft, setDraft] = useState<RankConfig>(config);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => { if (open) setDraft(config); }, [open, config]);
  useEffect(() => {
    if (!salvo) return;
    const t = setTimeout(() => setSalvo(false), 2000);
    return () => clearTimeout(t);
  }, [salvo]);

  function toggleCloser(k: CloserMetricKey) {
    setDraft((p) => ({ ...p, closer: p.closer.includes(k) ? p.closer.filter(x => x !== k) : [...p.closer, k] }));
  }
  function toggleSDR(k: SDRMetricKey) {
    setDraft((p) => ({ ...p, sdr: p.sdr.includes(k) ? p.sdr.filter(x => x !== k) : [...p.sdr, k] }));
  }
  async function handleSave() {
    setSalvando(true);
    try {
      await writeRankConfig(draft);
      queryClient.invalidateQueries({ queryKey: ["rank_config"] });
      setSalvo(true);
      setOpen(false);
    } finally {
      setSalvando(false);
    }
  }

  // ─── Desafios ────────────────────────────────────────────────────────────────
  const desafios = useDesafios(periodo);
  const desafiosAtivos = useMemo(() => desafios.filter((d) => d.ativo), [desafios]);
  const { filters } = useDashboardFilters();
  const { data: negocios } = useNegocios(filters);
  const { isCloserAprovado, isSDRAprovado } = useTeamApproval();

  // Faturamentos do mês selecionado (mesma regra do Dashboard)
  const faturamentos = useMemo(() => {
    if (!negocios) return { global: 0, comercial: 0, vendasGlobal: 0, vendasComercial: 0 };
    const PIPELINES_COMERCIAIS = new Set(["comercial 1 - se tu for eu vou", "comercial"]);
    const isComercial = (n: typeof negocios[number]) => PIPELINES_COMERCIAIS.has((n.pipeline || "").toLowerCase());
    const vendasGlobalArr = dedupVendas(negocios.filter((n) => inMonth(n.data_venda, periodo) && isCloserAprovado(n.responsavel_reuniao)));
    const vendasComercialArr = negocios.filter((n) => isComercial(n) && inMonth(n.data_venda, periodo) && isCloserAprovado(n.responsavel_reuniao));
    return {
      global: vendasGlobalArr.reduce((s, n) => s + (n.total || 0), 0),
      comercial: vendasComercialArr.reduce((s, n) => s + (n.total || 0), 0),
      vendasGlobal: vendasGlobalArr.length,
      vendasComercial: vendasComercialArr.length,
    };
  }, [negocios, periodo, isCloserAprovado]);

  const rankings = useMemo(() => {
    const m = new Map<string, DesafioRankRow[]>();
    if (!negocios) return m;
    for (const d of desafiosAtivos) {
      const filtro = d.alvo === "closer" ? isCloserAprovado : isSDRAprovado;
      m.set(d.id, calcDesafioRanking(d, negocios, filtro));
    }
    return m;
  }, [desafiosAtivos, negocios, isCloserAprovado, isSDRAprovado]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDesafio, setEditingDesafio] = useState<Desafio | null>(null);

  function handleNovoDesafio() {
    setEditingDesafio(null);
    setEditorOpen(true);
  }
  function handleEditDesafio(d: Desafio) {
    setEditingDesafio(d);
    setEditorOpen(true);
  }

  const totalCloser = closers.length;
  const totalSDR = sdrs.length;
  const isAtual = periodo === mesAtual();

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={cn("flex-1 transition-all duration-300 p-5 md:p-6 space-y-6 overflow-x-hidden", sidebarCollapsed ? "ml-16" : "ml-56")}>

        {/* ── Header ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30">
              <Trophy className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="eyebrow">Ranking mensal</div>
              <h1 className="mt-0.5 font-display text-2xl tracking-tight text-foreground md:text-[1.75rem]">
                Rank <span className="serif-italic text-brand-lime">& Desafios</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 overflow-hidden rounded-2xl border border-border/15 bg-card/60 backdrop-blur-xl px-2 py-1.5">
              <button onClick={() => setPeriodo(navegarMes(periodo, -1))} className="rounded p-0.5 text-muted-foreground/70 hover:bg-accent hover:text-foreground transition-colors">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[120px] text-center text-xs font-medium text-foreground">
                {formatMesAno(periodo)}
                {isAtual && <span className="ml-1.5 rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary">Atual</span>}
              </span>
              <button onClick={() => setPeriodo(navegarMes(periodo, 1))} className="rounded p-0.5 text-muted-foreground/70 hover:bg-accent hover:text-foreground transition-colors">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {salvo && <span className="flex items-center gap-1 text-xs text-success font-semibold"><CheckCircle2 className="h-3.5 w-3.5" /> Salvo!</span>}

            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <button className="flex items-center gap-1.5 rounded-xl border border-border/30 px-3 py-1.5 text-xs text-muted-foreground/70 hover:bg-accent hover:text-foreground transition-colors">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Métricas
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[420px] p-0">
                <div className="space-y-4 p-4">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Métricas que entram no Score</h3>
                    <p className="text-[11px] text-muted-foreground/70">As selecionadas viram a média ponderada do ranking. Sem meta cadastrada, são ignoradas.</p>
                  </div>
                  <section>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-green-500"><Award className="h-3 w-3 text-white" /></div>
                      <h4 className="text-xs font-bold text-foreground">Closers</h4>
                      <span className="ml-auto text-[10px] text-muted-foreground/60">{draft.closer.length}/{ALL_CLOSER_METRICS.length}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {ALL_CLOSER_METRICS.map((m) => {
                        const checked = draft.closer.includes(m.key);
                        return (
                          <label key={m.key} className={cn(
                            "group flex items-start gap-2.5 rounded-lg border px-2.5 py-2 cursor-pointer transition-colors",
                            checked ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/15 bg-card/50 hover:border-border/40 hover:bg-accent/20"
                          )}>
                            <input type="checkbox" checked={checked} onChange={() => toggleCloser(m.key)} className="mt-0.5 h-4 w-4 cursor-pointer accent-emerald-500" />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                {m.label}
                                {m.invert && <span className="rounded-full bg-amber-500/20 px-1.5 py-0 text-[8px] font-bold uppercase tracking-widest text-amber-400">invertido</span>}
                              </p>
                              <p className="text-[10px] text-muted-foreground/60">{m.hint}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                  <section>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 to-indigo-600"><Users className="h-3 w-3 text-white" /></div>
                      <h4 className="text-xs font-bold text-foreground">SDRs</h4>
                      <span className="ml-auto text-[10px] text-muted-foreground/60">{draft.sdr.length}/{ALL_SDR_METRICS.length}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {ALL_SDR_METRICS.map((m) => {
                        const checked = draft.sdr.includes(m.key);
                        return (
                          <label key={m.key} className={cn(
                            "group flex items-start gap-2.5 rounded-lg border px-2.5 py-2 cursor-pointer transition-colors",
                            checked ? "border-blue-500/30 bg-blue-500/5" : "border-border/15 bg-card/50 hover:border-border/40 hover:bg-accent/20"
                          )}>
                            <input type="checkbox" checked={checked} onChange={() => toggleSDR(m.key)} className="mt-0.5 h-4 w-4 cursor-pointer accent-blue-500" />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                {m.label}
                                {m.invert && <span className="rounded-full bg-amber-500/20 px-1.5 py-0 text-[8px] font-bold uppercase tracking-widest text-amber-400">invertido</span>}
                              </p>
                              <p className="text-[10px] text-muted-foreground/60">{m.hint}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                  <div className="flex items-center justify-end gap-2 border-t border-border/20 pt-3">
                    <button onClick={() => setOpen(false)} className="rounded-xl border border-border/20 px-3 py-1.5 text-xs text-muted-foreground/70 hover:bg-accent transition-colors">Cancelar</button>
                    <button onClick={handleSave} disabled={salvando} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-amber-500/30 hover:opacity-90 disabled:opacity-60 transition-opacity">
                      <Save className="h-3.5 w-3.5" /> {salvando ? "Salvando…" : "Salvar"}
                    </button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Novo Desafio */}
            <button onClick={handleNovoDesafio}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-amber-500/30 hover:opacity-90 transition-opacity">
              <Plus className="h-3.5 w-3.5" /> Novo Desafio
            </button>
          </div>
        </div>

        {/* ── Faturamentos do mês ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/15 bg-gradient-to-br from-emerald-500/10 via-card/40 to-card/40 backdrop-blur-xl p-5 shadow-lg">
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
            <div className="relative flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-500 shadow-md shadow-emerald-500/30">
                    <DollarSign className="h-3.5 w-3.5 text-white" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Faturamento Global</span>
                </div>
                <p className="mt-2 text-3xl font-black text-foreground tabular-nums">
                  {fmtBRL(faturamentos.global)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                  {faturamentos.vendasGlobal} venda{faturamentos.vendasGlobal === 1 ? "" : "s"} no mês — todos os pipelines
                </p>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-border/15 bg-gradient-to-br from-blue-500/10 via-card/40 to-card/40 backdrop-blur-xl p-5 shadow-lg">
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
            <div className="relative flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/30">
                    <Briefcase className="h-3.5 w-3.5 text-white" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Faturamento Comercial</span>
                </div>
                <p className="mt-2 text-3xl font-black text-foreground tabular-nums">
                  {fmtBRL(faturamentos.comercial)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                  {faturamentos.vendasComercial} venda{faturamentos.vendasComercial === 1 ? "" : "s"} — só pipeline Comercial
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Closers + SDRs lado a lado ── */}
        {isLoading ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="space-y-3 rounded-2xl border border-border/15 bg-card/40 backdrop-blur-xl p-4 md:p-5">
              <div className="flex items-center gap-2 border-b border-border/20 pb-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-500 shadow-md shadow-emerald-500/30">
                  <Award className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-sm font-bold text-foreground">Closers</h2>
                  <p className="text-[10px] text-muted-foreground/60">Ranking de vendedores</p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-black text-emerald-400">{totalCloser}</span>
              </div>
              <RankPodio closers={closers} sdrs={sdrs} variant="closer" />
            </section>
            <section className="space-y-3 rounded-2xl border border-border/15 bg-card/40 backdrop-blur-xl p-4 md:p-5">
              <div className="flex items-center gap-2 border-b border-border/20 pb-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/30">
                  <Users className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-sm font-bold text-foreground">SDRs</h2>
                  <p className="text-[10px] text-muted-foreground/60">Ranking de pré-vendas</p>
                </div>
                <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-black text-blue-400">{totalSDR}</span>
              </div>
              <RankPodio closers={closers} sdrs={sdrs} variant="sdr" />
            </section>
          </div>
        )}

        {/* ── DESAFIOS (só aparece se houver pelo menos 1 ativo) ── */}
        {desafiosAtivos.length > 0 && (
          <section id="desafios-section" className="space-y-4 pt-2 scroll-mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/20 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-500 to-pink-500 shadow-md shadow-fuchsia-500/30">
                  <Swords className="h-3.5 w-3.5 text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">Desafios</h2>
                  <p className="text-[10px] text-muted-foreground/60">{desafiosAtivos.length} ativo{desafiosAtivos.length === 1 ? "" : "s"} — ranking calculado dentro do intervalo</p>
                </div>
              </div>
            </div>

            <DesafioCard periodo={periodo} desafios={desafiosAtivos} rankings={rankings} onEdit={handleEditDesafio} onCreate={handleNovoDesafio} />

            {/* Lista de pausados (chips clicáveis) */}
            {desafios.length > desafiosAtivos.length && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/10">
                <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Pausados:</span>
                {desafios.filter((d) => !d.ativo).map((d) => (
                  <button key={d.id} onClick={() => handleEditDesafio(d)}
                    className="flex items-center gap-1.5 rounded-full border border-border/20 bg-card/60 px-2 py-1 text-[10px] hover:bg-accent/30 transition-colors">
                    <span>{d.emoji}</span>
                    <span className="font-semibold text-foreground/80">{d.titulo || "Sem título"}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Modal de edição/criação de desafio */}
        <DesafioEditor periodo={periodo} desafio={editingDesafio} open={editorOpen} onOpenChange={setEditorOpen} />
      </main>
    </div>
  );
}
