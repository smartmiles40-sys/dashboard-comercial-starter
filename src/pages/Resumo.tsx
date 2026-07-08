import { useState, useMemo } from "react";
import { useNegocios } from "@/hooks/useNegocios";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import { inMonth } from "@/lib/dateUtils";
import { dedupVendas } from "@/lib/dedupVendas";
import { dataAgendamentoBase } from "@/lib/agendamentoBase";
import { reuniaoFoiRealizada, eNoShow } from "@/lib/reuniaoStatus";
import { useManualLeads } from "@/hooks/useManualLeads";
import { useMetasMes } from "@/hooks/useMetasMes";
import { useMetasPessoais } from "@/hooks/useMetasPessoais";
import { useCurrentMonth } from "@/hooks/useCurrentMonth";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import {
  DollarSign, ShoppingCart, Users, Presentation,
  TrendingUp, Award, Target,
} from "lucide-react";
import { useHiddenPeople } from "@/hooks/useHiddenPeople";
import { useTeamApproval } from "@/hooks/useTeamMembers";

// ─── helpers ──────────────────────────────────────────────────────────────────
function fmt(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}

function pct(num: number, den: number) {
  if (den === 0) return "0.0%";
  return ((num / den) * 100).toFixed(1) + "%";
}

// ─── gradient map for icon backgrounds ───────────────────────────────────────
const ICON_GRADIENT: Record<string, string> = {
  "bg-success":    "from-emerald-400 to-teal-500",
  "bg-primary":    "from-brand-lime to-brand-lime-dark",
  "bg-blue-500":   "from-blue-400 to-indigo-500",
  "bg-violet-500": "from-violet-400 to-purple-500",
};

// ─── StatCard com barra de meta ───────────────────────────────────────────────
function StatCard({
  label, value, sub, icon: Icon, accent, metaPercent,
}: {
  label: string; value: string; sub?: string;
  icon: typeof DollarSign; accent: string;
  metaPercent?: number | null;
}) {
  const atingido = metaPercent != null && metaPercent >= 100;
  const gradient = ICON_GRADIENT[accent] ?? "from-gray-500 to-gray-600";
  // Glifo teal sobre o lime da marca (contraste); branco nos demais tons.
  const glyphColor = accent === "bg-primary" ? "text-brand-teal" : "text-white";
  return (
    <div className="rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl p-4 transition-all duration-500 hover:border-border/25 hover:shadow-2xl hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg", gradient)}>
          <Icon className={cn("h-4.5 w-4.5", glyphColor)} />
        </div>
      </div>
      {metaPercent != null && (
        <div className="mt-3 space-y-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-muted-foreground">Meta</span>
            <span className={cn("font-bold", atingido ? "text-success" : metaPercent >= 70 ? "text-yellow-500" : "text-destructive")}>
              {metaPercent.toFixed(0)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-accent/20 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500 progress-bar",
                atingido ? "bg-gradient-to-r from-emerald-400 to-green-500" : metaPercent >= 70 ? "bg-gradient-to-r from-amber-400 to-yellow-500" : accent,
              )}
              style={{ width: `${Math.min(metaPercent, 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Badge de posição ─────────────────────────────────────────────────────────
function PositionBadge({ pos }: { pos: number }) {
  if (pos === 1) return <span className="text-base">🥇</span>;
  if (pos === 2) return <span className="text-base">🥈</span>;
  if (pos === 3) return <span className="text-base">🥉</span>;
  return <span className="text-xs text-muted-foreground font-medium">{pos}</span>;
}

// ─── Barra de progresso inline ────────────────────────────────────────────────
function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const p = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="h-1.5 w-20 rounded-full bg-accent/20 overflow-hidden">
      <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${p}%` }} />
    </div>
  );
}

// ─── Badge de taxa ─────────────────────────────────────────────────────────────
function RateBadge({ value }: { value: string }) {
  const num = parseFloat(value);
  const good = num >= 25;
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold",
      good ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
    )}>
      {value}
    </span>
  );
}

