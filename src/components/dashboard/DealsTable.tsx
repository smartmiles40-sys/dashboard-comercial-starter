import type { Negocio } from "@/hooks/useNegocios";
import { brl } from "@/lib/kpis";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const TOM_FASE: Record<string, string> = {
  Ganho: "bg-brand-lime/15 text-brand-lime",
  "No-show": "bg-red-500/15 text-red-400",
};

/** Tabela dos negócios mais recentes. */
export function DealsTable({ negocios, limite = 8 }: { negocios: Negocio[]; limite?: number }) {
  const linhas = [...negocios]
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
    .slice(0, limite);

  return (
    <div className="rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5">
      <p className="eyebrow mb-3">Negócios recentes</p>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Negócio</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Vendedor</TableHead>
              <TableHead>Fase</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.map((n) => (
              <TableRow key={n.id}>
                <TableCell className="font-medium text-foreground">{n.nome}</TableCell>
                <TableCell className="text-muted-foreground">{n.fonte}</TableCell>
                <TableCell className="text-muted-foreground">{n.vendedor}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={TOM_FASE[n.fase ?? ""] ?? ""}>
                    {n.fase}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums text-foreground">
                  {n.venda ? brl(n.valor) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
