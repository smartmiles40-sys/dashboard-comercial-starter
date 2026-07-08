import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ActivityEvent } from "@/contexts/ActivityLogContext";
import { getDisplayName } from "@/contexts/ActivityLogContext";
import type { Negocio } from "@/hooks/useNegocios";

interface ActivityPanelProps {
  open: boolean;
  onClose: () => void;
  events: ActivityEvent[];
  history: Partial<Negocio>[] | undefined;
  historyLoading: boolean;
}

const eventConfig = {
  INSERT: { label: "Novo", color: "bg-success/15 text-success border-success/30" },
  UPDATE: { label: "Atualizado", color: "bg-primary/15 text-primary border-primary/30" },
  DELETE: { label: "Removido", color: "bg-destructive/15 text-destructive border-destructive/30" },
};

function fmt(value: number | null | undefined) {
  if (!value) return null;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function timeAgo(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return `${diff}s atrás`;
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`;
  return date.toLocaleDateString("pt-BR");
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function EventCard({ event }: { event: ActivityEvent }) {
  const config = eventConfig[event.type];
  const name = getDisplayName(event.record);

  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border/30 bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-medium text-foreground">{name}</span>
        <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold", config.color)}>
          {config.label}
        </span>
      </div>

      {event.type === "UPDATE" && event.changedFields.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {event.changedFields.slice(0, 6).map((f) => (
            <span key={f} className="rounded bg-accent px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {f}
            </span>
          ))}
          {event.changedFields.length > 6 && (
            <span className="text-[10px] text-muted-foreground">+{event.changedFields.length - 6}</span>
          )}
        </div>
      )}

      {event.record.fase && (
        <p className="text-xs text-muted-foreground">Fase: {event.record.fase}</p>
      )}
      {event.record.total != null && (
        <p className="text-xs text-primary">{fmt(event.record.total)}</p>
      )}

      <p className="text-[10px] text-muted-foreground/60">{timeAgo(event.timestamp)}</p>
    </div>
  );
}

function HistoryCard({ record }: { record: Partial<Negocio> }) {
  const name = getDisplayName(record);

  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border/20 bg-card/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-medium text-foreground">{name}</span>
        {record.fase && (
          <span className="shrink-0 rounded-full border border-border/40 px-2 py-0.5 text-[10px] text-muted-foreground">
            {record.fase.split("/")[0]?.trim()}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {record.responsavel_reuniao && (
          <p className="text-xs text-muted-foreground">Resp. Reunião: {record.responsavel_reuniao}</p>
        )}
        {record.sdr && (
          <p className="text-xs text-muted-foreground">SDR: {record.sdr}</p>
        )}
        {record.fonte && (
          <p className="text-xs text-muted-foreground">Fonte: {record.fonte}</p>
        )}
        {record.total != null && (
          <p className="text-xs text-primary">{fmt(record.total)}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {record.mql && (
          <span className="rounded bg-yellow-500/15 px-1.5 py-0.5 text-[10px] text-yellow-600">MQL</span>
        )}
        {record.sql_qualificado && (
          <span className="rounded bg-lime-500/15 px-1.5 py-0.5 text-[10px] text-lime-600">SQL</span>
        )}
        {record.venda_aprovada && (
          <span className="rounded bg-success/15 px-1.5 py-0.5 text-[10px] text-success">Venda</span>
        )}
      </div>

      <p className="text-[10px] text-muted-foreground/60">
        Atualizado: {formatDate(record.updated_at)}
      </p>
    </div>
  );
}

export function ActivityPanel({ open, onClose, events, history, historyLoading }: ActivityPanelProps) {
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-80 p-0 flex flex-col">
        <SheetHeader className="border-b border-border/30 px-4 py-3">
          <SheetTitle className="text-sm font-bold uppercase tracking-wider">
            Dados Recebidos
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-4 p-4">
            {/* Eventos em tempo real */}
            {events.length > 0 && (
              <section>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tempo Real ({events.length})
                </p>
                <div className="space-y-2">
                  {events.map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </div>
              </section>
            )}

            {/* Histórico do banco */}
            <section>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Histórico Completo
              </p>
              {historyLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-lg" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {history?.map((r) => (
                    <HistoryCard key={r.id} record={r} />
                  ))}
                  {!history?.length && (
                    <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>
                  )}
                </div>
              )}
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
