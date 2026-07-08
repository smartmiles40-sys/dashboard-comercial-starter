import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { mesLabel } from "@/lib/dateUtils";

/** Seletor de mês para filtrar os KPIs. "todos" = ano inteiro. */
export function MonthPicker({
  meses,
  value,
  onChange,
}: {
  meses: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[150px]">
        <SelectValue placeholder="Mês" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="todos">Todos os meses</SelectItem>
        {meses.map((m) => (
          <SelectItem key={m} value={m}>
            {mesLabel(m)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
