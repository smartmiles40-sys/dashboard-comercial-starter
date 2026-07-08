import { useState, useMemo } from "react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { useNegocios } from "@/hooks/useNegocios";
import { useRealtimeNegocios } from "@/hooks/useRealtimeNegocios";
import { useRealtimeTabelas } from "@/hooks/useRealtimeTabelas";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import { useManualInvestimento } from "@/hooks/useManualInvestimento";
import { useInvestimentoHistorico } from "@/hooks/useInvestimentoHistorico";
import { useMarketingStats } from "@/hooks/useMarketingStats";
import { useMetaAds } from "@/hooks/useMetaAds";
import { MarketingFunnel } from "@/components/dashboard/MarketingFunnel";
import { MarketingFlowStrip } from "@/components/dashboard/MarketingFlowStrip";
import { MarketingPerformance } from "@/components/dashboard/MarketingPerformance";
import { MarketingMetas } from "@/components/dashboard/MarketingMetas";
import { MarketingTrend } from "@/components/dashboard/MarketingTrend";
import { OrigemComparativo } from "@/components/dashboard/OrigemComparativo";
import { RoasExpedicao } from "@/components/dashboard/RoasExpedicao";
import { MetaPanel } from "@/components/dashboard/MetaPanel";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Delta } from "@/components/dashboard/Delta";
import { StageDetailModal, type StageKey } from "@/components/dashboard/StageDetailModal";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Megaphone, Users, CheckCircle2, ListFilter, ShoppingCart, TrendingUp } from "lucide-react";
import { ORIGEM_TOKENS } from "@/lib/leadOrigem";
import { prevMesAno } from "@/lib/dateUtils";
import type { SplitOrigem, OrigemFiltro, AgenciaTrafego } from "@/hooks/useMarketingStats";

const MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function buildMeses(year: number) {
  return Array.from({ length: 12 }, (_, m) => ({
    value: `${year}-${String(m + 1).padStart(2, "0")}`,
    label: `${MESES_PT[m]} ${year}`,
  }));
}

// ─── KPI de etapa com split tráfego/orgânico ────────────────────────────────────

