import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Search, Download, Users } from "lucide-react";
import { classificarOrigem, ORIGEM_TOKENS, type LeadOrigem } from "@/lib/leadOrigem";
import type { Negocio } from "@/hooks/useNegocios";

export type StageKey = "leads" | "mqls" | "sqls" | "vendas";

interface Props {
  open: boolean;
  onClose: () => void;
  stageKey: StageKey;
  label: string;
  registros: Negocio[];
}

const DATE_FIELD: Record<StageKey, keyof Negocio> = {
  leads: "data_inicio",
  mqls: "data_mql",
  sqls: "data_sql",
  vendas: "data_venda",
};

function fmtData(v: unknown): string {
  if (!v || typeof v !== "string") return "—";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

function fmtBRL(v: number | null | undefined): string {
  if (v == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
}

type FiltroOrigem = "todos" | LeadOrigem;

export function StageDetailModal({ open, onClose, stageKey, label, registros }: Props) {
  const [filtro, setFiltro] = useState<FiltroOrigem>("todos");
  const [busca, setBusca] = useState("");

  const dateField = DATE_FIELD[stageKey];
  const isVendas = stageKey === "vendas";

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return registros
      .map((n) => ({ n, origem: classificarOrigem(n.lead_fonte) }))
      .filter(({ origem }) => filtro === "todos" || origem === filtro)
      .filter(({ n }) =>
        !q ||
        (n.nome || "").toLowerCase().includes(q) ||
        (n.lead_fonte || "").toLowerCase().includes(q) ||
        (n.nome_expedicao || "").toLowerCase().includes(q),
      )
      .sort((a, b) => {
        const da = String(a.n[dateField] ?? "");
        const db = String(b.n[dateField] ?? "");
        return db.localeCompare(da);
      });
  }, [registros, filtro, busca, dateField]);

  const counts = useMemo(() => {
    let trafego = 0, organico = 0;
    for (const n of registros) {
      if (classificarOrigem(n.lead_fonte) === "trafego") trafego++; else organico++;
    }
    return { todos: registros.length, trafego, organico };
  }, [registros]);

  function exportarCSV() {
    const head = ["Nome", "Origem", "Fonte", "Expedição", "Data", ...(isVendas ? ["Valor"] : []), "Responsável"];
    const linhas = lista.map(({ n, origem }) => [
      n.nome || "",
      origem === "trafego" ? "Tráfego" : "Orgânico",
      n.lead_fonte || "",
      n.nome_expedicao || "",
      fmtData(n[dateField]),
      ...(isVendas ? [String(n.total ?? "")] : []),
      n.responsavel_reuniao || n.sdr || "",
    ]);
    const csv = [head, ...linhas]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stageKey}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const TABS: { key: FiltroOrigem; label: string; count: number; active: string }[] = [
    { key: "todos", label: "Todos", count: counts.todos, active: "bg-foreground/10 text-foreground" },
    { key: "trafego", label: "Tráfego", count: counts.trafego, active: cn("bg-brand-lime/15", ORIGEM_TOKENS.trafego.text) },
    { key: "organico", label: "Orgânico", count: counts.organico, active: cn("bg-emerald-500/15", ORIGEM_TOKENS.organico.text) },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/60">
            <Users className="h-3 w-3" /> Pipeline de Marketing · Etapa
          </div>
          <DialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            {label}
            <span className="rounded-full bg-accent/40 px-2.5 py-0.5 text-sm font-bold tabular-nums text-muted-foreground/80">
              {registros.length}
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">Lista de registros da etapa {label}.</DialogDescription>
        </DialogHeader>

        {/* Controles */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-accent/20 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setFiltro(t.key)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                  filtro === t.key ? t.active : "text-muted-foreground/60 hover:text-foreground",
                )}
              >
                {t.label} <span className="ml-1 tabular-nums opacity-70">{t.count}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/40" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar nome, fonte…"
                className="h-9 w-44 rounded-xl border border-border/20 bg-accent/15 pl-8 pr-3 text-xs font-medium outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
              />
            </div>
            <button
              onClick={exportarCSV}
              disabled={!lista.length}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-border/20 bg-accent/15 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-border/40 transition disabled:opacity-40"
              title="Exportar CSV"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
        </div>

        {/* Tabela */}
        <div className="max-h-[55vh] overflow-y-auto rounded-xl border border-border/10">
          {!lista.length ? (
            <p className="py-12 text-center text-sm text-muted-foreground/40">Nenhum registro</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur-xl">
                <tr className="border-b border-border/10 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/50">
                  <th className="px-3 py-2.5">Nome</th>
                  <th className="px-3 py-2.5">Origem</th>
                  <th className="px-3 py-2.5">Fonte</th>
                  <th className="px-3 py-2.5">Expedição</th>
                  <th className="px-3 py-2.5">Data</th>
                  {isVendas && <th className="px-3 py-2.5 text-right">Valor</th>}
                  <th className="px-3 py-2.5">Responsável</th>
                </tr>
              </thead>
              <tbody>
                {lista.map(({ n, origem }, i) => (
                  <tr key={n.id ?? i} className="border-b border-border/5 transition hover:bg-accent/15">
                    <td className="px-3 py-2.5 font-semibold text-foreground">{n.nome || "—"}</td>
                    <td className="px-3 py-2.5">
                      <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                        origem === "trafego" ? cn("bg-brand-lime/15", ORIGEM_TOKENS.trafego.text) : cn("bg-emerald-500/15", ORIGEM_TOKENS.organico.text))}>
                        {origem === "trafego" ? "Tráfego" : "Orgânico"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground/70">{n.lead_fonte || "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground/70">{n.nome_expedicao || "—"}</td>
                    <td className="px-3 py-2.5 tabular-nums text-muted-foreground/70">{fmtData(n[dateField])}</td>
                    {isVendas && <td className="px-3 py-2.5 text-right font-bold tabular-nums text-emerald-300">{fmtBRL(n.total)}</td>}
                    <td className="px-3 py-2.5 text-muted-foreground/70">{n.responsavel_reuniao || n.sdr || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
