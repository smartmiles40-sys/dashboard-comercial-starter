import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { useNegocios } from "@/hooks/useNegocios";
import { useRealtimeNegocios } from "@/hooks/useRealtimeNegocios";
import { useRealtimeTabelas } from "@/hooks/useRealtimeTabelas";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { TopKPICard } from "@/components/dashboard/TopKPICard";
import { LeadsCard } from "@/components/dashboard/LeadsCard";
import { useManualLeads } from "@/hooks/useManualLeads";
import { useMetasMes, mesAtualKey } from "@/hooks/useMetasMes";
import { useTeamApproval } from "@/hooks/useTeamMembers";
import { VagasExpedicoes } from "@/components/dashboard/VagasExpedicoes";
import { ComparativoAnual } from "@/components/dashboard/ComparativoAnual";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DollarSign,
  ShoppingCart,
  CalendarCheck,
  Presentation,
  Receipt,
  Users,
  UserX,
  Pause,
  Play,
} from "lucide-react";
import { useAutoRotate } from "@/contexts/AutoRotateContext";
import { cn } from "@/lib/utils";
import { inMonth } from "@/lib/dateUtils";
import { isFunil, isComercial } from "@/lib/pipelines";
import { dedupVendas } from "@/lib/dedupVendas";
import { fraseAleatoria } from "@/lib/frases";
import { dataAgendamentoBase } from "@/lib/agendamentoBase";
import { reuniaoFoiRealizada, eNoShow } from "@/lib/reuniaoStatus";

