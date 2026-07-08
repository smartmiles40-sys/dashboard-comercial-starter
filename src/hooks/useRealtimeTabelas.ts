import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

/**
 * Canal de Realtime para as tabelas "secundárias" do dashboard (além de `negocios`,
 * que tem seu próprio canal em useRealtimeNegocios).
 *
 * Cada tabela mapeia para as queryKeys do React Query que devem ser invalidadas
 * quando ela muda — assim qualquer edição (de outro usuário, do n8n, do Meta Ads)
 * reflete ao vivo, sem F5.
 *
 * Requer que estas tabelas estejam na publicação supabase_realtime
 * (migration 20260625_foto_expedicoes_e_realtime.sql). Se não estiverem, o canal
 * simplesmente não recebe eventos — o polling de segurança cobre o intervalo.
 *
 * Uso: chame UMA VEZ no componente raiz de cada página que se beneficia disso.
 */

const RECONNECT_DELAY = 3_000;
const POLLING_INTERVAL = 45_000;

// Tabela → queryKeys (prefixos) a invalidar.
const TABELA_KEYS: Record<string, string[][]> = {
  expedicoes:                 [["expedicoes"]],
  planejamento_mensal:        [["planejamento"], ["planejamento-range"], ["planejamento-historico"]],
  dashboard_overrides_mensal: [["override-leads"], ["override-investimento"]],
  meta_ads_insights:          [["meta-ads"], ["meta-gasto"], ["investimento-historico"]],
  settings:                   [["comparativo-anual"], ["comparativo-anual-meta"]],
};

export function useRealtimeTabelas() {
  const queryClient = useQueryClient();

  const channelRef = useRef<RealtimeChannel | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSubscribed = useRef(false);

  const invalidateTabela = useCallback((tabela: string) => {
    for (const key of TABELA_KEYS[tabela] ?? []) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  }, [queryClient]);

  const invalidateTudo = useCallback(() => {
    for (const tabela of Object.keys(TABELA_KEYS)) invalidateTabela(tabela);
  }, [invalidateTabela]);

  useEffect(() => {
    let disposed = false;

    function subscribe() {
      if (disposed) return;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }

      let channel = supabase.channel("realtime:dashboard-tabelas");
      for (const tabela of Object.keys(TABELA_KEYS)) {
        channel = channel.on(
          "postgres_changes",
          { event: "*", schema: "public", table: tabela },
          () => invalidateTabela(tabela),
        );
      }

      channel.subscribe((status) => {
        if (disposed) return;
        if (status === "SUBSCRIBED") {
          isSubscribed.current = true;
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          isSubscribed.current = false;
          scheduleReconnect();
        } else if (status === "CLOSED") {
          isSubscribed.current = false;
        }
      });

      channelRef.current = channel;
    }

    function scheduleReconnect() {
      if (disposed) return;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      reconnectTimer.current = setTimeout(() => {
        reconnectTimer.current = null;
        if (!disposed) subscribe();
      }, RECONNECT_DELAY);
    }

    // Polling de segurança: revalida periodicamente caso o WebSocket caia em silêncio.
    const pollingId = setInterval(() => {
      invalidateTudo();
      if (!isSubscribed.current && !reconnectTimer.current) subscribe();
    }, POLLING_INTERVAL);

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        invalidateTudo();
        if (!isSubscribed.current) subscribe();
      }
    }
    function handleOnline() {
      invalidateTudo();
      subscribe();
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);

    subscribe();

    return () => {
      disposed = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      clearInterval(pollingId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [invalidateTabela, invalidateTudo]);
}
