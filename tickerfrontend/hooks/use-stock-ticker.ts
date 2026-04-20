import { useEffect, useRef, useState } from 'react';
import type { GraphPoint } from 'react-native-graph';

import { MARKET_SYMBOLS } from '@/constants/market';
import { getTickerWebSocketUrl } from '@/lib/backend';
import type { ConnectionStatus, StockTick, TickMessage } from '@/types/ticker';

const RECONNECT_DELAY_MS = 1500;
const MAX_HISTORY_POINTS = 120;

function sortTicks(ticks: StockTick[]) {
  return [...ticks].sort((left, right) => left.symbol.localeCompare(right.symbol));
}

export function useStockTicker(symbols: string[] = [...MARKET_SYMBOLS]) {
  const [ticks, setTicks] = useState<Record<string, StockTick>>({});
  const [history, setHistory] = useState<Record<string, GraphPoint[]>>({});
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const symbolsKey = symbols.join(',');

  useEffect(() => {
    let isActive = true;

    const clearReconnectTimer = () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    const connect = () => {
      clearReconnectTimer();
      setStatus('connecting');
      setError(null);

      const socket = new WebSocket(getTickerWebSocketUrl());
      socketRef.current = socket;

      socket.onopen = () => {
        if (!isActive) {
          socket.close();
          return;
        }

        setStatus('connected');
        socket.send(JSON.stringify({ symbols }));
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data as string) as TickMessage;

          if (message.type !== 'TICK') {
            return;
          }

          setTicks((current) => {
            const next = { ...current };

            for (const tick of message.data) {
              next[tick.symbol] = tick;
            }

            return next;
          });

          setHistory((current) => {
            const next = { ...current };

            for (const tick of message.data) {
              const existingHistory = next[tick.symbol] ?? [];
              const point = {
                date: new Date(),
                value: tick.price,
              };

              next[tick.symbol] = [...existingHistory, point].slice(-MAX_HISTORY_POINTS);
            }

            return next;
          });
        } catch {
          setError('Received an unreadable payload from the ticker service.');
        }
      };

      socket.onerror = () => {
        setStatus('error');
        setError('Unable to reach the ticker websocket.');
      };

      socket.onclose = () => {
        if (!isActive) {
          return;
        }

        setStatus((current) => (current === 'error' ? current : 'disconnected'));
        clearReconnectTimer();
        reconnectTimeoutRef.current = setTimeout(connect, RECONNECT_DELAY_MS);
      };
    };

    connect();

    return () => {
      isActive = false;
      clearReconnectTimer();
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [symbols, symbolsKey]);

  const visibleTicks = sortTicks(
    symbols.map((symbol) => ticks[symbol]).filter((tick): tick is StockTick => Boolean(tick))
  );

  return {
    ticks: visibleTicks,
    history,
    status,
    error,
    socketUrl: getTickerWebSocketUrl(),
  };
}
