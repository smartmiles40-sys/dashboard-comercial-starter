import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Negocio } from "@/hooks/useNegocios";

interface NegociosTableProps {
  negocios: Negocio[];
}

function formatCurrency(value: number | null) {
  if (!value) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "—";
  const iso = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const br = String(dateStr).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[1]}/${br[2]}/${br[3]}`;
  return dateStr;
}

export function NegociosTable({ negocios }: NegociosTableProps) {
  const filtered = negocios.filter((n) => n.nome || n.nome_deal || n.fonte);

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Negócios Recentes</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Expedição</TableHead>
                <TableHead>Fonte</TableHead>
                <TableHead>Resp. Reunião</TableHead>
                <TableHead>Fase</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Data Venda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    Nenhum negócio encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="font-medium">{n.nome_deal || n.nome || "—"}</TableCell>
                    <TableCell>{n.nome_expedicao || "—"}</TableCell>
                    <TableCell>
                      {n.fonte ? (
                        <Badge variant="secondary" className="text-xs font-normal">
                          {n.fonte}
                        </Badge>
                      ) : "—"}
                    </TableCell>
                    <TableCell>{n.responsavel_reuniao || "—"}</TableCell>
                    <TableCell>
                      {n.fase ? (
                        <Badge variant="outline" className="text-xs font-normal">
                          {n.fase.split("/")[0]?.trim()}
                        </Badge>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(n.total)}</TableCell>
                    <TableCell>{formatDate(n.data_venda_realizada || n.data_venda)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