// ─── Badge de % de meta (read-only) ──────────────────────────────────────────
function MetaPctBadge({ realizado, meta }: { realizado: number; meta: number }) {
  if (meta <= 0) return <span className="text-muted-foreground/40 text-xs">—</span>;
  const p = Math.min((realizado / meta) * 100, 999);
  const atingido = p >= 100;
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold",
        atingido ? "bg-success/10 text-success" : p >= 70 ? "bg-yellow-500/10 text-yellow-600" : "bg-destructive/10 text-destructive"
      )}>
        {p.toFixed(0)}%
      </span>
      <div className="h-1 w-14 rounded-full bg-accent/20 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", atingido ? "bg-success" : p >= 70 ? "bg-yellow-500" : "bg-destructive")}
          style={{ width: `${Math.min(p, 100)}%` }}
        />
      </div>
    </div>
  );
}

const COLORS = ["#D7F264", "#34d399", "#fbbf24", "#fb7185", "#a78bfa", "#22d3ee", "#fb923c"];

export default function Resumo() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const periodoAtual = useCurrentMonth();
  const { filters, updateFilter } = useDashboardFilters();
  const { data: negocios, isLoading } = useNegocios(filters);
  const { value: leadsManual } = useManualLeads(filters.mes_ano);
  const metasGlobais = useMetasMes(periodoAtual);
  const metasPessoais = useMetasPessoais(periodoAtual);
  const { hidden } = useHiddenPeople();
  const { isCloserAprovado, isSDRAprovado } = useTeamApproval();

  const stats = useMemo(() => {
    if (!negocios) return null;

    const mesAno = filters.mes_ano;

    // Pipelines que contam como comerciais — mesma regra do Dashboard (Index.tsx).
    // Pipeline "Vendas Realizadas" NÃO entra; só conta no Faturamento Global.
    const PIPELINES_COMERCIAIS = new Set([
      "comercial 1 - se tu for eu vou",
      "comercial",
    ]);
    const isComercial = (n: typeof negocios[number]) => PIPELINES_COMERCIAIS.has((n.pipeline || "").toLowerCase());

    // Cada métrica filtrada pela sua própria coluna de data
    // Dedup: venda "Vendas Realizadas" que coincide (nome + data) com uma do Comercial é descartada.
    const negVendas   = dedupVendas(negocios.filter((n) => inMonth(n.data_venda, mesAno) && isCloserAprovado(n.responsavel_reuniao)));
    const faturamento = negVendas.reduce((s, n) => s + (n.total || 0), 0);
    const totalVendas = negVendas.length;
    const ticketMedio = totalVendas > 0 ? faturamento / totalVendas : 0;
    const reunioes    = negocios.filter((n) => isComercial(n) && inMonth(n.data_reuniao_realizada, mesAno) && reuniaoFoiRealizada(n) && isCloserAprovado(n.responsavel_reuniao)).length;
    const mqls        = negocios.filter((n) => inMonth(n.data_mql, mesAno)).length;
    const sqls        = negocios.filter((n) => inMonth(n.data_sql, mesAno)).length;
    const totalLeads  = leadsManual ?? negocios.filter((n) => inMonth(n.created_at, mesAno)).length;

    // Por vendedor — cada coluna filtrada pelo seu próprio evento
    const porResponsavel = new Map<string, { faturamento: number; vendas: number; reunioes: number; noShow: number }>();
    negocios.forEach((n) => {
      const v = n.responsavel_reuniao;
      if (!v) return;
      const cur = porResponsavel.get(v) ?? { faturamento: 0, vendas: 0, reunioes: 0, noShow: 0 };
      porResponsavel.set(v, {
        faturamento: cur.faturamento + (inMonth(n.data_venda, mesAno) ? (n.total || 0) : 0),
        vendas:      cur.vendas      + (inMonth(n.data_venda, mesAno) ? 1 : 0),
        reunioes:    cur.reunioes    + (isComercial(n) && inMonth(n.data_reuniao_realizada, mesAno) && reuniaoFoiRealizada(n) ? 1 : 0),
        noShow:      cur.noShow      + (
          inMonth(n.data_noshow, mesAno) ||
          (eNoShow(n) && inMonth(n.data_reuniao_realizada, mesAno)) ? 1 : 0
        ),
      });
    });
    const rankingVendedor = [...porResponsavel.entries()]
      .map(([nome, d]) => ({
        nome, ...d,
        ticketMedio:   d.vendas > 0 ? d.faturamento / d.vendas : 0,
        taxaConversao: pct(d.vendas, d.reunioes),
      }))
      .filter((v) => (v.faturamento > 0 || v.vendas > 0 || v.reunioes > 0) && !hidden.vendedores.includes(v.nome) && isCloserAprovado(v.nome))
      .sort((a, b) => b.faturamento - a.faturamento);

    // Por SDR — agendamentos pela data_quando_agendou (mês da marcação SDR), faturamento pela data_venda
    const porSDR = new Map<string, { faturamento: number; agendamentos: number; reunioes: number; noShow: number }>();
    negocios.forEach((n) => {
      const s = n.sdr;
      if (!s) return;
      const cur = porSDR.get(s) ?? { faturamento: 0, agendamentos: 0, reunioes: 0, noShow: 0 };
      porSDR.set(s, {
        faturamento:  cur.faturamento  + (inMonth(n.data_venda, mesAno) ? (n.total || 0) : 0),
        agendamentos: cur.agendamentos + (isComercial(n) && inMonth(dataAgendamentoBase(n, mesAno), mesAno) ? 1 : 0),
        reunioes:     cur.reunioes     + (isComercial(n) && inMonth(n.data_reuniao_realizada, mesAno) && reuniaoFoiRealizada(n) ? 1 : 0),
        noShow:       cur.noShow       + (
          inMonth(n.data_noshow, mesAno) ||
          (eNoShow(n) && inMonth(n.data_reuniao_realizada, mesAno)) ? 1 : 0
        ),
      });
    });
    const rankingSDR = [...porSDR.entries()]
      .map(([nome, d]) => ({
        nome, ...d,
        ticketMedio: d.agendamentos > 0 ? d.faturamento / d.agendamentos : 0,
      }))
      .filter((s) => (s.agendamentos > 0 || s.reunioes > 0 || s.faturamento > 0) && !hidden.sdrs.includes(s.nome) && isSDRAprovado(s.nome))
      .sort((a, b) => b.agendamentos - a.agendamentos);

    return {
      faturamento, totalVendas, totalLeads, ticketMedio,
      reunioes, mqls, sqls,
      rankingVendedor, rankingSDR,
      taxaConversao: pct(totalVendas, totalLeads),
      taxaMql: pct(mqls, totalLeads),
    };
  }, [negocios, leadsManual, filters.mes_ano, hidden, isCloserAprovado, isSDRAprovado]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-background">
        <div className="w-56 border-r border-border/10 bg-card/60 backdrop-blur-xl" />
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-4 gap-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
          <div className="grid grid-cols-2 gap-3">{[...Array(2)].map((_, i) => <Skeleton key={i} className="h-64" />)}</div>
        </div>
      </div>
    );
  }

  const maxFat = stats?.rankingVendedor[0]?.faturamento ?? 1;
  const maxAg  = stats?.rankingSDR[0]?.agendamentos ?? 1;

  const pctFaturamento = metasGlobais.faturamento > 0 && stats ? (stats.faturamento / metasGlobais.faturamento) * 100 : null;
  const pctLeads       = metasGlobais.leads > 0 && stats ? ((leadsManual ?? stats.totalLeads) / metasGlobais.leads) * 100 : null;
  const pctReunioes    = metasGlobais.reunioes > 0 && stats ? (stats.reunioes / metasGlobais.reunioes) * 100 : null;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={cn("flex-1 transition-all duration-300 p-5 md:p-6 space-y-5 overflow-x-hidden", sidebarCollapsed ? "ml-16" : "ml-56")}>
        <FilterBar filters={filters} onFilterChange={updateFilter} />

        {/* ── KPIs ── */}
        <div className="animate-fade-in-up grid grid-cols-2 gap-3 lg:grid-cols-4" style={{ animationDelay: "0ms" }}>
          <StatCard
            label="Faturamento"
            value={stats ? fmt(stats.faturamento) : "—"}
            sub={`${stats?.totalVendas ?? 0} vendas${metasGlobais.faturamento > 0 ? ` · Meta ${fmt(metasGlobais.faturamento)}` : ""}`}
            icon={DollarSign} accent="bg-success" metaPercent={pctFaturamento}
          />
          <StatCard
            label="Ticket Médio"
            value={stats ? fmt(stats.ticketMedio) : "—"}
            sub={`Conversão ${stats?.taxaConversao ?? "0%"}`}
            icon={ShoppingCart} accent="bg-primary" metaPercent={null}
          />
          <StatCard
            label="Total Leads"
            value={String(leadsManual ?? stats?.totalLeads ?? 0)}
            sub={leadsManual != null
              ? `${stats?.totalLeads ?? 0} no CRM · MQL ${stats?.mqls ?? 0}${metasGlobais.leads > 0 ? ` · Meta ${metasGlobais.leads}` : ""}`
              : `MQL ${stats?.mqls ?? 0} · SQL ${stats?.sqls ?? 0}${metasGlobais.leads > 0 ? ` · Meta ${metasGlobais.leads}` : ""}`}
            icon={Users} accent="bg-blue-500" metaPercent={pctLeads}
          />
          <StatCard
            label="Reuniões"
            value={String(stats?.reunioes ?? 0)}
            sub={`Taxa MQL ${stats?.taxaMql ?? "0%"}${metasGlobais.reunioes > 0 ? ` · Meta ${metasGlobais.reunioes}` : ""}`}
            icon={Presentation} accent="bg-violet-500" metaPercent={pctReunioes}
          />
        </div>

        {/* ── Gráficos ── */}
        <div className="animate-fade-in-up grid grid-cols-1 gap-4 lg:grid-cols-2" style={{ animationDelay: "100ms" }}>
          <Card className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
            <CardHeader className="pb-1">
              <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
                <Award className="h-3.5 w-3.5 text-primary" /> Performance por Vendedor
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-1">
              {!stats?.rankingVendedor.length
                ? <p className="py-8 text-center text-sm text-muted-foreground">Sem dados</p>
                : (
                  <ResponsiveContainer width="100%" height={Math.max(180, stats.rankingVendedor.length * 44)}>
                    <BarChart data={stats.rankingVendedor} layout="vertical" barCategoryGap="25%" margin={{ left: 0, right: 16 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="nome" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={96} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0]?.payload;
                          const mv = metasPessoais.vendedores[d.nome];
                          return (
                            <div className="rounded-xl border border-border/30 bg-card/90 backdrop-blur-md px-3 py-2 text-xs shadow-2xl space-y-1">
                              <p className="font-bold text-foreground">{label}</p>
                              <p className="text-success">{fmt(d.faturamento)}</p>
                              <p className="text-muted-foreground">{d.vendas} venda(s) · {d.reunioes} reunião(ões)</p>
                              <p className="text-muted-foreground">Ticket médio: {fmt(d.ticketMedio)}</p>
                              {mv?.faturamento > 0 && (
                                <p className="text-primary font-semibold">
                                  Meta fat.: {fmt(mv.faturamento)} · {((d.faturamento / mv.faturamento) * 100).toFixed(0)}%
                                </p>
                              )}
                            </div>
                          );
                        }}
                        cursor={{ fill: "hsl(var(--accent))", opacity: 0.2 }}
                      />
                      <Bar dataKey="faturamento" radius={[0, 6, 6, 0]}>
                        {stats.rankingVendedor.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
            <CardHeader className="pb-1">
              <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
                <Target className="h-3.5 w-3.5 text-primary" /> Performance por SDR
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-1">
              {!stats?.rankingSDR.length
                ? <p className="py-8 text-center text-sm text-muted-foreground">Sem dados</p>
                : (
                  <ResponsiveContainer width="100%" height={Math.max(180, stats.rankingSDR.length * 44)}>
                    <BarChart data={stats.rankingSDR} layout="vertical" barCategoryGap="25%" margin={{ left: 0, right: 16 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="nome" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={110} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0]?.payload;
                          const ms = metasPessoais.sdrs[d.nome];
                          return (
                            <div className="rounded-xl border border-border/30 bg-card/90 backdrop-blur-md px-3 py-2 text-xs shadow-2xl space-y-1">
                              <p className="font-bold text-foreground">{label}</p>
                              <p style={{ color: COLORS[0] }}>{d.agendamentos} agend. · {d.reunioes} reunião(ões)</p>
                              <p className="text-success">Receita: {fmt(d.faturamento)}</p>
                              {ms?.agendamentos > 0 && (
                                <p className="text-primary font-semibold">
                                  Meta agend.: {ms.agendamentos} · {((d.agendamentos / ms.agendamentos) * 100).toFixed(0)}%
                                </p>
                              )}
                            </div>
                          );
                        }}
                        cursor={{ fill: "hsl(var(--accent))", opacity: 0.2 }}
                      />
                      <Bar dataKey="agendamentos" fill={COLORS[0]} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
            </CardContent>
          </Card>
        </div>

        {/* ── Tabela Vendedores ── */}
        {!!stats?.rankingVendedor.length && (
          <div className="animate-fade-in-up" style={{ animationDelay: "200ms" }}>
            <Card className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
                  <TrendingUp className="h-3.5 w-3.5 text-success" /> Ranking de Vendedores
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/20 bg-accent/10">
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-10">#</th>
                        <th className="px-4 py-2.5 text-left   text-[10px] font-semibold uppercase tracking-wider text-muted-foreground min-w-[140px]">Vendedor</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Reuniões</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Vendas</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Faturamento</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Conversão</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">No-Show</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Ticket Médio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.rankingVendedor.map((v, i) => (
                        <tr key={v.nome} className={cn("border-b border-border/20 last:border-0 transition-colors hover:bg-accent/10", i === 0 && "bg-success/5")}>
                          <td className="px-4 py-3 text-center"><PositionBadge pos={i + 1} /></td>
                          <td className="px-4 py-3 font-semibold text-foreground">{v.nome}</td>
                          <td className="px-4 py-3 text-center text-muted-foreground">{v.reunioes}</td>
                          <td className="px-4 py-3 text-center text-muted-foreground">{v.vendas}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1 items-center">
                              <span className="font-bold text-success">{fmt(v.faturamento)}</span>
                              <MiniBar value={v.faturamento} max={maxFat} color="bg-success" />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center"><RateBadge value={v.taxaConversao} /></td>
                          <td className="px-4 py-3 text-center">
                            {v.noShow > 0
                              ? <span className="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">{v.noShow}</span>
                              : <span className="text-muted-foreground text-xs">—</span>}
                          </td>
                          <td className="px-4 py-3 text-center text-muted-foreground">{fmt(v.ticketMedio)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── Tabela SDRs ── */}
        {!!stats?.rankingSDR.length && (
          <div className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
            <Card className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
                  <Users className="h-3.5 w-3.5 text-primary" /> Ranking de SDRs
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/20 bg-accent/10">
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-10">#</th>
                        <th className="px-4 py-2.5 text-left   text-[10px] font-semibold uppercase tracking-wider text-muted-foreground min-w-[140px]">SDR</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Agendamentos</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Receita Orig.</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Reuniões</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">No-Show</th>
                        <th className="px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Ticket Médio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.rankingSDR.map((s, i) => (
                        <tr key={s.nome} className={cn("border-b border-border/20 last:border-0 transition-colors hover:bg-accent/10", i === 0 && "bg-primary/5")}>
                          <td className="px-4 py-3 text-center"><PositionBadge pos={i + 1} /></td>
                          <td className="px-4 py-3 font-semibold text-foreground">{s.nome}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1 items-center">
                              <span className="font-semibold text-primary">{s.agendamentos}</span>
                              <MiniBar value={s.agendamentos} max={maxAg} color="bg-primary" />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-success">{fmt(s.faturamento)}</td>
                          <td className="px-4 py-3 text-center text-muted-foreground">{s.reunioes}</td>
                          <td className="px-4 py-3 text-center">
                            {s.noShow > 0
                              ? <span className="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">{s.noShow}</span>
                              : <span className="text-muted-foreground text-xs">—</span>}
                          </td>
                          <td className="px-4 py-3 text-center text-muted-foreground">{fmt(s.ticketMedio)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      </main>
    </div>
  );
}