function fmt(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function pct(num: number, den: number) {
  if (den === 0) return "0.0%";
  return ((num / den) * 100).toFixed(1) + "%";
}

// Override manual de reuniões realizadas por mês.
// Mantido como rede de segurança — adicionar entrada `"AAAA-MM": N` apenas
// quando a contagem do Supabase divergir e for necessário forçar um valor.
const REUNIOES_OVERRIDE: Record<string, number> = {};

function playVendaSound() {
  const audio = new Audio("/Excelent.mpeg");
  audio.play().catch(() => {});
}

function fireReuniaoConfetti() {
  const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
  const pink = { colors: ["#ec4899", "#f472b6", "#fb7185", "#fda4af", "#ffffff"] };

  const defaults = { startVelocity: 35, spread: 360, ticks: 120, zIndex: 9999 };
  confetti({ ...defaults, ...pink, particleCount: 120, origin: { x: randomInRange(0.1, 0.3), y: 0.5 } });
  confetti({ ...defaults, ...pink, particleCount: 120, origin: { x: randomInRange(0.7, 0.9), y: 0.5 } });
  setTimeout(() => confetti({ ...defaults, ...pink, particleCount: 100, origin: { x: 0.5, y: 0.4 }, scalar: 1.4 }), 150);
  setTimeout(() => confetti({ ...defaults, ...pink, particleCount: 80, origin: { x: randomInRange(0.2, 0.4), y: 0.6 } }), 300);
  setTimeout(() => confetti({ ...defaults, ...pink, particleCount: 80, origin: { x: randomInRange(0.6, 0.8), y: 0.6 } }), 450);

  const firework = (x: number, delay: number) => {
    setTimeout(() => {
      confetti({
        ...pink,
        particleCount: 80,
        angle: 90,
        spread: 55,
        startVelocity: 65,
        ticks: 200,
        origin: { x, y: 1 },
        gravity: 0.8,
        zIndex: 9999,
      });
    }, delay);
  };

  firework(0.2, 0);
  firework(0.5, 200);
  firework(0.8, 400);
  firework(0.35, 600);
  firework(0.65, 800);
}

function fireVendaConfetti() {
  const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
  const purple = { colors: ["#6366f1", "#818cf8", "#a78bfa", "#c4b5fd", "#ffffff"] };

  const defaults = { startVelocity: 35, spread: 360, ticks: 120, zIndex: 9999 };
  confetti({ ...defaults, particleCount: 120, origin: { x: randomInRange(0.1, 0.3), y: 0.5 } });
  confetti({ ...defaults, particleCount: 120, origin: { x: randomInRange(0.7, 0.9), y: 0.5 } });
  setTimeout(() => confetti({ ...defaults, particleCount: 100, origin: { x: 0.5, y: 0.4 }, scalar: 1.4 }), 150);
  setTimeout(() => confetti({ ...defaults, particleCount: 80, origin: { x: randomInRange(0.2, 0.4), y: 0.6 } }), 300);
  setTimeout(() => confetti({ ...defaults, particleCount: 80, origin: { x: randomInRange(0.6, 0.8), y: 0.6 } }), 450);

  const firework = (x: number, delay: number) => {
    setTimeout(() => {
      confetti({
        ...purple,
        particleCount: 80,
        angle: 90,
        spread: 55,
        startVelocity: 65,
        ticks: 200,
        origin: { x, y: 1 },
        gravity: 0.8,
        zIndex: 9999,
      });
    }, delay);
  };

  firework(0.2, 0);
  firework(0.5, 200);
  firework(0.8, 400);
  firework(0.35, 600);
  firework(0.65, 800);
}

export default function Index() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showVenda, setShowVenda] = useState(false);
  const [showReuniao, setShowReuniao] = useState(false);
  const vendaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reuniaoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { filters, updateFilter } = useDashboardFilters();
  const frase = useMemo(() => fraseAleatoria(), []);
  const { paused: rotatePaused, togglePause: toggleRotate } = useAutoRotate();

  // Relógio ao vivo + saudação pelo horário (toque humano no hero).
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const saudacao = agora.getHours() < 12 ? "Bom dia" : agora.getHours() < 18 ? "Boa tarde" : "Boa noite";
  const horaStr = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const dataStr = agora.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });

  const handleVenda = useCallback(() => {
    playVendaSound();
    fireVendaConfetti();
    setShowVenda(true);
    if (vendaTimer.current) clearTimeout(vendaTimer.current);
    vendaTimer.current = setTimeout(() => setShowVenda(false), 3000);
  }, []);

  const handleReuniao = useCallback(() => {
    new Audio("/fogos.mp3").play().catch(() => {});
    fireReuniaoConfetti();
    setShowReuniao(true);
    if (reuniaoTimer.current) clearTimeout(reuniaoTimer.current);
    reuniaoTimer.current = setTimeout(() => setShowReuniao(false), 3000);
  }, []);

  useEffect(() => () => {
    if (vendaTimer.current) clearTimeout(vendaTimer.current);
    if (reuniaoTimer.current) clearTimeout(reuniaoTimer.current);
  }, []);

  useRealtimeNegocios(handleVenda, handleReuniao);
  useRealtimeTabelas();
  const { data: negocios, isLoading } = useNegocios(filters);
  const { value: leadsManual, set: setLeadsManual } = useManualLeads(filters.mes_ano);
  const metas = useMetasMes(mesAtualKey());
  const { isCloserAprovado, isSDRAprovado } = useTeamApproval();

  const stats = useMemo(() => {
    if (!negocios) return null;

    const mesAno = filters.mes_ano;

    // LEADS: contados no funil completo = Comercial 1 + Pré-Vendas (onde a
    // pré-venda registra a entrada do lead). Ver src/lib/pipelines.ts.
    // VENDAS/REUNIÕES/FATURAMENTO COMERCIAL: pipeline-mãe (Comercial 1), onde o
    // funil de fato avança. (A Pré-Vendas só tem data_inicio, então isto não
    // duplica nada.) "Vendas Realizadas" entra apenas no Faturamento Global.
    const leadsDoMes     = negocios.filter((n) => isFunil(n) && inMonth(n.data_inicio || n.created_at, mesAno));
    const leadsSupabase  = leadsDoMes.length;
    const totalLeads     = leadsManual ?? leadsSupabase;

    // Faturamento Global: todas as vendas, independente do pipeline (inclui Vendas Realizadas).
    // Dedup: venda "Vendas Realizadas" que coincide (nome + data) com uma do Comercial é descartada.
    // Filtros de aprovação: faturamento/vendas/reuniões só contam se o Closer estiver aprovado;
    // agendamentos só se o SDR estiver aprovado.
    const vendasGlobalArr    = dedupVendas(negocios.filter((n) => inMonth(n.data_venda, mesAno) && isCloserAprovado(n.responsavel_reuniao)));
    const faturamentoGlobal  = vendasGlobalArr.reduce((s, n) => s + (n.total || 0), 0);
    const vendasGlobal       = vendasGlobalArr.length;

    const comerciais         = negocios.filter(isComercial);
    const negVendas          = comerciais.filter((n) => inMonth(n.data_venda, mesAno) && isCloserAprovado(n.responsavel_reuniao));
    const faturamento        = negVendas.reduce((s, n) => s + (n.total || 0), 0);
    const vendas             = negVendas.length;
    const ticketMedio        = vendas > 0 ? faturamento / vendas : 0;
    const agendamentos       = comerciais.filter((n) => inMonth(dataAgendamentoBase(n, mesAno), mesAno) && isSDRAprovado(n.sdr)).length;
    const reunioesRealizadasCalc = comerciais.filter((n) => inMonth(n.data_reuniao_realizada, mesAno) && reuniaoFoiRealizada(n) && isCloserAprovado(n.responsavel_reuniao)).length;
    const reunioesRealizadas = REUNIOES_OVERRIDE[mesAno] ?? reunioesRealizadasCalc;
    const noShows            = comerciais.filter((n) => (inMonth(n.data_noshow, mesAno) || (eNoShow(n) && inMonth(n.data_reuniao_realizada, mesAno))) && isCloserAprovado(n.responsavel_reuniao)).length;
    const showUps            = comerciais.filter((n) => inMonth(n.data_reuniao_realizada, mesAno) && reuniaoFoiRealizada(n) && isCloserAprovado(n.responsavel_reuniao)).length;

    // Performance de mídia (investimento, CPL, ROAS) e Performance por Origem
    // migraram para o pipeline de Marketing (/marketing).

    return {
      faturamentoGlobal, vendasGlobal, faturamento, vendas, agendamentos, reunioesRealizadas,
      ticketMedio, totalLeads, leadsSupabase,
      noShows, showUps,
    };
  }, [negocios, leadsManual, filters.mes_ano, isCloserAprovado, isSDRAprovado]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-background">
        <div className="w-56 border-r border-border/10 bg-card/30 backdrop-blur-xl" />
        <div className="flex-1 p-6 space-y-5">
          <Skeleton className="h-11 w-full rounded-2xl opacity-30" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl opacity-20" style={{ animationDelay: `${i * 100}ms` }} />)}
          </div>
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl opacity-20" style={{ animationDelay: `${(i + 4) * 100}ms` }} />)}
          </div>
          <Skeleton className="h-80 rounded-2xl opacity-15" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Overlay VENDA */}
      {showVenda && (
        <div
          className="fixed inset-0 flex items-center justify-center z-[99999] pointer-events-none"
          style={{ animation: "vendaFade 3s ease forwards" }}
        >
          <span
            style={{
              fontSize: "clamp(5rem, 20vw, 14rem)",
              fontWeight: 900,
              letterSpacing: "0.05em",
              color: "transparent",
              WebkitTextStroke: "4px #818cf8",
              textShadow: "0 0 60px #6366f1, 0 0 120px #8b5cf6, 0 0 200px #a855f7",
              fontFamily: "'Outfit', system-ui, sans-serif",
              userSelect: "none",
              animation: "vendaPulse 0.4s ease infinite alternate",
            }}
          >
            VENDA!
          </span>
        </div>
      )}
      {/* Overlay REUNIÃO */}
      {showReuniao && (
        <div
          className="fixed inset-0 flex items-center justify-center z-[99999] pointer-events-none"
          style={{ animation: "vendaFade 3s ease forwards" }}
        >
          <span
            style={{
              fontSize: "clamp(3.5rem, 16vw, 11rem)",
              fontWeight: 900,
              letterSpacing: "0.05em",
              color: "transparent",
              WebkitTextStroke: "4px #f472b6",
              textShadow: "0 0 60px #ec4899, 0 0 120px #db2777, 0 0 200px #f472b6",
              fontFamily: "'Outfit', system-ui, sans-serif",
              userSelect: "none",
              animation: "reuniaoPulse 0.4s ease infinite alternate",
            }}
          >
            Reunião!
          </span>
        </div>
      )}
      <style>{`
        @keyframes vendaFade {
          0%   { opacity: 0; transform: scale(0.5) rotate(-2deg); }
          12%  { opacity: 1; transform: scale(1.1) rotate(0deg); }
          80%  { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.15); }
        }
        @keyframes vendaPulse {
          from { text-shadow: 0 0 40px #6366f1, 0 0 80px #8b5cf6; }
          to   { text-shadow: 0 0 80px #6366f1, 0 0 160px #a855f7, 0 0 40px #ffffff66; }
        }
        @keyframes reuniaoPulse {
          from { text-shadow: 0 0 40px #ec4899, 0 0 80px #db2777; }
          to   { text-shadow: 0 0 80px #ec4899, 0 0 160px #f472b6, 0 0 40px #ffffff66; }
        }
      `}</style>
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main
        className={cn(
          "flex-1 transition-all duration-300 p-5 md:p-6 space-y-5 overflow-x-hidden",
          sidebarCollapsed ? "ml-16" : "ml-56"
        )}
      >
        {/* Filter Bar */}
        <div className="animate-fade-in-up">
          <FilterBar
            filters={filters}
            onFilterChange={updateFilter}
            onVendaClick={handleVenda}
            onReuniaoClick={handleReuniao}
          />
        </div>

        <section className="animate-fade-in-up relative overflow-hidden rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5">
          {/* Aurora viva atrás do título */}
          <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-[28rem] rounded-full bg-gradient-to-tr from-brand-lime/15 via-brand-teal-soft/10 to-transparent blur-3xl animate-aurora" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="hidden h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-teal ring-1 ring-brand-lime/30 shadow-lg shadow-brand-lime/15 sm:flex">
                <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="eyebrow">{saudacao} · Operação comercial</div>
                <h1 className="mt-0.5 font-display text-2xl tracking-tight text-foreground md:text-[1.75rem]">
                  Painel <span className="serif-italic text-shine">Se Tu For, Eu Vou!</span>
                </h1>
                <p className="mt-1 max-w-2xl text-sm font-medium italic text-muted-foreground/65">
                  "{frase.texto}"
                  {frase.autor !== "Anonymous" && (
                    <span className="ml-1.5 not-italic font-semibold text-muted-foreground/45">— {frase.autor}</span>
                  )}
                </p>
              </div>
            </div>

            {/* Relógio ao vivo */}
            <div className="hidden flex-col items-end sm:flex">
              <span className="font-display text-3xl font-semibold tabular-nums leading-none text-foreground">{horaStr}</span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">{dataStr}</span>
            </div>

            <button
              onClick={toggleRotate}
              aria-pressed={rotatePaused}
              title={rotatePaused
                ? "Auto-rotação pausada — clique para retomar (Dashboard → Marketing → Rank → Desafios, 25s cada)"
                : "Auto-rotação ativa — Dashboard → Marketing → Rank → Desafios, 25s cada"}
              className={cn(
                "group flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all duration-300",
                rotatePaused
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
              )}
            >
              <span className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full",
                rotatePaused
                  ? "bg-amber-500/25 text-amber-200"
                  : "bg-emerald-500/25 text-emerald-200",
              )}>
                {rotatePaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              </span>
              <span className="flex flex-col items-start leading-tight">
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">
                  Auto-rotação
                </span>
                <span>{rotatePaused ? "Pausada" : "25s · Dash ↔ Mkt ↔ Rank"}</span>
              </span>
              {!rotatePaused && (
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_currentColor] animate-pulse" />
              )}
            </button>
          </div>
        </section>

        {/* KPIs — Linha 1: RESULTADO */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="animate-fade-in-up" style={{ animationDelay: "50ms" }}>
            <TopKPICard
              label="Faturamento Global"
              value={stats ? fmt(stats.faturamentoGlobal) : "—"}
              sub={`${stats?.vendasGlobal || 0} vendas totais`}
              icon={DollarSign}
              accent="bg-success"
              sparkColor="#22c55e"
              realizado={stats?.faturamentoGlobal}
              meta={metas.faturamento || undefined}
              fmtMeta={fmt}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "100ms" }}>
            <TopKPICard
              label="Faturamento Comercial"
              value={stats ? fmt(stats.faturamento) : "—"}
              sub={`${stats?.vendas || 0} vendas comerciais`}
              icon={DollarSign}
              accent="bg-emerald-500"
              sparkColor="#10b981"
              realizado={stats?.faturamento}
              meta={metas.faturamentoComercial || undefined}
              fmtMeta={fmt}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "150ms" }}>
            <TopKPICard
              label="Vendas"
              value={String(stats?.vendas || 0)}
              sub={stats ? fmt(stats.ticketMedio) + " ticket médio" : undefined}
              icon={ShoppingCart}
              accent="bg-amber-500"
              sparkColor="#f59e0b"
              realizado={stats?.vendas}
              meta={metas.vendas || undefined}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "200ms" }}>
            <TopKPICard
              label="Ticket Médio"
              value={stats ? fmt(stats.ticketMedio) : "—"}
              icon={Receipt}
              accent="bg-primary"
              sparkColor="#6366f1"
              realizado={stats?.ticketMedio}
              meta={metas.ticketMedio || undefined}
              fmtMeta={fmt}
            />
          </div>
        </div>

        {/* KPIs — Linha 2: FUNIL */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="animate-fade-in-up" style={{ animationDelay: "250ms" }}>
            <LeadsCard
              manualValue={leadsManual}
              supabaseValue={stats?.leadsSupabase || 0}
              onSave={setLeadsManual}
              meta={metas.leads || undefined}
              readOnly={false}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
            <TopKPICard
              label="Agendamentos"
              value={String(stats?.agendamentos || 0)}
              icon={CalendarCheck}
              accent="bg-sky-500"
              sparkColor="#0ea5e9"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "350ms" }}>
            <TopKPICard
              label="Reuniões Realizadas"
              value={String(stats?.reunioesRealizadas || 0)}
              sub={stats ? `${pct(stats.reunioesRealizadas, stats.reunioesRealizadas + stats.noShows)} show-up` : undefined}
              icon={Presentation}
              accent="bg-violet-500"
              sparkColor="#8b5cf6"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "400ms" }}>
            <TopKPICard
              label="No-Show"
              value={String(stats?.noShows || 0)}
              sub={stats ? `${pct(stats.noShows, stats.reunioesRealizadas + stats.noShows)} de conversão` : undefined}
              icon={UserX}
              accent="bg-destructive"
              sparkColor="#ef4444"
            />
          </div>
        </div>

        {/* Meta x Realizado + Vagas das Expedições */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 animate-fade-in-up" style={{ animationDelay: "500ms" }}>
          {/* Meta x Realizado */}
          <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
            <div className="px-5 pt-5 pb-3">
              <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
                <div className="h-2 w-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 animate-pulse-glow" />
                Meta x Realizado — Mês Atual
              </h3>
            </div>
            <div className="px-5 pb-5 space-y-4">
              {metas.faturamento === 0 && metas.vendas === 0 && metas.leads === 0 ? (
                <p className="text-xs text-muted-foreground/60">Nenhuma meta definida. Configure em <span className="text-primary font-medium">Metas</span>.</p>
              ) : (
                [
                  { label: "Faturamento", real: stats?.faturamentoGlobal ?? 0, meta: metas.faturamento, fmt: (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v), gradient: "from-emerald-400 to-green-500" },
                  { label: "Fat. Comercial", real: stats?.faturamento ?? 0, meta: metas.faturamentoComercial, fmt: (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v), gradient: "from-teal-400 to-emerald-500" },
                  { label: "Vendas",      real: stats?.vendas ?? 0,       meta: metas.vendas,       fmt: (v: number) => String(v), gradient: "from-blue-400 to-indigo-500" },
                  { label: "Leads",       real: leadsManual ?? stats?.totalLeads ?? 0, meta: metas.leads, fmt: (v: number) => String(v), gradient: "from-cyan-400 to-blue-500" },
                  { label: "Reuniões",    real: stats?.reunioesRealizadas ?? 0, meta: metas.reunioes, fmt: (v: number) => String(v), gradient: "from-violet-400 to-purple-500" },
                ].filter(row => row.meta > 0).map(({ label, real, meta, fmt: f, gradient }) => {
                  const p = Math.min((real / meta) * 100, 100);
                  const over = real >= meta;
                  const barGrad = over ? "from-emerald-400 to-green-500" : p >= 70 ? "from-amber-400 to-yellow-500" : gradient;
                  return (
                    <div key={label} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground/60 font-medium">{label}</span>
                        <span className={cn("font-bold tabular-nums", over ? "text-emerald-400" : p >= 70 ? "text-amber-400" : "text-foreground")}>
                          {f(real)} <span className="font-normal text-muted-foreground/40">/ {f(meta)}</span>
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-accent/20 overflow-hidden progress-bar">
                        <div
                          className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out", barGrad)}
                          style={{ width: `${p}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Vagas das Expedições — confirmados automáticos pelas vendas */}
          <VagasExpedicoes negocios={negocios} />
        </div>

        {/* Comparativo Anual */}
        <div className="animate-fade-in-up" style={{ animationDelay: "550ms" }}>
          <ComparativoAnual negocios={negocios} />
        </div>

      </main>
    </div>
  );
}
