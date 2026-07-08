import { useState, useRef, useEffect } from "react";
import { Users, Pencil, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface LeadsCardProps {
  manualValue: number | null;
  supabaseValue: number;
  onSave: (n: number | null) => void;
  meta?: number;
  readOnly?: boolean;
}

export function LeadsCard({ manualValue, supabaseValue, onSave, meta, readOnly = false }: LeadsCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const displayed = manualValue ?? supabaseValue;

  function startEdit() {
    if (readOnly) return;
    setDraft(manualValue !== null ? String(manualValue) : "");
    setEditing(true);
  }

  function confirm() {
    const n = draft.trim();
    if (n === "") {
      onSave(null);
    } else {
      const parsed = parseInt(n, 10);
      if (!isNaN(parsed) && parsed >= 0) onSave(parsed);
    }
    setEditing(false);
  }

  function cancel() {
    setEditing(false);
  }

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const hasMeta = meta != null && meta > 0;
  const pct = hasMeta ? Math.min((displayed / meta) * 100, 100) : 0;
  const over = hasMeta && displayed >= meta;
  const barGradient = over
    ? "from-emerald-400 to-green-500"
    : pct >= 70
      ? "from-amber-400 to-yellow-500"
      : "from-brand-lime to-brand-lime-dark";

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/10 bg-card/60 backdrop-blur-xl p-4 transition-all duration-300 hover:border-border/40 hover:shadow-xl shadow-blue-500/20">
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      <div className="relative flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground/70">
              Leads
            </p>
            {manualValue !== null && (
              <span className="rounded-full bg-blue-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-blue-400 ring-1 ring-blue-500/20">
                manual
              </span>
            )}
          </div>

          {editing ? (
            <div className="mt-2 flex items-center gap-1.5">
              <input
                ref={inputRef}
                type="number"
                min={0}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") confirm();
                  if (e.key === "Escape") cancel();
                }}
                placeholder={String(supabaseValue)}
                className="w-24 rounded-xl border border-blue-500/30 bg-background/50 px-2.5 py-1.5 text-xl font-extrabold text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <button onClick={confirm} className="rounded-xl bg-emerald-500/15 p-2 text-emerald-400 hover:bg-emerald-500/25 transition-all">
                <Check className="h-3.5 w-3.5" />
              </button>
              <button onClick={cancel} className="rounded-xl bg-accent/50 p-2 text-muted-foreground hover:bg-accent transition-all">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">
              {displayed.toLocaleString("pt-BR")}
            </p>
          )}

          {hasMeta ? (
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground/60">Meta: {meta}</span>
                <span className={cn(
                  "text-[10px] font-bold",
                  over ? "text-emerald-400" : pct >= 70 ? "text-amber-400" : "text-muted-foreground/60"
                )}>
                  {pct.toFixed(0)}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-accent/30 overflow-hidden progress-bar">
                <div
                  className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out", barGradient)}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-muted-foreground/60">
              {manualValue !== null ? `${supabaseValue} no CRM` : "do CRM · clique para editar"}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-2.5 ml-3 shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/20">
            <Users className="h-4.5 w-4.5 text-brand-teal drop-shadow-sm" />
          </div>
          {!editing && !readOnly && (
            <button
              onClick={startEdit}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-muted-foreground/50 hover:text-foreground hover:bg-accent/50 transition-all"
            >
              <Pencil className="h-2.5 w-2.5" />
              Editar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
