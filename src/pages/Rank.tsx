import { useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DemoBanner } from "@/components/dashboard/DemoBanner";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useNegocios } from "@/hooks/useNegocios";
import { mesesDisponiveis, negociosNoMes } from "@/lib/dateUtils";
import { porVendedor, brl } from "@/lib/kpis";
import { cn } from "@/lib/utils";

const MEDALHA = ["🥇", "🥈", "🥉"];

export default function Rank() {
  const { data: negocios } = useNegocios();
  const [mes, setMes] = useState<string>("todos");

  const meses = useMemo(() => mesesDisponiveis(negocios ?? []), [negocios]);
  const ranking = useMemo(() => porVendedor(negociosNoMes(negocios ?? [], mes)), [negocios, mes]);
  const podio = ranking.slice(0, 3);

  return (
    <DashboardLayout>
      <PageHeader icon={Trophy} eyebrow="Ranking" title="Rank" titleAccent="do time">
        <MonthPicker meses={meses} value={mes} onChange={setMes} />
      </PageHeader>

      <DemoBanner />

      {/* Pódio */}
      <div className="grid gap-3 sm:grid-cols-3">
        {podio.map((v, i) => (
          <div
            key={v.vendedor}
            className={cn(
              "rounded-lg border bg-card/55 p-5 text-center backdrop-blur-xl",
              i === 0 ? "border-brand-lime/30 shadow-lg shadow-brand-lime/10" : "border-border/10",
            )}
          >
            <div className="text-3xl">{MEDALHA[i]}</div>
            <p className="mt-2 font-display text-lg text-foreground">{v.vendedor}</p>
            <p className="mt-1 font-display text-xl text-brand-lime">{brl(v.faturamento)}</p>
            <p className="text-xs text-muted-foreground">{v.vendas} vendas</p>
          </div>
        ))}
      </div>

      {/* Placar geral */}
      <div className="rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5">
        <p className="eyebrow mb-3">Placar geral</p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead className="text-right">Reuniões</TableHead>
                <TableHead className="text-right">Vendas</TableHead>
                <TableHead className="text-right">Faturamento</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ranking.map((v, i) => (
                <TableRow key={v.vendedor}>
                  <TableCell className="font-bold text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium text-foreground">{v.vendedor}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{v.reunioes}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{v.vendas}</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold text-foreground">{brl(v.faturamento)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </DashboardLayout>
  );
}
