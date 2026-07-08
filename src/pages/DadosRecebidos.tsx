import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useNegocios, useFilterOptions } from "@/hooks/useNegocios";
import { useCurrentMonth } from "@/hooks/useCurrentMonth";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/use-toast";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { dataAgendamentoBase, temAgendamento } from "@/lib/agendamentoBase";
import {
  ArrowLeft, Search, Users, CheckCircle2, Calendar, DollarSign, TrendingUp,
  Presentation, X, ChevronDown, UserX, ChevronLeft, ChevronRight, AlertTriangle,
  Download, Pencil, ArrowUp, ArrowDown, Filter, Trash2, Loader2,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Negocio } from "@/hooks/useNegocios";

// ─── Constantes ──────────────────────────────────────────────────────────────

const MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

// ─── Formatadores ────────────────────────────────────────────────────────────

function fmtBRL(v: number | null | undefined) {
  if (v == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
}

function fmtDate(s: string | null | undefined) {
  if (!s) return null;
  const str = String(s);
  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const br = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[1]}/${br[2]}/${br[3]}`;
  return null;
}

function inMonth(dateStr: string | null | undefined, mesAno: string): boolean {
  if (!dateStr) return false;
  const s = String(dateStr);
  if (s.startsWith(mesAno)) return true; // ISO
  // DD/MM/YYYY
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2]}` === mesAno;
  return false;
}

function isVendaSuspeita(n: Negocio): boolean {
  const fase = (n.fase || "").toLowerCase();
  const ehFaseVenda = fase === "venda realizada" || fase.includes("vendas realizadas");
  const semValor = n.total == null || Number(n.total) === 0;
  return ehFaseVenda && semValor;
}

function temVendaValida(n: Negocio): boolean {
  return !!n.data_venda && n.total != null && Number(n.total) > 0;
}

// ─── Sub-componentes ─────────────────────────────────────────────────────────

function MonthPills({
  mesAno, ano, onChange, onAnoChange,
}: {
  mesAno: string; // "" para todos, ou "YYYY-MM"
  ano: number;
  onChange: (v: string) => void;
  onAnoChange: (a: number) => void;
}) {
  const mesAtual = useCurrentMonth();
  const mesCorrente = Number(mesAtual.slice(5, 7));
  const anoCorrente = Number(mesAtual.slice(0, 4));

  return (
    <div className="rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">
          <Calendar className="h-3 w-3" /> Período
        </span>

        <div className="flex items-center gap-1 rounded-lg border border-border/15 bg-background/40 px-1 py-0.5">
          <button
            onClick={() => onAnoChange(ano - 1)}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2 text-xs font-bold tabular-nums">{ano}</span>
          <button
            onClick={() => onAnoChange(ano + 1)}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <PillButton
          active={!mesAno}
          onClick={() => onChange("")}
        >
          Todos
        </PillButton>
        {MESES_PT.map((nome, idx) => {
          const mm = String(idx + 1).padStart(2, "0");
          const value = `${ano}-${mm}`;
          const active = mesAno === value;
          const isAtual = ano === anoCorrente && idx + 1 === mesCorrente;
          return (
            <PillButton key={value} active={active} onClick={() => onChange(value)} highlight={isAtual && !active}>
              {nome}
              <span className="ml-1 text-[9px] opacity-60 tabular-nums">{String(ano).slice(2)}</span>
            </PillButton>
          );
        })}
      </div>
    </div>
  );
}

