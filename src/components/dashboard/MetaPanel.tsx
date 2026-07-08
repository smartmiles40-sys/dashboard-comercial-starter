import { cn } from "@/lib/utils";
import {
  Megaphone, Trophy, Wallet, Activity, Filter,
  Eye, MousePointerClick, Users2, Repeat, DollarSign, Clapperboard, TrendingUp, Image as ImageIcon,
} from "lucide-react";

/**
 * Painel Meta Ads — interface pronta para os dados que ainda não chegam.
 *
 * Quando a integração com a API da Meta estiver de pé, basta passar `data`
 * preenchido; sem ele, cada bloco mostra o estado "aguardando conexão".
 */

export interface MetaCriativo {
  id: string;
  nome: string;
  thumbnail?: string | null;
  gasto: number;
  impressoes: number;
  cliques: number;
  leads: number;
  ctr: number;          // %
  cpl: number | null;   // R$ — null quando o criativo não gerou leads
  cpm: number;          // R$
  cpc: number | null;   // R$ — null quando não houve cliques
  conversoes: number;
  roas: number | null;
  expedicao?: string;
  status?: string | null;
}

export interface MetaVerba {
  investidoMes: number;
  verbaDiaria: number;
  ritmoGastoPct: number;       // % da verba prevista já gasta
  distribuicao: { expedicao: string; valor: number }[];
}

export interface MetaMetricas {
  impressoes: number;
  alcance: number;
  frequencia: number;
  ctr: number;
  cpm: number;
  cpc: number;
  cpl: number;
  thruplay: number;
  roas: number | null;
}

export interface MetaFunilAnuncio {
  impressoes: number;
  cliques: number;
  landing: number;
  leads: number;
  vendas: number;
}

export interface MetaExpedicaoSpend {
  expedicao: string;
  gasto: number;
  leads: number;
}

export interface MetaData {
  criativos?: MetaCriativo[];
  verba?: MetaVerba;
  metricas?: MetaMetricas;
  funil?: MetaFunilAnuncio;
  /** Gasto + leads do Meta agrupados por expedição (para cruzar com faturamento). */
  porExpedicao?: MetaExpedicaoSpend[];
}

interface MetaPanelProps {
  data?: MetaData | null;
}

const fmtBRL = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 }).format(v);
const fmtInt = (v: number) => new Intl.NumberFormat("pt-BR").format(Math.round(v));
const fmtPct = (v: number) => v.toFixed(2).replace(".", ",") + "%";

// ─── Casca de card ────────────────────────────────────────────────────────────

function Bloco({
  titulo, icon: Icon, gradient, children, conectado,
}: {
  titulo: string;
  icon: React.ElementType;
  gradient: string;
  children: React.ReactNode;
  conectado: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className={cn("flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br shadow-sm", gradient)}>
            <Icon className="h-3 w-3 text-white" />
          </div>
          {titulo}
        </h3>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
            conectado ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/12 text-amber-300/80",
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", conectado ? "bg-emerald-400 animate-pulse" : "bg-amber-400/70")} />
          {conectado ? "Ao vivo" : "Aguardando Meta"}
        </span>
      </div>
      <div className="px-5 pb-5">{children}</div>
    </div>
  );
}

function VazioMeta({ linha }: { linha: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/15 bg-background/20 py-7 text-center">
      <Megaphone className="h-5 w-5 text-muted-foreground/30" />
      <p className="text-xs font-semibold text-muted-foreground/55">{linha}</p>
      <p className="text-[10px] text-muted-foreground/35">Conecte a conta de anúncios da Meta para preencher automaticamente.</p>
    </div>
  );
}

// ─── 1. Criativos campeões ─────────────────────────────────────────────────────

