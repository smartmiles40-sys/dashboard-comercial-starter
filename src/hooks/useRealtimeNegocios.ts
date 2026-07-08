import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Canal ÚNICO de Realtime para a tabela `negocios`.
 *
 * - Invalida o cache do React Query em qualquer INSERT/UPDATE/DELETE
 * - Dispara callbacks de venda e reunião quando detectados
 * - Reconecta automaticamente se o canal cair (essencial para dashboards 24h)
 * - Polling de segurança a cada 30s re-valida os dados caso o WebSocket
 *   tenha caído silenciosamente (ex: notebook em TV, rede instável)
 *
 * Uso: chame este hook UMA VEZ no componente raiz (Index.tsx).
 */

const RECONNECT_DELAY = 3_000;
const POLLING_INTERVAL = 30_000;

export function useRealtimeNegocios(onVenda?: () => void, onReuniao?: () => void) {
  const queryClient = useQueryClient();

  const onVendaRef = useRef(onVenda);
  const onReuniaoRef = useRef(onReuniao);
  onVendaRef.current = onVenda;
  onReuniaoRef.current = onReuniao;

  const channelRef = useRef<RealtimeChannel | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSubscribed = useRef(false);

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['negocios'] });
    queryClient.invalidateQueries({ queryKey: ['filter-options'] });
  }, [queryClient]);

  useEffect(() => {
    let disposed = false;

    function subscribe() {
      if (disposed) return;

      // Limpa canal anterior se existir
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }

      const channel = supabase
        .channel('realtime:negocios', {
          config: { broadcast: { self: true } },
        })
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'negocios' },
          (payload) => {
            // Invalida todas as queries de negócios + filtros
            invalidateAll();

            const newRow = payload.new as Record<string, unknown> | undefined;
            const oldRow = payload.old as Record<string, unknown> | undefined;

            // Detecta nova venda
            if (onVendaRef.current) {
              const isInsertWithVenda =
                payload.eventType === 'INSERT' && newRow?.data_venda != null;
              const isUpdateSettingVenda =
                payload.eventType === 'UPDATE' &&
                newRow?.data_venda != null &&
                oldRow?.data_venda == null;

              if (isInsertWithVenda || isUpdateSettingVenda) {
                onVendaRef.current();
              }
            }

            // Detecta novo agendamento — fire em qualquer um dos dois campos
            // (data_quando_agendou pra novos registros, data_agendamento pra legado)
            if (onReuniaoRef.current) {
              const newAgend = newRow?.data_quando_agendou ?? newRow?.data_agendamento;
              const oldAgend = oldRow?.data_quando_agendou ?? oldRow?.data_agendamento;
              const isInsertWithAgendamento =
                payload.eventType === 'INSERT' && newAgend != null;
              const isUpdateSettingAgendamento =
                payload.eventType === 'UPDATE' &&
                newAgend != null &&
                oldAgend == null;

              if (isInsertWithAgendamento || isUpdateSettingAgendamento) {
                onReuniaoRef.current();
              }
            }
          }
        )
        .subscribe((status) => {
          if (disposed) return;

          if (status === 'SUBSCRIBED') {
            isSubscribed.current = true;
            console.log('[Realtime] Conectado ao canal negocios');
          }

          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            isSubscribed.current = false;
            console.warn(`[Realtime] ${status} — reconectando em ${RECONNECT_DELAY / 1000}s...`);
            scheduleReconnect();
          }

          if (status === 'CLOSED') {
            isSubscribed.current = false;
          }
        });

      channelRef.current = channel;
    }

    function scheduleReconnect() {
      if (disposed) return;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      reconnectTimer.current = setTimeout(() => {
        if (!disposed) {
          console.log('[Realtime] Tentando reconexão...');
          subscribe();
        }
      }, RECONNECT_DELAY);
    }

    // Polling de segurança: re-fetcha dados periodicamente para cobrir
    // cenários onde o WebSocket caiu sem emitir erro (rede cortada, sleep)
    const pollingId = setInterval(() => {
      invalidateAll();
      // Se o canal não está subscribed, tenta reconectar
      if (!isSubscribed.current && !reconnectTimer.current) {
        console.warn('[Realtime] Canal inativo detectado pelo polling — reconectando...');
        subscribe();
      }
    }, POLLING_INTERVAL);

    // Reconecta quando a aba volta a ficar visível (ex: TV ligou de novo)
    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        invalidateAll();
        if (!isSubscribed.current) {
          console.log('[Realtime] Aba voltou a ficar visível — reconectando...');
          subscribe();
        }
      }
    }

    // Reconecta quando a rede volta
    function handleOnline() {
      console.log('[Realtime] Rede restaurada — reconectando...');
      invalidateAll();
      subscribe();
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);

    subscribe();

    return () => {
      disposed = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      clearInterval(pollingId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [queryClient, invalidateAll]);
}