function PillButton({
  children, active, onClick, highlight,
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-full text-[11px] font-bold transition-all duration-200",
        active
          ? "bg-gradient-to-br from-brand-lime to-brand-lime-dark text-brand-teal shadow-lg shadow-brand-lime/25"
          : highlight
            ? "bg-accent/40 text-foreground ring-1 ring-brand-lime/30 hover:bg-accent/60"
            : "bg-accent/15 text-muted-foreground hover:bg-accent/30 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

const ALL_VALUE = "__all__";

function FancySelect({
  label, value, options, onChange, icon, width = "w-[160px]",
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  icon?: React.ReactNode;
  width?: string;
}) {
  const hasValue = value !== "" && value !== ALL_VALUE;
  return (
    <Select
      value={hasValue ? value : ALL_VALUE}
      onValueChange={(v) => onChange(v === ALL_VALUE ? "" : v)}
    >
      <SelectTrigger
        className={cn(
          width,
          "h-9 rounded-xl border bg-background/60 backdrop-blur-sm text-xs font-semibold",
          "transition-all duration-300 hover:bg-accent/30",
          "focus:ring-2 focus:ring-brand-lime/30 focus:ring-offset-0",
          hasValue
            ? "text-foreground border-brand-lime/40 bg-brand-lime/5 shadow-sm shadow-brand-lime/10"
            : "text-muted-foreground border-border/30 hover:border-border/60",
          icon && "pl-7",
        )}
      >
        {icon && (
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>
        )}
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent
        className="rounded-xl border-border/20 bg-card/95 backdrop-blur-xl shadow-2xl shadow-brand-lime/10 max-h-[320px]"
        position="popper"
        sideOffset={6}
      >
        <SelectItem
          value={ALL_VALUE}
          className="rounded-lg text-xs font-semibold text-muted-foreground/70 focus:bg-accent/50 focus:text-foreground"
        >
          Todos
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

function SummaryCard({
  label, value, sub, color, icon: Icon, alert,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  icon: React.ElementType;
  alert?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card/60 backdrop-blur-xl p-3 flex flex-col gap-1 transition-all",
        alert
          ? "border-amber-500/40 ring-1 ring-amber-500/20 shadow-lg shadow-amber-500/5"
          : "border-border/10 hover:border-border/25",
      )}
    >
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className={cn("h-3.5 w-3.5", alert && "text-amber-500")} />
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
      </div>
      <p className={cn("text-xl font-bold leading-tight", color)}>{value}</p>
      {sub && <span className="text-[10px] text-muted-foreground leading-none">{sub}</span>}
    </div>
  );
}

function SummaryBar({ data }: { data: Negocio[] }) {
  const total       = data.length;
  const mqls        = data.filter((n) => n.data_mql).length;
  const sqls        = data.filter((n) => n.data_sql).length;
  const agendados   = data.filter(temAgendamento).length;
  const noShows     = data.filter((n) => n.data_noshow || n.no_show).length;
  const reunioes    = data.filter((n) => n.data_reuniao_realizada && !n.data_noshow && !n.no_show).length;
  const vendas      = data.filter(temVendaValida).length;
  const faturamento = data.filter(temVendaValida).reduce((s, n) => s + (n.total || 0), 0);
  const suspeitas   = data.filter(isVendaSuspeita).length;

  const totalPresenca = reunioes + noShows;
  const showUpRate    = totalPresenca > 0 ? Math.round((reunioes / totalPresenca) * 100) : null;
  const noShowRate    = totalPresenca > 0 ? Math.round((noShows  / totalPresenca) * 100) : null;

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-9">
      <SummaryCard label="Registros"   value={total}                 color="text-foreground"           icon={Users} />
      <SummaryCard label="MQL"         value={mqls}                  color="text-yellow-500"            icon={TrendingUp} />
      <SummaryCard label="SQL"         value={sqls}                  color="text-lime-500"              icon={CheckCircle2} />
      <SummaryCard label="Agendados"   value={agendados}             color="text-sky-400"               icon={Calendar} />
      <SummaryCard label="Reuniões"    value={reunioes}              color="text-violet-400"            icon={Presentation}
        sub={showUpRate != null ? `${showUpRate}% show-up` : undefined} />
      <SummaryCard label="No-Show"     value={noShows}               color="text-destructive"           icon={UserX}
        sub={noShowRate != null ? `${noShowRate}% no-show` : undefined} />
      <SummaryCard label="Vendas"      value={vendas}                color="text-success"               icon={CheckCircle2} />
      <SummaryCard label="Faturamento" value={fmtBRL(faturamento)}   color="text-success font-semibold" icon={DollarSign} />
      <SummaryCard label="Suspeitas"   value={suspeitas}             color={suspeitas > 0 ? "text-amber-500" : "text-muted-foreground/40"} icon={AlertTriangle}
        sub={suspeitas > 0 ? "fase=Venda Realizada s/ valor" : "ingestão saudável"} alert={suspeitas > 0} />
    </div>
  );
}

// ─── Sort ────────────────────────────────────────────────────────────────────

type SortKey = "id" | "nome" | "pipeline" | "sdr" | "responsavel" | "mql" | "sql" | "agend" | "marcou" | "reuniao" | "noshow" | "venda" | "valor" | "fase";
type SortDir = "asc" | "desc";

function getSortValue(n: Negocio, key: SortKey): string | number {
  switch (key) {
    case "id":          return Number(n.bitrix_id) || 0;
    case "nome":        return (n.nome || n.nome_deal || "").toLowerCase();
    case "pipeline":    return (n.pipeline || "").toLowerCase();
    case "sdr":         return (n.sdr || "").toLowerCase();
    case "responsavel": return (n.responsavel_reuniao || "").toLowerCase();
    case "mql":         return n.data_mql || "";
    case "sql":         return n.data_sql || "";
    case "agend":       return n.data_agendamento || "";
    case "marcou":      return n.data_quando_agendou || "";
    case "reuniao":     return n.data_reuniao_realizada || "";
    case "noshow":      return n.data_noshow || (n.no_show ? "1" : "");
    case "venda":       return n.data_venda || "";
    case "valor":       return Number(n.total) || 0;
    case "fase":        return (n.fase || "").toLowerCase();
  }
}

function SortableHeader({
  label, sortKey, currentKey, dir, onSort, align = "left", color,
}: {
  label: string;
  sortKey: SortKey;
  currentKey: SortKey | null;
  dir: SortDir;
  onSort: (k: SortKey) => void;
  align?: "left" | "center" | "right";
  color?: string;
}) {
  const active = currentKey === sortKey;
  return (
    <th
      onClick={() => onSort(sortKey)}
      className={cn(
        "px-3 py-2.5 text-[10px] font-semibold uppercase tracking-widest whitespace-nowrap cursor-pointer select-none",
        "transition-colors hover:bg-accent/30",
        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
        active ? "text-foreground" : color || "text-muted-foreground",
      )}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active
          ? dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
          : <span className="opacity-0 group-hover:opacity-30">↕</span>
        }
      </span>
    </th>
  );
}

