import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pencil, Save, X, Loader2, Zap, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Negocio } from "@/hooks/useNegocios";
import { dedupVendas } from "@/lib/dedupVendas";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

// ─── tipos ───────────────────────────────────────────────────────────────────

const MESES_LABEL = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_KEY   = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const STORAGE_KEY = "comparativo_anual_cache";
const SUPABASE_KEY = "comparativo_anual";
const SUPABASE_META_KEY = "comparativo_anual_meta";
// Ano-alvo da meta (mesma referência do "2026" da tabela).
const ANO_META = 2026;

type MesKey = typeof MESES_KEY[number];

interface DadosMes {
  2025: number;
  2026: number;
}

type ComparativoData = Record<MesKey, DadosMes>;

const INITIAL_DATA: ComparativoData = Object.fromEntries(
  MESES_KEY.map((m) => [m, { 2025: 0, 2026: 0 }])
) as ComparativoData;

/**
 * Faturamento global por mês para 2025 e 2026, direto dos negócios.
 * Mesma base do KPI "Faturamento Global" do topo: todas as pipelines,
 * deduplicadas (Comercial × Vendas Realizadas), somando `total` pela `data_venda`.
 */
function calcularAuto(negocios: Negocio[] | undefined): ComparativoData {
  const base: ComparativoData = Object.fromEntries(
    MESES_KEY.map((m) => [m, { 2025: 0, 2026: 0 }])
  ) as ComparativoData;
  if (!negocios) return base;

  for (const n of dedupVendas(negocios)) {
    if (!n.data_venda) continue;
    const d = new Date(n.data_venda);
    if (isNaN(d.getTime())) continue;
    const ano = d.getUTCFullYear();
    if (ano !== 2025 && ano !== 2026) continue;
    const mes = MESES_KEY[d.getUTCMonth()];
    base[mes][ano] += n.total || 0;
  }
  return base;
}

/** Mescla automático + override manual: override (>0) vence; senão usa o automático. */
function mesclar(auto: ComparativoData, over: ComparativoData): ComparativoData {
  return Object.fromEntries(
    MESES_KEY.map((m) => [
      m,
      {
        2025: over[m]?.[2025] > 0 ? over[m][2025] : auto[m][2025],
        2026: over[m]?.[2026] > 0 ? over[m][2026] : auto[m][2026],
      },
    ])
  ) as ComparativoData;
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function fmt(value: number) {
  if (value === 0) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function parseInput(v: string): number {
  // aceita "1500", "1.500", "1500,00", "R$ 1.500,00"
  const clean = v.replace(/[R$\s.]/g, "").replace(",", ".");
  const n = parseFloat(clean);
  return isNaN(n) ? 0 : n;
}

function loadFromLocalStorage(): ComparativoData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveToLocalStorage(data: ComparativoData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

// ─── hook de dados ────────────────────────────────────────────────────────────

function useComparativoData() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["comparativo-anual"],
    queryFn: async (): Promise<ComparativoData> => {
      // 1. Tenta Supabase primeiro
      const { data: rows, error } = await supabase
        .from("settings")
        .select("value")
        .eq("key", SUPABASE_KEY)
        .maybeSingle();

      if (!error && rows?.value) {
        const parsed = rows.value as unknown as ComparativoData;
        saveToLocalStorage(parsed); // sincroniza cache local
        return { ...INITIAL_DATA, ...parsed };
      }

      // 2. Fallback para localStorage
      const cached = loadFromLocalStorage();
      if (cached) return { ...INITIAL_DATA, ...cached };

      return INITIAL_DATA;
    },
    staleTime: Infinity, // dados manuais não ficam stale automaticamente
  });

  const { mutate: salvar, isPending: salvando } = useMutation({
    mutationFn: async (novosDados: ComparativoData) => {
      // Salva no Supabase (upsert por key)
      const { error } = await supabase
        .from("settings")
        .upsert(
          { key: SUPABASE_KEY, value: novosDados as any },
          { onConflict: "key" }
        );
      if (error) throw error;
      // Espelha no localStorage
      saveToLocalStorage(novosDados);
      return novosDados;
    },
    onSuccess: (novosDados) => {
      queryClient.setQueryData(["comparativo-anual"], novosDados);
    },
  });

  return { data: data ?? INITIAL_DATA, isLoading, salvar, salvando };
}

