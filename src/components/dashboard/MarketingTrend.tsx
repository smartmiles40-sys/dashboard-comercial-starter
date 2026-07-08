import { useMemo } from "react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { inMonth, ultimosMeses, mesLabelCurto } from "@/lib/dateUtils";
import { classificarOrigem } from "@/lib/leadOrigem";
import { cn } from "@/lib/utils";
import type { Negocio } from "@/hooks/useNegocios";

/**
 * Tendência dos últimos 6 meses: Leads (barras, tráfego vs orgânico empilhado)
 * e CPL (linha). CPL só aparece nos meses com investimento lançado.
 */

interface Props {
  negocios: Negocio[] | undefined;
  mesAno: string | undefined;
  investimentoPorMes: Record<string, number>;
}

const PIPELINES = new Set(["comercial 1 - se tu for eu vou", "comercial"]);

function fmtBRL(v: number | null) {
  if (v == null || !isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
}

/** Chip de variação %. `lowerIsBetter` (ex.: CPL) inverte a cor. */
function VarChip({ v, lowerIsBetter }: { v: number | null | undefined; lowerIsBetter?: boolean }) {
  if (v == null || !isFinite(v)) return null;
  const up = v > 0.05;
  const down = v < -0.05;
  const bom = lowerIsBetter ? down : up;
  const ruim = lowerIsBetter ? up : down;
  const cor = bom ? "text-emerald-300" : ruim ? "text-rose-300" : "text-muted-foreground/50";
  const seta = up ? "▲" : down ? "▼" : "•";
  return <span className={cn("font-bold tabular-nums", cor)}>{seta} {Math.abs(v).toFixed(0)}%</span>;
}

export function MarketingTrend({ negocios, mesAno, investimentoPorMes }: Props) {
  const data = useMemo(() => {
    const base = mesAno || new Date().toISOString().slice(0, 7);
    const meses = ultimosMeses(base, 6);
    const comerciais = (negocios ?? []).filter((n) => PIPELINES.has((n.pipeline || "").toLowerCase()));

    const arr = meses.map((m) => {
      let trafego = 0, organico = 0;
      for (const n of comerciais) {
        if (inMonth(n.data_inicio || n.created_at, m)) {
          if (classificarOrigem(n.lead_fonte) === "trafego") trafego++; else organico++;
        }
      }
      const leads = trafego + organico;
      const inv = investimentoPorMes[m];
      const cpl = inv != null && leads > 0 ? inv / leads : null;
      return { mes: m, label: mesLabelCurto(m), trafego, organico, leads, cpl };
    });
    // Variação mês a mês (vs. mês anterior da série)
    return arr.map((d, i) => {
      const prev = i > 0 ? arr[i - 1] : null;
      const leadsVar = prev && prev.leads > 0 ? (d.leads / prev.leads - 1) * 100 : null;
      const cplVar = prev && prev.cpl != null && d.cpl != null && prev.cpl > 0 ? (d.cpl / prev.cpl - 1) * 100 : null;
      return { ...d, leadsVar, cplVar };
    });
  }, [negocios, mesAno, investimentoPorMes]);

  const temCPL = data.some((d) => d.cpl != null);
  const ultimo = data[data.length - 1];

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-2">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
            <TrendingUp className="h-3 w-3 text-brand-teal" />
          </div>
          Tendência · 6 meses
          {ultimo?.leadsVar != null && (
            <span className="ml-1 normal-case tracking-normal text-muted-foreground/40">
              leads <VarChip v={ultimo.leadsVar} /> vs. mês ant.
            </span>
          )}
        </h3>
        <div className="flex items-center gap-3 text-[10px] font-semibold text-muted-foreground/55">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-lime" /> Tráfego</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Orgânico</span>
          {temCPL && <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-rose-400" /> CPL</span>}
        </div>
      </div>
      <div className="px-3 pb-4 pt-2">
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="leads" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={28} />
            {temCPL && <YAxis yAxisId="cpl" orientation="right" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={44} tickFormatter={(v) => fmtBRL(v)} />}
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0]?.payload;
                return (
                  <div className="rounded-xl border border-border/15 bg-card/95 backdrop-blur-2xl px-3.5 py-2.5 text-xs shadow-2xl space-y-1">
                    <p className="font-bold text-foreground">{label}</p>
                    <p className="text-brand-lime font-medium">Tráfego: {d.trafego}</p>
                    <p className="text-emerald-300 font-medium">Orgânico: {d.organico}</p>
                    <p className="text-foreground/80 font-semibold">
                      Total: {d.leads} leads {d.leadsVar != null && <VarChip v={d.leadsVar} />}
                    </p>
                    {d.cpl != null && (
                      <p className="text-rose-300 font-medium">
                        CPL: {fmtBRL(d.cpl)} {d.cplVar != null && <VarChip v={d.cplVar} lowerIsBetter />}
                      </p>
                    )}
                  </div>
                );
              }}
              cursor={{ fill: "hsl(var(--accent))", opacity: 0.15 }}
            />
            <Bar yAxisId="leads" dataKey="trafego" stackId="leads" radius={[0, 0, 0, 0]}>
              {data.map((_, i) => <Cell key={i} fill="#D7F264" />)}
            </Bar>
            <Bar yAxisId="leads" dataKey="organico" stackId="leads" radius={[6, 6, 0, 0]}>
              {data.map((_, i) => <Cell key={i} fill="#34d399" />)}
            </Bar>
            {temCPL && (
              <Line yAxisId="cpl" type="monotone" dataKey="cpl" stroke="#fb7185" strokeWidth={2.5} dot={{ r: 3, fill: "#fb7185" }} connectNulls />
            )}
          </ComposedChart>
        </ResponsiveContainer>
        {!temCPL && (
          <p className="px-2 text-center text-[10px] text-muted-foreground/40">
            Lance o investimento dos meses para ver a linha de CPL.
          </p>
        )}
      </div>
    </div>
  );
}