// ─── Célula com edição inline do valor ───────────────────────────────────────

function EditableValueCell({ n }: { n: Negocio }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(n.total != null ? String(n.total) : "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  async function commit() {
    const trimmed = value.trim().replace(",", ".");
    const parsed = trimmed === "" ? null : Number(trimmed);
    if (trimmed !== "" && (!isFinite(parsed!) || parsed! < 0)) {
      toast({ title: "Valor inválido", variant: "destructive" });
      setEditing(false);
      return;
    }
    if (parsed === n.total) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("negocios")
        .update({ total: parsed })
        .eq("id", n.id);
      if (error) throw error;
      toast({ title: "Valor atualizado", description: fmtBRL(parsed) });
      queryClient.invalidateQueries({ queryKey: ["negocios"] });
    } catch (e) {
      toast({ title: "Erro ao salvar", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <td className="px-3 py-2.5 text-right whitespace-nowrap">
        <input
          ref={inputRef}
          type="number"
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          className="w-24 rounded-md border border-brand-lime/50 bg-background/80 px-2 py-1 text-right text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-lime/40"
          disabled={saving}
        />
      </td>
    );
  }

  const suspeita = isVendaSuspeita(n);
  return (
    <td
      className="px-3 py-2.5 text-right whitespace-nowrap cursor-pointer group"
      onClick={() => setEditing(true)}
      title="Clique para editar"
    >
      <span className="inline-flex items-center justify-end gap-1.5">
        {n.total != null && Number(n.total) > 0
          ? <span className="font-semibold text-success">{fmtBRL(n.total)}</span>
          : suspeita
            ? <span className="text-amber-500 font-semibold">⚠ —</span>
            : <span className="text-muted-foreground/30">—</span>}
        <Pencil className="h-3 w-3 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
      </span>
    </td>
  );
}

// ─── Botão de deletar com confirmação ────────────────────────────────────────

function DeleteButton({ n }: { n: Negocio }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  async function handleDelete() {
    setDeleting(true);
    try {
      const { error } = await supabase.from("negocios").delete().eq("id", n.id);
      if (error) throw error;
      toast({ title: "Registro apagado", description: `${n.nome || n.nome_deal || n.bitrix_id} removido do banco` });
      queryClient.invalidateQueries({ queryKey: ["negocios"] });
      queryClient.invalidateQueries({ queryKey: ["filter-options"] });
      setOpen(false);
    } catch (e) {
      toast({ title: "Erro ao apagar", description: (e as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <button
          className="rounded-md p-1.5 text-muted-foreground/40 hover:bg-destructive/15 hover:text-destructive transition-colors"
          title="Apagar registro"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar este registro?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>
                <span className="font-bold text-foreground">{n.nome || n.nome_deal || n.bitrix_id}</span>
                {n.responsavel_reuniao && <> · resp. <span className="text-foreground">{n.responsavel_reuniao}</span></>}
                {n.total != null && Number(n.total) > 0 && <> · {fmtBRL(n.total)}</>}
              </p>
              <p className="text-xs">
                Pipeline: {n.pipeline || "—"} · Fase: {n.fase || "—"}
                {n.bitrix_id && <> · bitrix_id <span className="font-mono">{n.bitrix_id}</span></>}
              </p>
              <p className="text-xs text-amber-500/90 mt-2">
                ⚠ Ação irreversível — vai apagar do Supabase. Se o Make/Bitrix re-enviar o
                mesmo `bitrix_id`, o registro volta a aparecer.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => { e.preventDefault(); handleDelete(); }}
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Apagando…</> : "Apagar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Linha da tabela ─────────────────────────────────────────────────────────

function DateCell({ value, color }: { value: string | null | undefined; color: string }) {
  const d = fmtDate(value);
  return d
    ? <span className={cn("font-medium tabular-nums", color)}>{d}</span>
    : <span className="text-muted-foreground/30">—</span>;
}

function TableRow({ n, index }: { n: Negocio; index: number }) {
  const suspeita = isVendaSuspeita(n);
  const nome = n.nome_deal || n.nome || n.nome_expedicao || n.crm_id || n.id;
  const pipelineLabel = (n.pipeline || "").replace(" - Se tu for eu vou", "").trim() || "—";

  return (
    <tr
      className={cn(
        "border-b border-border/20 transition-colors text-sm",
        suspeita ? "bg-amber-500/5 hover:bg-amber-500/10" : "hover:bg-accent/30",
        !suspeita && index % 2 === 1 && "bg-card/50",
      )}
    >
      {/* ID */}
      <td className="px-3 py-2.5 whitespace-nowrap">
        <span className="font-mono text-[10px] text-muted-foreground">{n.bitrix_id || "—"}</span>
      </td>

      {/* Nome */}
      <td className="px-3 py-2.5 max-w-[180px]">
        <span className="font-medium text-foreground truncate block">{n.nome || nome}</span>
      </td>

      {/* Pipeline */}
      <td className="px-3 py-2.5 whitespace-nowrap max-w-[140px]">
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] font-normal truncate max-w-full",
            (n.pipeline || "").toLowerCase().startsWith("comercial")
              ? "border-emerald-500/30 text-emerald-400"
              : "border-amber-500/30 text-amber-400",
          )}
        >
          {pipelineLabel}
        </Badge>
      </td>

      {/* SDR */}
      <td className="px-3 py-2.5 whitespace-nowrap">
        {n.sdr
          ? <Badge variant="outline" className="text-[10px] font-normal border-sky-500/30 text-sky-400">{n.sdr}</Badge>
          : <span className="text-muted-foreground/30">—</span>}
      </td>

      {/* Responsável */}
      <td className="px-3 py-2.5 whitespace-nowrap">
        {n.responsavel_reuniao
          ? <Badge variant="outline" className="text-[10px] font-normal border-violet-500/30 text-violet-400">{n.responsavel_reuniao}</Badge>
          : <span className="text-muted-foreground/30">—</span>}
      </td>

      <td className="px-3 py-2.5 text-center whitespace-nowrap"><DateCell value={n.data_mql}                color="text-yellow-500" /></td>
      <td className="px-3 py-2.5 text-center whitespace-nowrap"><DateCell value={n.data_sql}                color="text-lime-500" /></td>
      <td className="px-3 py-2.5 text-center whitespace-nowrap"><DateCell value={n.data_agendamento}        color="text-sky-400" /></td>
      <td className="px-3 py-2.5 text-center whitespace-nowrap"><DateCell value={n.data_quando_agendou}     color="text-cyan-400" /></td>
      <td className="px-3 py-2.5 text-center whitespace-nowrap"><DateCell value={n.data_reuniao_realizada}  color="text-violet-400" /></td>

      {/* No-Show */}
      <td className="px-3 py-2.5 text-center whitespace-nowrap">
        {n.data_noshow
          ? <DateCell value={n.data_noshow} color="text-destructive" />
          : n.no_show
            ? <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold text-destructive">
                <UserX className="h-3 w-3" /> NS
              </span>
            : <span className="text-muted-foreground/30">—</span>}
      </td>

      <td className="px-3 py-2.5 text-center whitespace-nowrap"><DateCell value={n.data_venda} color="text-success" /></td>

      {/* Valor (editável) */}
      <EditableValueCell n={n} />

      {/* Fase */}
      <td className="px-3 py-2.5 whitespace-nowrap max-w-[130px]">
        {n.fase
          ? <span className={cn("text-[10px] truncate block", suspeita ? "text-amber-500 font-medium" : "text-muted-foreground")}>
              {n.fase.split("/").pop()?.trim() || n.fase}
            </span>
          : <span className="text-muted-foreground/30">—</span>}
      </td>

      {/* Ações */}
      <td className="px-3 py-2.5 text-center whitespace-nowrap">
        <DeleteButton n={n} />
      </td>
    </tr>
  );
}

// ─── Export CSV ──────────────────────────────────────────────────────────────

function exportToCSV(rows: Negocio[], filename: string) {
  const headers = [
    "bitrix_id", "nome", "pipeline", "fase", "sdr", "responsavel_reuniao",
    "data_mql", "data_sql", "data_agendamento", "data_quando_agendou",
    "data_reuniao_realizada", "data_noshow", "no_show", "data_venda",
    "total", "fonte", "lead_fonte",
  ];
  const escape = (v: unknown) => {
    if (v == null) return "";
    const s = String(v).replace(/"/g, '""');
    return /[",\n;]/.test(s) ? `"${s}"` : s;
  };
  const csv = [
    headers.join(";"),
    ...rows.map((n) => headers.map((h) => escape((n as unknown as Record<string, unknown>)[h])).join(";")),
  ].join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Página principal ───────────────────────────────────────────────────────

type StatusFilter = "" | "venda_valida" | "venda_suspeita" | "sem_venda";

export default function DadosRecebidos() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();
  const mesAtual = useCurrentMonth();

  // Filtros
  const [search, setSearch] = useState("");
  const [mesAno, setMesAno] = useState<string>(mesAtual);
  const [ano, setAno] = useState(Number(mesAtual.slice(0, 4)));
  const [sdr, setSdr] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [pipeline, setPipeline] = useState("");
  const [fonte, setFonte] = useState("");
  const [origem, setOrigem] = useState("");
  const [etapa, setEtapa] = useState<"" | "mql" | "sql" | "agendamento" | "reuniao" | "noshow" | "venda">("");
  const [status, setStatus] = useState<StatusFilter>("");

  // Sort
  const [sortKey, setSortKey] = useState<SortKey | null>("id");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  function handleSort(k: SortKey) {
    if (sortKey === k) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(k);
      setSortDir("desc");
    }
  }

  const { data: negocios, isLoading } = useNegocios();
  const { data: options } = useFilterOptions();

  const filtered = useMemo(() => {
    if (!negocios) return [];
    let list = negocios.filter((n) => {
      if (mesAno) {
        // Considera o mês via QUALQUER coluna de data preenchida (created_at como fallback)
        const datas = [
          n.data_inicio, n.data_mql, n.data_sql, n.data_agendamento, n.data_quando_agendou,
          n.data_reuniao_realizada, n.data_venda, n.data_noshow,
          n.created_at,
        ];
        if (!datas.some((d) => inMonth(d, mesAno))) return false;
      }
      if (sdr         && n.sdr                 !== sdr)         return false;
      if (responsavel && n.responsavel_reuniao !== responsavel) return false;
      if (pipeline    && n.pipeline            !== pipeline)    return false;
      if (fonte       && n.fonte !== fonte && n.utm_source !== fonte) return false;
      if (origem      && n.origem_marketing !== origem)              return false;

      if (etapa === "mql"         && !n.data_mql)                 return false;
      if (etapa === "sql"         && !n.data_sql)                 return false;
      if (etapa === "agendamento" && !(mesAno ? dataAgendamentoBase(n, mesAno) : temAgendamento(n))) return false;
      if (etapa === "reuniao"     && !n.data_reuniao_realizada)   return false;
      if (etapa === "noshow"      && !n.data_noshow && !n.no_show) return false;
      if (etapa === "venda"       && !n.data_venda)               return false;

      if (status === "venda_valida"   && !temVendaValida(n))  return false;
      if (status === "venda_suspeita" && !isVendaSuspeita(n)) return false;
      if (status === "sem_venda"      && (n.data_venda || isVendaSuspeita(n))) return false;

      if (search) {
        const q = search.toLowerCase();
        const nome = (n.nome_deal || n.nome || n.nome_expedicao || "").toLowerCase();
        if (
          !nome.includes(q) &&
          !(n.bitrix_id || "").toLowerCase().includes(q) &&
          !(n.sdr || "").toLowerCase().includes(q) &&
          !(n.responsavel_reuniao || "").toLowerCase().includes(q) &&
          !(n.fonte || "").toLowerCase().includes(q)
        ) return false;
      }
      return true;
    });

    if (sortKey) {
      const k = sortKey;
      const sign = sortDir === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        const va = getSortValue(a, k);
        const vb = getSortValue(b, k);
        if (va < vb) return -1 * sign;
        if (va > vb) return  1 * sign;
        return 0;
      });
    }
    return list;
  }, [negocios, mesAno, sdr, responsavel, pipeline, fonte, origem, etapa, status, search, sortKey, sortDir]);

  const hasFilters = sdr || responsavel || pipeline || fonte || origem || etapa || status || search || mesAno;

  function clearFilters() {
    setSearch(""); setSdr(""); setResponsavel(""); setPipeline(""); setFonte(""); setOrigem("");
    setEtapa(""); setStatus(""); setMesAno("");
  }

  const periodoLabel = mesAno
    ? `${MESES_PT[Number(mesAno.slice(5, 7)) - 1]}-${mesAno.slice(0, 4)}`
    : "Todos";

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={cn("flex-1 transition-all duration-300 p-5 md:p-6 space-y-4 overflow-x-hidden", sidebarCollapsed ? "ml-16" : "ml-56")}>

        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="eyebrow">Controle de funil</div>
              <h1 className="mt-0.5 font-display text-xl tracking-tight text-foreground md:text-2xl">
                Dados <span className="serif-italic text-brand-lime">Recebidos</span>
              </h1>
            </div>
          </div>

          <button
            onClick={() => exportToCSV(filtered, `dados-recebidos-${periodoLabel}.csv`)}
            disabled={filtered.length === 0}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all",
              "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/60",
              "disabled:opacity-30 disabled:cursor-not-allowed",
            )}
          >
            <Download className="h-3.5 w-3.5" />
            CSV ({filtered.length})
          </button>
        </div>

        {/* Filtro de mês */}
        <MonthPills mesAno={mesAno} ano={ano} onChange={setMesAno} onAnoChange={setAno} />

        {/* Filtros secundários */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl p-3">
          {/* Busca */}
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar nome, bitrix_id, SDR..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-8 text-xs border-border/30 bg-background/60"
            />
          </div>

          <FancySelect
            label="SDR"
            value={sdr}
            options={(options?.sdrs ?? []).map((s) => ({ value: s, label: s }))}
            onChange={setSdr}
            icon={<Users className="h-3 w-3" />}
          />

          <FancySelect
            label="Responsável"
            value={responsavel}
            options={(options?.responsaveis ?? []).map((s) => ({ value: s, label: s }))}
            onChange={setResponsavel}
            icon={<Presentation className="h-3 w-3" />}
          />

          <FancySelect
            label="Pipeline"
            value={pipeline}
            options={(options?.pipelines ?? []).map((s) => ({ value: s, label: s }))}
            onChange={setPipeline}
            icon={<Filter className="h-3 w-3" />}
          />

          <FancySelect
            label="Fonte"
            value={fonte}
            options={(options?.fontes ?? []).map((s) => ({ value: s, label: s }))}
            onChange={setFonte}
          />

          <FancySelect
            label="Origem (Mkt)"
            value={origem}
            options={(options?.origens ?? []).map((s) => ({ value: s, label: s }))}
            onChange={setOrigem}
          />

          <FancySelect
            label="Etapa"
            value={etapa}
            options={[
              { value: "mql",         label: "MQL" },
              { value: "sql",         label: "SQL" },
              { value: "agendamento", label: "Agendados" },
              { value: "reuniao",     label: "Reunião realizada" },
              { value: "noshow",      label: "No-Show" },
              { value: "venda",       label: "Venda" },
            ]}
            onChange={(v) => setEtapa(v as typeof etapa)}
          />

          <FancySelect
            label="Status"
            value={status}
            options={[
              { value: "venda_valida",   label: "✓ Venda válida" },
              { value: "venda_suspeita", label: "⚠ Venda suspeita" },
              { value: "sem_venda",      label: "Sem venda" },
            ]}
            onChange={(v) => setStatus(v as StatusFilter)}
          />

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-destructive/30 px-2.5 py-1.5 text-[11px] font-bold text-destructive hover:bg-destructive/10 transition-colors"
            >
              <X className="h-3 w-3" />
              Limpar
            </button>
          )}

          <span className="ml-auto text-xs text-muted-foreground">
            {isLoading ? "Carregando..." : `${filtered.length} registro${filtered.length !== 1 ? "s" : ""}`}
          </span>
        </div>

        {/* Sumário */}
        {isLoading
          ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-9">{[...Array(9)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
          : <SummaryBar data={filtered} />
        }

        {/* Tabela */}
        <div className="rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse text-sm group">
            <thead>
              <tr className="border-b border-border/20 bg-accent/10">
                <SortableHeader label="ID"          sortKey="id"          currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHeader label="Nome"        sortKey="nome"        currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHeader label="Pipeline"    sortKey="pipeline"    currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHeader label="SDR"         sortKey="sdr"         currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHeader label="Resp."       sortKey="responsavel" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHeader label="MQL"         sortKey="mql"         currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-yellow-500" />
                <SortableHeader label="SQL"         sortKey="sql"         currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-lime-500" />
                <SortableHeader label="Agend."      sortKey="agend"       currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-sky-400" />
                <SortableHeader label="Marcou em"   sortKey="marcou"      currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-cyan-400" />
                <SortableHeader label="Reunião"     sortKey="reuniao"     currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-violet-400" />
                <SortableHeader label="No-Show"     sortKey="noshow"      currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-destructive" />
                <SortableHeader label="Dt. Venda"   sortKey="venda"       currentKey={sortKey} dir={sortDir} onSort={handleSort} align="center" color="text-success" />
                <SortableHeader label="Valor"       sortKey="valor"       currentKey={sortKey} dir={sortDir} onSort={handleSort} align="right"  color="text-success" />
                <SortableHeader label="Fase"        sortKey="fase"        currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <th className="px-3 py-2.5 text-center text-[10px] font-semibold uppercase tracking-widest whitespace-nowrap text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? [...Array(8)].map((_, i) => (
                    <tr key={i} className="border-b border-border/20">
                      {[...Array(15)].map((_, j) => (
                        <td key={j} className="px-3 py-2.5"><Skeleton className="h-4 w-full" /></td>
                      ))}
                    </tr>
                  ))
                : filtered.length === 0
                  ? (
                    <tr>
                      <td colSpan={15} className="py-16 text-center text-sm text-muted-foreground">
                        Nenhum registro encontrado com os filtros aplicados.
                      </td>
                    </tr>
                  )
                  : filtered.map((n, i) => <TableRow key={n.id} n={n} index={i} />)
              }
            </tbody>
          </table>
        </div>

      </main>
    </div>
  );
}