function Criativos({ criativos }: { criativos?: MetaCriativo[] }) {
  if (!criativos?.length) {
    return (
      <Bloco titulo="Criativos Campeões" icon={Trophy} gradient="from-amber-400 to-orange-500" conectado={false}>
        <VazioMeta linha="Ranking dos criativos com melhor desempenho" />
        {/* esqueleto de 3 linhas pra dar a leitura do layout futuro */}
        <div className="mt-3 space-y-2 opacity-40">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border/10 bg-background/20 p-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/30">
                <ImageIcon className="h-4 w-4 text-muted-foreground/40" />
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="h-2.5 w-1/2 rounded bg-accent/40" />
                <div className="h-2 w-1/3 rounded bg-accent/25" />
              </div>
              <div className="h-4 w-10 rounded bg-accent/30" />
            </div>
          ))}
        </div>
      </Bloco>
    );
  }

  return (
    <Bloco titulo="Criativos Campeões" icon={Trophy} gradient="from-amber-400 to-orange-500" conectado>
      <div className="space-y-2.5">
        {criativos.map((c, i) => (
          <div key={c.id} className="rounded-xl border border-border/10 bg-background/25 p-3 transition hover:bg-accent/15">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 w-4 shrink-0 text-center text-xs font-black text-amber-300/70 tabular-nums">{i + 1}</span>
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-accent/30 ring-1 ring-border/10">
                {c.thumbnail
                  ? <img src={c.thumbnail} alt={c.nome} className="h-full w-full object-cover" loading="lazy" />
                  : <ImageIcon className="h-5 w-5 text-muted-foreground/40" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-foreground">{c.nome}</p>
                  {c.status && (
                    <span className={cn(
                      "shrink-0 rounded px-1.5 py-px text-[8px] font-bold uppercase tracking-wider",
                      c.status.toUpperCase() === "ACTIVE" ? "bg-emerald-500/15 text-emerald-300" : "bg-muted-foreground/15 text-muted-foreground/60",
                    )}>
                      {c.status.toUpperCase() === "ACTIVE" ? "Ativo" : "Pausado"}
                    </span>
                  )}
                </div>
                {c.expedicao && (
                  <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wider text-indigo-300/70">{c.expedicao}</p>
                )}
                {/* faixa de métricas visíveis */}
                <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1.5 sm:grid-cols-5">
                  <MetricMini label="Gasto" value={fmtBRL(c.gasto)} tone="text-rose-300" />
                  <MetricMini label="Leads" value={fmtInt(c.leads)} tone="text-sky-300" />
                  <MetricMini label="CPL" value={c.cpl != null ? fmtBRL(c.cpl) : "—"} tone="text-emerald-300" destaque />
                  <MetricMini label="CTR" value={fmtPct(c.ctr)} tone="text-amber-300" />
                  <MetricMini label="CPM" value={fmtBRL(c.cpm)} tone="text-violet-300" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Bloco>
  );
}

function MetricMini({ label, value, tone, destaque }: { label: string; value: string; tone: string; destaque?: boolean }) {
  return (
    <div>
      <p className="text-[8px] font-bold uppercase tracking-[0.1em] text-muted-foreground/45">{label}</p>
      <p className={cn("tabular-nums leading-none", destaque ? "text-sm font-extrabold" : "text-xs font-bold", tone)}>{value}</p>
    </div>
  );
}

// ─── 2. Investimento & verba ───────────────────────────────────────────────────

function Verba({ verba }: { verba?: MetaVerba }) {
  if (!verba) {
    return (
      <Bloco titulo="Investimento & Verba" icon={Wallet} gradient="from-rose-400 to-red-500" conectado={false}>
        <VazioMeta linha="Verba diária, ritmo de gasto e distribuição por expedição" />
      </Bloco>
    );
  }
  const maxDist = Math.max(1, ...verba.distribuicao.map((d) => d.valor));
  return (
    <Bloco titulo="Investimento & Verba" icon={Wallet} gradient="from-rose-400 to-red-500" conectado>
      <div className="grid grid-cols-2 gap-3">
        <Mini label="Investido no mês" value={fmtBRL(verba.investidoMes)} tone="text-rose-300" />
        <Mini label="Verba diária" value={fmtBRL(verba.verbaDiaria)} tone="text-amber-300" />
      </div>
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-muted-foreground/55">
          <span>Ritmo de gasto</span>
          <span className="tabular-nums">{fmtPct(verba.ritmoGastoPct)}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-accent/25">
          <div className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-400" style={{ width: `${Math.min(verba.ritmoGastoPct, 100)}%` }} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/45">Distribuição por expedição</p>
        {verba.distribuicao.map((d) => (
          <div key={d.expedicao} className="flex items-center gap-2">
            <span className="w-28 shrink-0 truncate text-xs text-muted-foreground/70">{d.expedicao}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent/25">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-lime to-brand-lime-dark" style={{ width: `${(d.valor / maxDist) * 100}%` }} />
            </div>
            <span className="w-16 shrink-0 text-right text-xs font-semibold tabular-nums text-foreground">{fmtBRL(d.valor)}</span>
          </div>
        ))}
      </div>
    </Bloco>
  );
}

// ─── 3. Métricas de mídia ──────────────────────────────────────────────────────

function Metricas({ metricas }: { metricas?: MetaMetricas }) {
  const cards: { label: string; value: string; icon: React.ElementType; tone: string; hint: string }[] = metricas
    ? [
        { label: "Impressões", value: fmtInt(metricas.impressoes), icon: Eye, tone: "text-sky-300", hint: "vezes que o anúncio apareceu" },
        { label: "Alcance", value: fmtInt(metricas.alcance), icon: Users2, tone: "text-indigo-300", hint: "pessoas únicas atingidas" },
        { label: "Frequência", value: metricas.frequencia.toFixed(1).replace(".", ","), icon: Repeat, tone: "text-violet-300", hint: "vezes por pessoa" },
        { label: "CTR", value: fmtPct(metricas.ctr), icon: MousePointerClick, tone: "text-emerald-300", hint: "clique / impressão" },
        { label: "CPM", value: fmtBRL(metricas.cpm), icon: DollarSign, tone: "text-amber-300", hint: "custo por mil impressões" },
        { label: "CPC", value: fmtBRL(metricas.cpc), icon: MousePointerClick, tone: "text-orange-300", hint: "custo por clique" },
        { label: "CPL", value: fmtBRL(metricas.cpl), icon: Users2, tone: "text-rose-300", hint: "custo por lead" },
        { label: "ThruPlay", value: fmtInt(metricas.thruplay), icon: Clapperboard, tone: "text-cyan-300", hint: "vídeos assistidos ≥ 15s" },
        { label: "ROAS", value: metricas.roas != null ? `${metricas.roas.toFixed(1).replace(".", ",")}×` : "—", icon: TrendingUp, tone: "text-lime-300", hint: "retorno sobre investimento" },
      ]
    : [
        { label: "Impressões", value: "—", icon: Eye, tone: "text-muted-foreground/40", hint: "vezes que o anúncio apareceu" },
        { label: "Alcance", value: "—", icon: Users2, tone: "text-muted-foreground/40", hint: "pessoas únicas atingidas" },
        { label: "Frequência", value: "—", icon: Repeat, tone: "text-muted-foreground/40", hint: "vezes por pessoa" },
        { label: "CTR", value: "—", icon: MousePointerClick, tone: "text-muted-foreground/40", hint: "clique / impressão" },
        { label: "CPM", value: "—", icon: DollarSign, tone: "text-muted-foreground/40", hint: "custo por mil impressões" },
        { label: "CPC", value: "—", icon: MousePointerClick, tone: "text-muted-foreground/40", hint: "custo por clique" },
        { label: "CPL", value: "—", icon: Users2, tone: "text-muted-foreground/40", hint: "custo por lead" },
        { label: "ThruPlay", value: "—", icon: Clapperboard, tone: "text-muted-foreground/40", hint: "vídeos assistidos ≥ 15s" },
        { label: "ROAS", value: "—", icon: TrendingUp, tone: "text-muted-foreground/40", hint: "retorno sobre investimento" },
      ];

  return (
    <Bloco titulo="Métricas de Mídia" icon={Activity} gradient="from-sky-400 to-cyan-500" conectado={!!metricas}>
      <div className="grid grid-cols-3 gap-2.5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border/10 bg-background/25 p-3" title={c.hint}>
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground/55">{c.label}</span>
              <c.icon className="h-3 w-3 text-muted-foreground/40" />
            </div>
            <p className={cn("mt-2 text-lg font-extrabold tabular-nums leading-none", c.tone)}>{c.value}</p>
            <p className="mt-1 text-[9px] leading-tight text-muted-foreground/40">{c.hint}</p>
          </div>
        ))}
      </div>
    </Bloco>
  );
}

