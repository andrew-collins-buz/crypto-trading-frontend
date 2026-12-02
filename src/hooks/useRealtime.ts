import { useEffect, useRef, useState } from "react";
import { api, getWsUrl } from "../lib/api";

const POLL_MS = 4000;

/**
 * Prefer WebSocket when available; fall back to HTTP polling of /api/activity
 * (required on Vercel where WS is disabled).
 */
export function useRealtime(onEvent?: (type: string, payload: unknown) => void) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const lastIdRef = useRef<number | null>(null);

  useEffect(() => {
    let closed = false;
    let ws: WebSocket | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const emit = (type: string, payload: unknown) => {
      setLastEvent(type);
      onEventRef.current?.(type, payload);
    };

    const startPolling = () => {
      if (pollTimer || closed) return;
      setConnected(true);
      emit("poll:connected", { mode: "http" });

      const tick = async () => {
        try {
          const data = await api.activity();
          const events = data.events ?? [];
          if (events.length === 0) return;

          const newestId = Number(events[0].id);
          if (lastIdRef.current == null) {
            lastIdRef.current = newestId;
            return;
          }
          const fresh = events
            .filter((e) => Number(e.id) > (lastIdRef.current ?? 0))
            .reverse();
          for (const e of fresh) {
            emit(e.type, e.payload);
          }
          if (fresh.length) lastIdRef.current = newestId;
        } catch {
          setConnected(false);
        }
      };

      void tick();
      pollTimer = setInterval(() => void tick(), POLL_MS);
    };

    try {
      ws = new WebSocket(getWsUrl());
      ws.onopen = () => {
        if (closed) return;
        setConnected(true);
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
      };
      ws.onclose = () => {
        if (closed) return;
        setConnected(false);
        startPolling();
      };
      ws.onerror = () => {
        // Will close and fall through to polling
        try {
          ws?.close();
        } catch {
          /* ignore */
        }
      };
      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data as string) as {
            type: string;
            payload: unknown;
          };
          emit(data.type, data.payload);
        } catch {
          /* ignore */
        }
      };

      // If WS never opens (Vercel / blocked), poll instead
      fallbackTimer = setTimeout(() => {
        if (closed) return;
        if (ws && ws.readyState !== WebSocket.OPEN) {
          try {
            ws.close();
          } catch {
            /* ignore */
          }
          startPolling();
        }
      }, 2500);
    } catch {
      startPolling();
    }

    return () => {
      closed = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (pollTimer) clearInterval(pollTimer);
      try {
        ws?.close();
      } catch {
        /* ignore */
      }
    };
  }, []);

  return { connected, lastEvent };
}