function StageKPI({
  label, split, prev, icon: Icon, gradient, delay, onClick,
}: {
  label: string;
  split: SplitOrigem;
  prev?: SplitOrigem;
  icon: React.ElementType;
  gradient: string;
  delay: number;
  onClick?: () => void;
}) {
  const total = split.total || 1;
  const trafPct = (split.trafego / total) * 100;
  return (
    <button
      type="button"
      onClick={onClick}
      className="group animate-fade-in-up w-full text-left rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-border/30 hover:bg-accent/15"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">{label}</span>
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm transition-transform group-hover:scale-110", gradient)}>
          <Icon className="h-3.5 w-3.5 text-white" />
        </div>
      </div>
      <div className="mt-2.5 flex items-baseline gap-2">
        <p className="text-3xl font-extrabold tabular-nums leading-none text-foreground">{split.total}</p>
        <Delta atual={split.total} anterior={prev?.total} sufixo="vs. mês ant." />
      </div>
      {/* split bar */}
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-accent/25">
        <div className={cn("bg-gradient-to-r", ORIGEM_TOKENS.trafego.gradient)} style={{ width: `${trafPct}%` }} />
        <div className={cn("bg-gradient-to-r", ORIGEM_TOKENS.organico.gradient)} style={{ width: `${100 - trafPct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-semibold">
        <span className={ORIGEM_TOKENS.trafego.text}>Tráfego {split.trafego}</span>
        <span className={ORIGEM_TOKENS.organico.text}>Orgânico {split.organico}</span>
      </div>
      <p className="mt-2 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/35 opacity-0 transition-opacity group-hover:opacity-100">
        Clique para ver a lista
      </p>
    </button>
  );
}

const STAGE_LABEL: Record<StageKey, string> = {
  leads: "Leads", mqls: "MQL", sqls: "SQL", vendas: "Vendas",
};

// ─── Separador de origem: Tudo · Tráfego · Orgânico ──────────────────────────────

const ORIGEM_OPTS: { key: OrigemFiltro; label: string; dot?: string }[] = [
  { key: "todos",    label: "Tudo" },
  { key: "trafego",  label: "Tráfego",  dot: ORIGEM_TOKENS.trafego.hex },
  { key: "organico", label: "Orgânico", dot: ORIGEM_TOKENS.organico.hex },
];

function OrigemToggle({ value, onChange }: { value: OrigemFiltro; onChange: (v: OrigemFiltro) => void }) {
  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-border/20 bg-accent/20 p-0.5">
      {ORIGEM_OPTS.map((o) => {
        const active = value === o.key;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200",
              active
                ? "bg-card text-foreground shadow-sm ring-1 ring-border/30"
                : "text-muted-foreground/60 hover:text-foreground",
            )}
          >
            {o.dot && <span className="h-2 w-2 rounded-full" style={{ background: o.dot }} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Sub-recorte do tráfego por agência de mídia (V4 / STFV) ────────────────────
// Só aparece com "Tráfego" ativo e mês ≥ jul/2026 (quando o utm_content passou a
// marcar a agência). "Ambas" = V4 + STFV juntas.

const AGENCIA_OPTS: { key: AgenciaTrafego; label: string; dot?: string }[] = [
  { key: "ambas", label: "Ambas" },
  { key: "v4",    label: "V4",    dot: "#a78bfa" },
  { key: "stfv",  label: "STFV",  dot: "#D7F264" },
];

function AgenciaToggle({ value, onChange }: { value: AgenciaTrafego; onChange: (v: AgenciaTrafego) => void }) {
  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-border/20 bg-accent/20 p-0.5">
      {AGENCIA_OPTS.map((o) => {
        const active = value === o.key;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200",
              active
                ? "bg-card text-foreground shadow-sm ring-1 ring-border/30"
                : "text-muted-foreground/60 hover:text-foreground",
            )}
          >
            {o.dot && <span className="h-2 w-2 rounded-full" style={{ background: o.dot }} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default function Marketing() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [stage, setStage] = useState<StageKey | null>(null);
  const [origemFiltro, setOrigemFiltro] = useState<OrigemFiltro>("todos");
  const [agencia, setAgencia] = useState<AgenciaTrafego>("ambas");
  const { filters, updateFilter } = useDashboardFilters();
  useRealtimeNegocios();
  useRealtimeTabelas();
  const { data: negocios, isLoading } = useNegocios();
  const { value: investimento, set: setInvestimento } = useManualInvestimento(filters.mes_ano ?? "");
  const { data: metaData } = useMetaAds(filters.mes_ano);

  // Investimento: automático do Meta Ads (soma do gasto do mês); o valor manual,
  // quando preenchido, sobrescreve. Limpar o campo manual volta ao automático.
  // No recorte orgânico não há custo de mídia, então zeramos o investimento.
  const metaGasto = metaData?.verba?.investidoMes ?? null;
  const investimentoBase = investimento ?? metaGasto;
  const investimentoEfetivo = origemFiltro === "organico" ? null : investimentoBase;
  const investimentoAuto = origemFiltro !== "organico" && investimento == null && metaGasto != null;

  // Sub-recorte de agência: só com Tráfego ativo e mês ≥ jul/2026 (quando o
  // utm_content passou a marcar V4/STFV). Fora disso, sem recorte (tráfego inteiro).
  const mostrarAgencia = origemFiltro === "trafego" && (filters.mes_ano ?? "") >= "2026-07";
  const agenciaEfetiva = mostrarAgencia ? agencia : null;

  const stats = useMarketingStats(negocios, filters.mes_ano, investimentoEfetivo, origemFiltro, agenciaEfetiva);

  // Mês anterior — base para os deltas
  const mesAnterior = useMemo(() => (filters.mes_ano ? prevMesAno(filters.mes_ano) : undefined), [filters.mes_ano]);
  const { value: investimentoAnterior } = useManualInvestimento(mesAnterior ?? "");
  const { data: metaPrev } = useMetaAds(mesAnterior);
  const investimentoAnteriorBase = investimentoAnterior ?? metaPrev?.verba?.investidoMes ?? null;
  const investimentoAnteriorEfetivo = origemFiltro === "organico" ? null : investimentoAnteriorBase;
  const statsPrev = useMarketingStats(negocios, mesAnterior, investimentoAnteriorEfetivo, origemFiltro, agenciaEfetiva);

  // Histórico de investimento para a linha de CPL na tendência
  const { data: investimentoHistorico = {} } = useInvestimentoHistorico();

  const anoSelecionado = useMemo(() => Number(filters.mes_ano?.slice(0, 4)) || new Date().getUTCFullYear(), [filters.mes_ano]);
  const mesOptions = useMemo(() => buildMeses(anoSelecionado), [anoSelecionado]);
  const anoOptions = useMemo(() => {
    const c = new Date().getUTCFullYear();
    return [c - 1, c, c + 1];
  }, []);

  const rankingMax = Math.max(1, ...(stats?.rankingFonte.map((r) => r.leads) ?? [1]));

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={cn("flex-1 transition-all duration-300 p-5 md:p-6 space-y-5 overflow-x-hidden", sidebarCollapsed ? "ml-16" : "ml-56")}>
        {/* Header + filtro de mês */}
        <PageHeader icon={Megaphone} eyebrow="Pipeline de Marketing" title="Aquisição" titleAccent="& Mídia">
          <OrigemToggle value={origemFiltro} onChange={setOrigemFiltro} />
          {mostrarAgencia && <AgenciaToggle value={agencia} onChange={setAgencia} />}
          <Select value={String(anoSelecionado)} onValueChange={(v) => {
            const mes = filters.mes_ano?.slice(5, 7) ?? String(new Date().getUTCMonth() + 1).padStart(2, "0");
            updateFilter("mes_ano", `${v}-${mes}`);
          }}>
            <SelectTrigger className="h-9 w-[100px] rounded-xl border-border/20 bg-accent/20 text-xs font-semibold"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-xl border-border/20 bg-card/95 backdrop-blur-xl">
              {anoOptions.map((y) => <SelectItem key={y} value={String(y)} className="text-xs font-semibold">{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.mes_ano ?? ""} onValueChange={(v) => updateFilter("mes_ano", v || undefined)}>
            <SelectTrigger className="h-9 w-[150px] rounded-xl border-border/20 bg-accent/20 text-xs font-semibold"><SelectValue placeholder="Mês" /></SelectTrigger>
            <SelectContent className="rounded-xl border-border/20 bg-card/95 backdrop-blur-xl">
              {mesOptions.map((o) => <SelectItem key={o.value} value={o.value} className="text-xs font-semibold">{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </PageHeader>

        {isLoading || !stats ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl opacity-20" />)}
            </div>
            <Skeleton className="h-72 rounded-2xl opacity-15" />
          </div>
        ) : (
          <>
            {/* Faixa-fluxo: Investimento total → CPL → Leads → Vendas */}
            <MarketingFlowStrip stats={stats} statsPrev={statsPrev} investimentoAuto={investimentoAuto} />

            {/* KPIs do funil com split */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StageKPI label="Leads"  split={stats.leads}  prev={statsPrev?.leads}  icon={Users}        gradient="from-rose-400 to-red-500"     delay={50}  onClick={() => setStage("leads")} />
              <StageKPI label="MQL"     split={stats.mqls}   prev={statsPrev?.mqls}   icon={CheckCircle2} gradient="from-amber-400 to-orange-500" delay={100} onClick={() => setStage("mqls")} />
              <StageKPI label="SQL"     split={stats.sqls}   prev={statsPrev?.sqls}   icon={ListFilter}   gradient="from-lime-400 to-emerald-500" delay={150} onClick={() => setStage("sqls")} />
              <StageKPI label="Vendas"  split={stats.vendas} prev={statsPrev?.vendas} icon={ShoppingCart} gradient="from-teal-400 to-emerald-600" delay={200} onClick={() => setStage("vendas")} />
            </div>

            {/* Funil + Performance por Origem */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 animate-fade-in-up" style={{ animationDelay: "250ms" }}>
              <MarketingFunnel stats={stats} onStageClick={setStage} />

              {/* Performance por Origem — colorido por tráfego/orgânico */}
              <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
                <div className="px-5 pt-5 pb-2">
                  <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
                    <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
                      <TrendingUp className="h-3 w-3 text-brand-teal" />
                    </div>
                    Performance por Origem
                  </h3>
                </div>
                <div className="px-5 pb-5 pt-3">
                  {!stats.rankingFonte.length ? (
                    <p className="py-8 text-center text-sm text-muted-foreground/40">Sem dados no mês</p>
                  ) : (
                    <div className="space-y-2.5">
                      {stats.rankingFonte.map((r) => (
                        <div key={r.nome} className="flex items-center gap-3">
                          <span className="w-32 shrink-0 truncate text-xs font-medium text-muted-foreground/75" title={r.nome}>{r.nome}</span>
                          <div className="h-5 flex-1 overflow-hidden rounded-md bg-accent/20">
                            <div
                              className={cn("flex h-full items-center justify-end rounded-md bg-gradient-to-r pr-2", ORIGEM_TOKENS[r.origem].gradient)}
                              style={{ width: `${Math.max((r.leads / rankingMax) * 100, 10)}%` }}
                            >
                              <span className="text-[10px] font-bold text-white tabular-nums">{r.leads}</span>
                            </div>
                          </div>
                          <span className={cn("w-16 shrink-0 text-right text-[9px] font-bold uppercase tracking-wider", ORIGEM_TOKENS[r.origem].text)}>
                            {r.origem === "trafego" ? "Tráfego" : "Orgânico"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Metas de Marketing + Tráfego × Orgânico */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 animate-fade-in-up" style={{ animationDelay: "275ms" }}>
              <MarketingMetas stats={stats} periodo={filters.mes_ano ?? ""} />
              <OrigemComparativo stats={stats} />
            </div>

            {/* Tendência 6 meses */}
            <div className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
              <MarketingTrend negocios={negocios} mesAno={filters.mes_ano} investimentoPorMes={investimentoHistorico} />
            </div>

            {/* Performance de mídia (saiu do Dashboard) */}
            <div className="animate-fade-in-up" style={{ animationDelay: "325ms" }}>
              <MarketingPerformance stats={stats} statsPrev={statsPrev} onSaveInvestimento={setInvestimento} investimentoAuto={investimentoAuto} />
            </div>

            {/* ROAS real por expedição — cruza gasto Meta × faturamento Bitrix */}
            <div className="animate-fade-in-up" style={{ animationDelay: "340ms" }}>
              <RoasExpedicao porExpedicao={metaData?.porExpedicao} negocios={negocios} mesAno={filters.mes_ano} />
            </div>

            {/* Meta Ads */}
            <div className="animate-fade-in-up" style={{ animationDelay: "360ms" }}>
              <MetaPanel data={metaData} />
            </div>
          </>
        )}
      </main>

      {/* Drill-down: lista de registros da etapa clicada */}
      {stats && stage && (
        <StageDetailModal
          open={!!stage}
          onClose={() => setStage(null)}
          stageKey={stage}
          label={STAGE_LABEL[stage]}
          registros={stats.records[stage]}
        />
      )}
    </div>
  );
}