// ─── 4. Funil de anúncio ───────────────────────────────────────────────────────

function FunilAnuncio({ funil }: { funil?: MetaFunilAnuncio }) {
  const etapas = funil
    ? [
        { label: "Impressões", value: funil.impressoes, icon: Eye },
        { label: "Cliques", value: funil.cliques, icon: MousePointerClick },
        { label: "Landing Page", value: funil.landing, icon: Filter },
        { label: "Leads", value: funil.leads, icon: Users2 },
        { label: "Vendas", value: funil.vendas, icon: Trophy },
      ]
    : null;

  return (
    <Bloco titulo="Funil de Anúncio" icon={Filter} gradient="from-violet-400 to-purple-500" conectado={!!funil}>
      {!etapas ? (
        <VazioMeta linha="Impressão → Clique → Landing → Lead → Venda" />
      ) : (
        <div className="space-y-1.5">
          {etapas.map((e, i) => {
            const max = etapas[0].value || 1;
            const widthPct = (e.value / max) * 100;
            const taxa = i > 0 && etapas[i - 1].value > 0 ? (e.value / etapas[i - 1].value) * 100 : null;
            return (
              <div key={e.label} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-xs font-semibold text-muted-foreground/70">{e.label}</span>
                <div className="flex-1">
                  <div
                    className="flex h-7 items-center rounded-md bg-gradient-to-r from-violet-500/80 to-purple-600/80 px-2 transition-all duration-700"
                    style={{ width: `${Math.max(widthPct, 8)}%` }}
                  >
                    <span className="text-[11px] font-bold text-white tabular-nums">{fmtInt(e.value)}</span>
                  </div>
                </div>
                <span className="w-14 shrink-0 text-right text-[10px] font-mono text-muted-foreground/45">
                  {taxa != null ? fmtPct(taxa) : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Bloco>
  );
}

function Mini({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-xl border border-border/10 bg-background/25 p-3">
      <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground/55">{label}</p>
      <p className={cn("mt-1.5 text-xl font-extrabold tabular-nums leading-none", tone)}>{value}</p>
    </div>
  );
}

// ─── Painel ────────────────────────────────────────────────────────────────────

export function MetaPanel({ data }: MetaPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#0668E1] to-[#0080FB] shadow-md shadow-blue-500/25">
          <Megaphone className="h-3.5 w-3.5 text-white" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold tracking-tight text-foreground">Meta Ads</h2>
          <p className="text-[10px] text-muted-foreground/50">Integração em preparação — interface pronta para receber os dados</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Criativos criativos={data?.criativos} />
        <Verba verba={data?.verba} />
        <Metricas metricas={data?.metricas} />
        <FunilAnuncio funil={data?.funil} />
      </div>
    </div>
  );
}
