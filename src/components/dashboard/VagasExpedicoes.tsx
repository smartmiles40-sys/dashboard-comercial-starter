import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { Layers, Plane, MapPin } from "lucide-react";
import { useExpedicoes, type CorKey } from "@/hooks/useExpedicoes";
import { contarVendasExpedicao, confirmadosEfetivo } from "@/lib/expedicaoMatch";
import { getExpedicaoFoto } from "@/lib/expedicaoFoto";
import type { Negocio } from "@/hooks/useNegocios";

/**
 * Painel de Vagas das Expedições no Dashboard.
 *
 * `confirmados` é automático: conta as vendas (negócios com data_venda) cujo
 * `nome_expedicao` casa com a expedição cadastrada. O valor manual em
 * `confirmados` (na página Expedições) funciona como override quando > 0.
 */

interface Props {
  negocios: Negocio[] | undefined;
}

const BAR: Record<CorKey, string> = {
  emerald: "from-emerald-400 to-teal-400",
  indigo:  "from-indigo-400 to-violet-500",
  amber:   "from-amber-400 to-yellow-400",
  sky:     "from-sky-400 to-blue-500",
  violet:  "from-violet-400 to-purple-500",
  rose:    "from-red-400 to-rose-500",
};

function pad(n: number) { return String(n).padStart(2, "0"); }

export function VagasExpedicoes({ negocios }: Props) {
  const { data: expedicoes = [], isLoading } = useExpedicoes();

  const linhas = useMemo(() => {
    return expedicoes
      .map((e) => {
        const auto = contarVendasExpedicao(negocios, e.nome);
        const { valor: confirmados, fonte } = confirmadosEfetivo(e.confirmados, auto);
        const cap = e.capacidade || 0;
        const conf = Math.max(0, Math.min(confirmados, cap));
        const vagas = Math.max(0, cap - conf);
        const pct = cap > 0 ? Math.round((conf / cap) * 100) : 0;
        return { ...e, confirmados: conf, vagas, pct, cap, fonte, auto };
      })
      .sort((a, b) => (a.inicio || "").localeCompare(b.inicio || ""));
  }, [expedicoes, negocios]);

  const resumo = useMemo(() => {
    const totalVagas = linhas.reduce((s, e) => s + e.cap, 0);
    const confirmados = linhas.reduce((s, e) => s + e.confirmados, 0);
    const disponiveis = Math.max(0, totalVagas - confirmados);
    const pctOcup = totalVagas > 0 ? Math.round((confirmados / totalVagas) * 100) : 0;
    return { totalVagas, confirmados, disponiveis, pctOcup, ativas: linhas.length };
  }, [linhas]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-amber-400 to-orange-500 shadow-sm shadow-amber-500/20">
            <Layers className="h-3 w-3 text-white" />
          </div>
          Vagas das Expedições
        </h3>
        <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-300">
          {resumo.disponiveis} vagas livres
        </span>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-2 px-5 pb-1">
        <div className="rounded-xl border border-border/10 bg-background/25 p-2.5 text-center">
          <p className="text-lg font-extrabold tabular-nums text-foreground leading-none">{resumo.ativas}</p>
          <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Abertas</p>
        </div>
        <div className="rounded-xl border border-border/10 bg-background/25 p-2.5 text-center">
          <p className="text-lg font-extrabold tabular-nums text-emerald-300 leading-none">{resumo.disponiveis}</p>
          <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Disponíveis</p>
        </div>
        <div className="rounded-xl border border-border/10 bg-background/25 p-2.5 text-center">
          <p className="text-lg font-extrabold tabular-nums text-brand-lime leading-none">{resumo.pctOcup}%</p>
          <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50">Ocupação</p>
        </div>
      </div>

      {/* Lista */}
      <div className="px-5 pb-5 pt-3">
        {isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground/40">Carregando…</p>
        ) : linhas.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 py-7 text-center">
            <Plane className="h-5 w-5 text-muted-foreground/30" />
            <p className="text-xs font-semibold text-muted-foreground/55">Nenhuma expedição cadastrada</p>
            <p className="text-[10px] text-muted-foreground/35">Cadastre em <span className="text-primary/70">Expedições</span> para ver as vagas aqui.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {linhas.map((e) => {
              let badgeBg = "bg-emerald-500/12", badgeText = "text-emerald-300", badgeLabel = `${e.vagas} vagas`;
              if (e.vagas === 0)      { badgeBg = "bg-red-500/15";   badgeText = "text-red-300";   badgeLabel = "Lotada"; }
              else if (e.vagas <= 2)  { badgeBg = "bg-red-500/15";   badgeText = "text-red-300";   badgeLabel = `Últimas ${e.vagas}`; }
              else if (e.vagas <= 5)  { badgeBg = "bg-amber-500/15"; badgeText = "text-amber-300"; badgeLabel = `${e.vagas} vagas`; }
              const barGrad = e.pct >= 90 ? "from-red-400 to-rose-500" : e.pct >= 70 ? "from-amber-400 to-yellow-400" : BAR[e.cor] || BAR.indigo;
              const foto = getExpedicaoFoto({ nome: e.nome, rota: e.rota, fotoUrl: e.foto_url });
              return (
                <div key={e.id} className="group relative overflow-hidden rounded-xl border border-border/10 bg-background/25">
                  {/* Foto do destino como capa, com véu para legibilidade */}
                  <img
                    src={foto}
                    alt={e.nome}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-30 transition-all duration-500 group-hover:opacity-45 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-card/95 via-card/80 to-card/55" />

                  <div className="relative p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground leading-tight">{e.nome}</p>
                        <p className="flex items-center gap-1 truncate text-[10px] text-muted-foreground/70 leading-tight">
                          <MapPin className="h-2.5 w-2.5 shrink-0" /> {e.rota || "—"}
                        </p>
                      </div>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm", badgeBg, badgeText)}>
                        {badgeLabel}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent/40">
                        <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700", barGrad)} style={{ width: `${e.pct}%` }} />
                      </div>
                      <span className="shrink-0 text-[10px] font-semibold tabular-nums text-foreground/70">
                        {pad(e.confirmados)}/{e.cap}
                      </span>
                      {e.fonte === "auto" && e.auto > 0 && (
                        <span className="shrink-0 rounded bg-brand-lime/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-lime" title="Contagem automática pelas vendas">
                          auto
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
