import { useMemo } from "react";
import { Coins } from "lucide-react";
import { cn } from "@/lib/utils";
import { inMonth } from "@/lib/dateUtils";
import { casaExpedicao } from "@/lib/expedicaoMatch";
import type { Negocio } from "@/hooks/useNegocios";
import type { MetaExpedicaoSpend } from "@/components/dashboard/MetaPanel";

/**
 * ROAS real por expedição — o cruzamento que o Meta sozinho não dá:
 *   gasto do Meta Ads (por expedição)  ×  faturamento/vendas do Bitrix (negocios).
 *
 * ROAS real        = faturamento (negocios) / gasto (Meta)
 * Conversão Meta→Venda = vendas (negocios) / leads (Meta)
 *
 * A ligação Meta↔Bitrix é por expedição: a expedição inferida do nome do
 * anúncio (Meta) casa com `nome_expedicao` do negócio via `casaExpedicao`
 * (tolerante a acento/caixa/separadores).
 */

interface Props {
  porExpedicao?: MetaExpedicaoSpend[];
  negocios: Negocio[] | undefined;
  mesAno: string | undefined;
}

const fmtBRL = (v: number | null) =>
  v == null || !isFinite(v)
    ? "—"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 }).format(v);
const fmtInt = (v: number) => new Intl.NumberFormat("pt-BR").format(Math.round(v));
const fmtPct = (v: number | null) => (v == null || !isFinite(v) ? "—" : v.toFixed(1).replace(".", ",") + "%");

export function RoasExpedicao({ porExpedicao, negocios, mesAno }: Props) {
  const rows = useMemo(() => {
    if (!porExpedicao?.length) return [];
    return porExpedicao
      .map((e) => {
        const vendasArr = (negocios ?? []).filter(
          (n) => n.data_venda && inMonth(n.data_venda, mesAno) && casaExpedicao(n.nome_expedicao, e.expedicao),
        );
        const vendas = vendasArr.length;
        const faturamento = vendasArr.reduce((s, n) => s + (n.total || 0), 0);
        // ROAS/conversão só quando há venda casada no Bitrix — senão "—" (não 0×).
        const roas = e.gasto > 0 && faturamento > 0 ? faturamento / e.gasto : null;
        const conv = e.leads > 0 && vendas > 0 ? (vendas / e.leads) * 100 : null;
        const cplMeta = e.leads > 0 ? e.gasto / e.leads : null;
        return { ...e, vendas, faturamento, roas, conv, cplMeta };
      })
      .sort((a, b) => b.faturamento - a.faturamento || b.gasto - a.gasto);
  }, [porExpedicao, negocios, mesAno]);

  const totalGasto = rows.reduce((s, r) => s + r.gasto, 0);
  const totalFat = rows.reduce((s, r) => s + r.faturamento, 0);
  const roasGeral = totalGasto > 0 ? totalFat / totalGasto : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-sm shadow-brand-lime/20">
            <Coins className="h-3 w-3 text-brand-teal" />
          </div>
          ROAS Real por Expedição
        </h3>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/40">
          gasto Meta × faturamento Bitrix
        </span>
      </div>

      {!rows.length ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground/40">Sem gasto de mídia no mês</p>
      ) : (
        <div className="px-5 pb-5">
          {/* cabeçalho da tabela */}
          <div className="hidden grid-cols-[1.4fr_repeat(5,1fr)] gap-2 border-b border-border/10 pb-2 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/45 sm:grid">
            <span>Expedição</span>
            <span className="text-right">Gasto</span>
            <span className="text-right">Leads</span>
            <span className="text-right">CPL</span>
            <span className="text-right">Faturamento</span>
            <span className="text-right">ROAS</span>
          </div>
          <div className="divide-y divide-border/8">
            {rows.map((r) => (
              <div key={r.expedicao} className="grid grid-cols-3 gap-2 py-2.5 sm:grid-cols-[1.4fr_repeat(5,1fr)] sm:items-center">
                <span className="col-span-3 truncate text-sm font-bold text-foreground sm:col-span-1" title={r.expedicao}>
                  {r.expedicao}
                </span>
                <Cell label="Gasto" value={fmtBRL(r.gasto)} tone="text-rose-300" />
                <Cell label="Leads" value={fmtInt(r.leads)} tone="text-sky-300" />
                <Cell label="CPL" value={fmtBRL(r.cplMeta)} tone="text-amber-300" />
                <Cell label="Fatur." value={fmtBRL(r.faturamento || null)} tone="text-emerald-300" />
                <div className="text-left sm:text-right">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/40 sm:hidden">ROAS</p>
                  <span
                    className={cn(
                      "inline-block rounded-md px-1.5 py-0.5 text-sm font-extrabold tabular-nums",
                      r.roas == null ? "text-muted-foreground/40"
                        : r.roas >= 3 ? "bg-brand-lime/15 text-brand-lime"
                        : r.roas >= 1 ? "bg-amber-500/15 text-amber-300"
                        : "bg-rose-500/15 text-rose-300",
                    )}
                    title={r.conv != null ? `Conversão Meta→Venda: ${fmtPct(r.conv)} · CPL Meta: ${fmtBRL(r.cplMeta)}` : undefined}
                  >
                    {r.roas != null ? `${r.roas.toFixed(1).replace(".", ",")}×` : "—"}
                  </span>
                  {r.conv != null && (
                    <p className="mt-0.5 text-[9px] font-semibold text-muted-foreground/45 sm:text-right">
                      conv. {fmtPct(r.conv)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          {/* rodapé total */}
          <div className="mt-2 flex items-center justify-between border-t border-border/15 pt-2.5 text-xs">
            <span className="font-bold uppercase tracking-wider text-muted-foreground/55">Geral</span>
            <div className="flex items-center gap-4">
              <span className="text-rose-300">{fmtBRL(totalGasto)}</span>
              <span className="text-emerald-300">{fmtBRL(totalFat)}</span>
              <span className={cn("font-extrabold tabular-nums", roasGeral != null && roasGeral >= 3 ? "text-brand-lime" : "text-foreground")}>
                {roasGeral != null ? `${roasGeral.toFixed(1).replace(".", ",")}× ROAS` : "—"}
              </span>
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground/35">
            <span className="font-semibold text-amber-300/60">Gasto · Leads · CPL</span> vêm do Meta (sempre disponível).
            <span className="font-semibold text-emerald-300/60"> Faturamento · ROAS</span> dependem da venda no Bitrix carregar a expedição
            (<code className="text-muted-foreground/50">nome_expedicao</code>) — hoje a maioria vem vazia, por isso aparecem como "—".
          </p>
        </div>
      )}
    </div>
  );
}

function Cell({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="text-left sm:text-right">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/40 sm:hidden">{label}</p>
      <p className={cn("text-sm font-bold tabular-nums leading-tight", tone)}>{value}</p>
    </div>
  );
}