// ─── hook da meta anual ───────────────────────────────────────────────────────
// Meta de faturamento por ano (ex.: { "2026": 5000000 }), persistida em
// `settings` com chave própria pra não bagunçar a estrutura de meses.

function useMetaAnual() {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["comparativo-anual-meta"],
    queryFn: async (): Promise<Record<string, number>> => {
      const { data: row, error } = await supabase
        .from("settings")
        .select("value")
        .eq("key", SUPABASE_META_KEY)
        .maybeSingle();
      if (!error && row?.value) return row.value as unknown as Record<string, number>;
      return {};
    },
    staleTime: Infinity,
  });

  const { mutate: salvarMeta, isPending: salvandoMeta } = useMutation({
    mutationFn: async (novo: Record<string, number>) => {
      const { error } = await supabase
        .from("settings")
        .upsert({ key: SUPABASE_META_KEY, value: novo as any }, { onConflict: "key" });
      if (error) throw error;
      return novo;
    },
    onSuccess: (novo) => queryClient.setQueryData(["comparativo-anual-meta"], novo),
  });

  return { metasAno: data ?? {}, salvarMeta, salvandoMeta };
}

// ─── tooltip customizado ──────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border/30 bg-card/90 backdrop-blur-md px-3 py-2 text-xs shadow-2xl">
      <p className="mb-1 font-semibold text-foreground">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
}

// ─── componente principal ─────────────────────────────────────────────────────

