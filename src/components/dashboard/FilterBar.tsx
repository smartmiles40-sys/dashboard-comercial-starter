import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Zap, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DashboardFilters } from "@/hooks/useDashboardFilters";
import { useFilterOptions } from "@/hooks/useNegocios";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function buildMesOptions(year: number): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  for (let m = 0; m < 12; m++) {
    options.push({
      value: `${year}-${String(m + 1).padStart(2, "0")}`,
      label: `${MESES_PT[m]} ${year}`,
    });
  }
  return options;
}

function buildAnoOptions(): number[] {
  const current = new Date().getUTCFullYear();
  return [current - 1, current, current + 1];
}

interface FilterBarProps {
  filters: DashboardFilters;
  onFilterChange: <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => void;
  onVendaClick?: () => void;
  onReuniaoClick?: () => void;
}

const ALL = "__all__";

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
  width = "w-[148px]",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
  width?: string;
}) {
  const hasValue = value !== "" && value !== ALL;
  return (
    <Select
      value={hasValue ? value : ALL}
      onValueChange={(v) => onChange(v === ALL ? "" : v)}
    >
      <SelectTrigger
        className={cn(
          width,
          "h-9 rounded-xl border-border/20 bg-accent/20 backdrop-blur-sm text-xs font-semibold",
          "transition-all duration-300 hover:border-border/40 hover:bg-accent/40",
          "focus:ring-2 focus:ring-brand-lime/30 focus:ring-offset-0 focus:border-brand-lime/40",
          hasValue ? "text-foreground border-brand-lime/25" : "text-muted-foreground/60",
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        className="rounded-xl border-border/20 bg-card/95 backdrop-blur-xl shadow-2xl shadow-brand-lime/10"
        position="popper"
        sideOffset={6}
      >
        <SelectItem
          value={ALL}
          className="rounded-lg text-xs font-semibold text-muted-foreground/70 focus:bg-accent/50 focus:text-foreground"
        >
          {placeholder}
        </SelectItem>
        {options.map((o) => (
          <SelectItem
            key={o.value}
            value={o.value}
            className="rounded-lg text-xs font-semibold focus:bg-brand-lime/15 focus:text-foreground data-[state=checked]:bg-brand-lime/20 data-[state=checked]:text-foreground"
          >
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FilterBar({ filters, onFilterChange, onVendaClick, onReuniaoClick }: FilterBarProps) {
  const { data: options } = useFilterOptions();
  const anoOptions = useMemo(() => buildAnoOptions(), []);
  const anoSelecionado = useMemo(() => {
    const fromFilter = filters.mes_ano?.slice(0, 4);
    return fromFilter ? Number(fromFilter) : new Date().getUTCFullYear();
  }, [filters.mes_ano]);
  const mesOptions = useMemo(() => buildMesOptions(anoSelecionado), [anoSelecionado]);

  const handleAnoChange = (novoAno: string) => {
    if (!novoAno) {
      onFilterChange("mes_ano", undefined);
      return;
    }
    const mesAtual = filters.mes_ano?.slice(5, 7) ?? String(new Date().getUTCMonth() + 1).padStart(2, "0");
    onFilterChange("mes_ano", `${novoAno}-${mesAtual}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border/10 bg-card/40 backdrop-blur-xl p-2.5">
      <FilterSelect
        value={String(anoSelecionado)}
        onChange={handleAnoChange}
        placeholder="Ano"
        width="w-[110px]"
        options={anoOptions.map((y) => ({ value: String(y), label: String(y) }))}
      />

      <FilterSelect
        value={filters.mes_ano ?? ""}
        onChange={(v) => onFilterChange("mes_ano", v || undefined)}
        placeholder="Todos os meses"
        width="w-[160px]"
        options={mesOptions}
      />

      {options?.lead_fontes && options.lead_fontes.length > 0 && (
        <FilterSelect
          value={filters.lead_fonte ?? ""}
          onChange={(v) => onFilterChange("lead_fonte", v || undefined)}
          placeholder="Nome"
          width="w-[180px]"
          options={options.lead_fontes.map((f) => ({ value: f, label: f }))}
        />
      )}

      <div className="ml-auto flex items-center gap-2">
        <Button
          size="sm"
          className="h-9 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white text-xs font-bold shadow-lg shadow-rose-500/25 hover:shadow-rose-500/40 hover:from-rose-400 hover:to-red-500 transition-all duration-300 border-0"
          onClick={onVendaClick}
        >
          <Zap className="mr-1.5 h-3.5 w-3.5" />
          VENDAAAA!
        </Button>
        <Button
          size="sm"
          className="h-9 rounded-xl bg-gradient-to-r from-fuchsia-500 to-pink-600 text-white text-xs font-bold shadow-lg shadow-fuchsia-500/25 hover:shadow-fuchsia-500/40 hover:from-fuchsia-400 hover:to-pink-500 transition-all duration-300 border-0"
          onClick={onReuniaoClick}
        >
          <CalendarCheck className="mr-1.5 h-3.5 w-3.5" />
          Reunião!
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 rounded-xl text-xs font-semibold border-border/15 bg-accent/15 hover:bg-accent/30 transition-all duration-300"
        >
          Comercial
        </Button>
      </div>
    </div>
  );
}
