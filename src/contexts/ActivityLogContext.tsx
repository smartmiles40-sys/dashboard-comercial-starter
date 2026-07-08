import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Negocio } from "@/hooks/useNegocios";

export type EventType = "INSERT" | "UPDATE" | "DELETE";

export interface ActivityEvent {
  id: string;
  type: EventType;
  record: Partial<Negocio>;
  previous: Partial<Negocio> | null;
  timestamp: Date;
  changedFields: string[];
}

export function getDisplayName(record: Partial<Negocio>): string {
  return record.nome_deal || record.nome || record.id?.slice(0, 8) || "Sem nome";
}

function getChangedFields(oldRec: Partial<Negocio>, newRec: Partial<Negocio>): string[] {
  return Object.keys(newRec).filter((key) => {
    const k = key as keyof Negocio;
    return oldRec[k] !== newRec[k];
  });
}

interface ActivityLogContextValue {
  events: ActivityEvent[];
  history: Partial<Negocio>[] | undefined;
  historyLoading: boolean;
  unreadCount: number;
  markAllRead: () => void;
}

const ActivityLogContext = createContext<ActivityLogContextValue | null>(null);

export function ActivityLogProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ["activity-history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("negocios")
        .select(
          "id, nome_deal, nome, fase, total, fonte, responsavel_reuniao, sdr, crm_id, pipeline, " +
          "created_at, updated_at, " +
          "data_mql, data_sql, data_agendamento, data_quando_agendou, data_noshow, data_venda, data_venda_realizada, " +
          "mql, sql_qualificado, reuniao_agendada, reuniao_realizada, venda_aprovada, no_show"
        )
        .order("updated_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as Partial<Negocio>[];
    },
    staleTime: 2 * 60 * 1000,
  });

  const addEvent = useCallback((event: ActivityEvent) => {
    setEvents((prev) => [event, ...prev].slice(0, 200));
    setUnreadCount((c) => c + 1);
    // Atualiza o histórico em cache com o novo/alterado registro
    queryClient.setQueryData(["activity-history"], (old: Partial<Negocio>[] | undefined) => {
      if (!old) return old;
      if (event.type === "INSERT") {
        return [event.record, ...old].slice(0, 100);
      }
      if (event.type === "UPDATE") {
        return old.map((r) => (r.id === event.record.id ? { ...r, ...event.record } : r));
      }
      if (event.type === "DELETE") {
        return old.filter((r) => r.id !== event.record.id);
      }
      return old;
    });
  }, [queryClient]);

  const markAllRead = useCallback(() => setUnreadCount(0), []);

  // Subscription única — roda uma vez na vida da app
  // addEvent é estável via useCallback com [queryClient], queryClient nunca muda
  useEffect(() => {
    const channel = supabase
      .channel("activity-log-global")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "negocios" },
        (payload) => {
          addEvent({
            id: `${Date.now()}-${Math.random()}`,
            type: payload.eventType as EventType,
            record: (payload.new || payload.old) as Partial<Negocio>,
            previous: payload.eventType === "UPDATE" ? (payload.old as Partial<Negocio>) : null,
            timestamp: new Date(),
            changedFields:
              payload.eventType === "UPDATE"
                ? getChangedFields(payload.old as Partial<Negocio>, payload.new as Partial<Negocio>)
                : [],
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ActivityLogContext.Provider value={{ events, history, historyLoading, unreadCount, markAllRead }}>
      {children}
    </ActivityLogContext.Provider>
  );
}

export function useActivityLog() {
  const ctx = useContext(ActivityLogContext);
  if (!ctx) throw new Error("useActivityLog deve ser usado dentro de ActivityLogProvider");
  return ctx;
}