export function ComparativoAnual({ negocios }: { negocios?: Negocio[] }) {
  // `saved` agora guarda apenas OVERRIDES manuais (segurança); o valor exibido
  // vem do faturamento global automático, com o override vencendo quando > 0.
  const { data: overrides, isLoading, salvar, salvando } = useComparativoData();
  const { metasAno, salvarMeta, salvandoMeta } = useMetaAnual();
  const metaAtual = metasAno[String(ANO_META)] ?? 0;

  const auto = useMemo(() => calcularAuto(negocios), [negocios]);
  const effective = useMemo(() => mesclar(auto, overrides), [auto, overrides]);

  const [editando, setEditando] = useState(false);
  // rascunho local enquanto edita — parte dos overrides (vazio = usa automático)
  const [draft, setDraft] = useState<ComparativoData>(INITIAL_DATA);
  // rascunho da meta do ano enquanto edita
  const [metaDraft, setMetaDraft] = useState(0);

  // sincroniza draft quando os overrides carregam
  useEffect(() => {
    setDraft(overrides);
  }, [overrides]);

  useEffect(() => {
    setMetaDraft(metaAtual);
  }, [metaAtual]);

  function handleEdit() {
    setDraft(overrides);
    setMetaDraft(metaAtual);
    setEditando(true);
  }

  function handleCancel() {
    setDraft(overrides);
    setMetaDraft(metaAtual);
    setEditando(false);
  }

  function handleSave() {
    salvarMeta({ ...metasAno, [ANO_META]: metaDraft });
    salvar(draft, {
      onSuccess: () => setEditando(false),
    });
  }

  const handleChange = useCallback(
    (mes: MesKey, ano: 2025 | 2026, raw: string) => {
      setDraft((prev) => ({
        ...prev,
        [mes]: { ...prev[mes], [ano]: parseInput(raw) },
      }));
    },
    []
  );

  // Valores exibidos: enquanto edita, reflete os overrides do rascunho sobre o
  // automático ao vivo; fora da edição, usa o efetivo (auto + overrides salvos).
  const view = editando ? mesclar(auto, draft) : effective;

  // dados para o gráfico
  const chartData = MESES_KEY.map((m, i) => ({
    mes: MESES_LABEL[i],
    "2025": view[m][2025],
    "2026": view[m][2026],
  }));

  const totalDiff = MESES_KEY.reduce((acc, m) => {
    return acc + (view[m][2026] - view[m][2025]);
  }, 0);

  // Totais do ano (somatório dos 12 meses) — exibidos na última coluna.
  const total2025 = MESES_KEY.reduce((s, m) => s + view[m][2025], 0);
  const total2026 = MESES_KEY.reduce((s, m) => s + view[m][2026], 0);
  const totalDeltaPct = total2025 === 0 ? null : ((total2026 - total2025) / total2025) * 100;

  // ── Meta do ano vs realizado ──────────────────────────────────────────────
  // realizado = faturamento acumulado de 2026 (mesma base da coluna Total).
  // gap = quanto falta pra bater a meta até o fim do ano; superavit = excedente.
  const metaView = editando ? metaDraft : metaAtual;
  const realizadoAno = total2026;
  const superavit = realizadoAno - metaView;          // > 0 = bateu a meta
  const gap = Math.max(0, metaView - realizadoAno);    // quanto ainda falta
  const pctMeta = metaView > 0 ? Math.min(100, (realizadoAno / metaView) * 100) : 0;

  if (isLoading) {
    return (
      <Card className="border-border/30 bg-card">
        <CardContent className="flex h-48 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden rounded-2xl border-border/10 bg-card/60 backdrop-blur-xl">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
              Comparativo Anual — 2025 vs 2026
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-px text-[8px] font-bold normal-case tracking-normal text-emerald-300">
                <Zap className="h-2.5 w-2.5" /> automático
              </span>
            </CardTitle>
            {!editando && totalDiff !== 0 && (
              <p className={cn("mt-0.5 text-xs", totalDiff > 0 ? "text-success" : "text-destructive")}>
                {totalDiff > 0 ? "+" : ""}{fmt(totalDiff)} vs ano anterior
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {editando ? (
              <>
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={salvando || salvandoMeta}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {salvando || salvandoMeta ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {salvando || salvandoMeta ? "Salvando..." : "Salvar"}
                </button>
              </>
            ) : (
              <button
                onClick={handleEdit}
                className="flex items-center gap-1.5 rounded-xl border border-border/30 px-3 py-1.5 text-xs text-muted-foreground/60 hover:bg-accent/50 hover:text-foreground transition-all"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Gráfico */}
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} barGap={2} barCategoryGap="25%">
            <XAxis
              dataKey="mes"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis hide />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "hsl(var(--accent))", opacity: 0.3 }} />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
              formatter={(v) => <span style={{ color: "hsl(var(--muted-foreground))" }}>{v}</span>}
            />
            <Bar dataKey="2025" name="2025" fill="#6366f1" radius={[4, 4, 0, 0]} />
            <Bar dataKey="2026" name="2026" fill="#22c55e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>

        {/* Tabela */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/30">
                <th className="py-2 pr-3 text-left font-medium text-muted-foreground">Mês</th>
                {MESES_LABEL.map((m) => (
                  <th key={m} className="py-2 px-1 text-center font-medium text-muted-foreground">
                    {m}
                  </th>
                ))}
                <th className="border-l border-border/30 py-2 pl-2 pr-1 text-center text-[10px] font-bold uppercase tracking-wider text-brand-lime">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {([2025, 2026] as const).map((ano) => (
                <tr key={ano} className="border-b border-border/20 last:border-0">
                  <td className="py-2.5 pr-3 font-semibold text-foreground">{ano}</td>
                  {MESES_KEY.map((m) => (
                    <td key={m} className="px-1 py-1.5 text-center">
                      {editando ? (
                        <input
                          type="text"
                          defaultValue={draft[m][ano] === 0 ? "" : String(draft[m][ano])}
                          onBlur={(e) => handleChange(m as MesKey, ano, e.target.value)}
                          placeholder={auto[m][ano] > 0 ? String(Math.round(auto[m][ano])) : "auto"}
                          title="Vazio = usa o faturamento automático. Preencha só para sobrescrever."
                          className={cn(
                            "w-16 rounded border border-border/50 bg-background px-1.5 py-1 text-center text-xs text-foreground",
                            "focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30",
                            "placeholder:text-muted-foreground/40"
                          )}
                        />
                      ) : (
                        <span
                          className={cn(
                            "font-medium",
                            ano === 2026 && view[m][2026] > view[m][2025]
                              ? "text-success"
                              : ano === 2026 && view[m][2026] < view[m][2025]
                              ? "text-destructive"
                              : "text-foreground"
                          )}
                        >
                          {fmt(view[m][ano])}
                        </span>
                      )}
                    </td>
                  ))}
                  {/* Total do ano */}
                  <td className="border-l border-border/30 px-1 py-1.5 text-center">
                    <span
                      className={cn(
                        "font-bold tabular-nums",
                        ano === 2026 && total2026 > total2025
                          ? "text-success"
                          : ano === 2026 && total2026 < total2025
                          ? "text-destructive"
                          : "text-foreground",
                      )}
                    >
                      {fmt(ano === 2025 ? total2025 : total2026)}
                    </span>
                  </td>
                </tr>
              ))}

              {/* linha de variação */}
              <tr>
                <td className="py-2 pr-3 text-[10px] font-medium text-muted-foreground">Δ%</td>
                {MESES_KEY.map((m) => {
                  const v25 = view[m][2025];
                  const v26 = view[m][2026];
                  const delta = v25 === 0 ? null : ((v26 - v25) / v25) * 100;
                  return (
                    <td key={m} className="px-1 py-1 text-center text-[10px]">
                      {delta === null ? (
                        <span className="text-muted-foreground/40">—</span>
                      ) : (
                        <span className={delta >= 0 ? "text-success" : "text-destructive"}>
                          {delta >= 0 ? "+" : ""}{delta.toFixed(1)}%
                        </span>
                      )}
                    </td>
                  );
                })}
                {/* Δ% total do ano */}
                <td className="border-l border-border/30 px-1 py-1 text-center text-[10px]">
                  {totalDeltaPct === null ? (
                    <span className="text-muted-foreground/40">—</span>
                  ) : (
                    <span className={cn("font-bold", totalDeltaPct >= 0 ? "text-success" : "text-destructive")}>
                      {totalDeltaPct >= 0 ? "+" : ""}{totalDeltaPct.toFixed(1)}%
                    </span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Meta do ano + gap para alcançá-la até o fim do ano */}
        <div className="rounded-xl border border-border/20 bg-background/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
                <Target className="h-3.5 w-3.5 text-brand-teal" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
                Meta {ANO_META}
              </span>
            </div>

            <div className="flex flex-wrap items-end gap-5">
              {/* Meta do ano */}
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground/50">Meta do ano</p>
                {editando ? (
                  <input
                    type="text"
                    defaultValue={metaDraft === 0 ? "" : String(metaDraft)}
                    onBlur={(e) => setMetaDraft(parseInput(e.target.value))}
                    placeholder="0"
                    title="Faturamento-alvo para o ano inteiro."
                    className={cn(
                      "mt-0.5 w-32 rounded border border-border/50 bg-background px-2 py-1 text-right text-sm font-bold text-foreground",
                      "focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30",
                      "placeholder:text-muted-foreground/40"
                    )}
                  />
                ) : (
                  <p className="text-sm font-bold tabular-nums text-foreground">
                    {metaView > 0 ? fmt(metaView) : "definir"}
                  </p>
                )}
              </div>

              {/* Realizado no ano */}
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground/50">Realizado</p>
                <p className="text-sm font-bold tabular-nums text-foreground">{fmt(realizadoAno)}</p>
              </div>

              {/* Gap / superávit */}
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground/50">
                  {superavit >= 0 && metaView > 0 ? "Acima da meta" : "Falta p/ meta"}
                </p>
                <p
                  className={cn(
                    "text-base font-extrabold tabular-nums leading-tight",
                    metaView <= 0
                      ? "text-muted-foreground/40"
                      : superavit >= 0
                      ? "text-success"
                      : "text-amber-400"
                  )}
                >
                  {metaView <= 0 ? "—" : superavit >= 0 ? `+${fmt(superavit)}` : fmt(gap)}
                </p>
              </div>
            </div>
          </div>

          {/* Barra de progresso da meta */}
          {metaView > 0 && (
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-accent/25">
                <div
                  className={cn(
                    "h-full rounded-full bg-gradient-to-r transition-all duration-500",
                    superavit >= 0 ? "from-emerald-400 to-green-500" : "from-brand-lime to-brand-lime-dark"
                  )}
                  style={{ width: `${pctMeta}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-muted-foreground/60">
                {pctMeta.toFixed(1)}% da meta atingido
                {superavit >= 0
                  ? ` · meta batida 🎉 (+${fmt(superavit)})`
                  : ` · faltam ${fmt(gap)} até o fim de ${ANO_META}`}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
