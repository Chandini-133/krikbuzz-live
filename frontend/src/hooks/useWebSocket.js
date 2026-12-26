import { useEffect, useRef, useState, useCallback } from 'react';

export function useWebSocket(matchId, token, onBall, onChat, onInningsSummary) {
  const wsRef = useRef(null);
  const lastSeqRef = useRef(0);
  const [connected, setConnected] = useState(false);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const host = window.location.hostname;
    const port = import.meta.env.DEV ? '4000' : window.location.port;
    const portStr = port ? `:${port}` : '';
    const tokenParam = token ? `&token=${token}` : '';
    const url = `${protocol}://${host}${portStr}/ws?matchId=${matchId}&since=${lastSeqRef.current}${tokenParam}`;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log('[WS] Connected');
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'ball') {
          lastSeqRef.current = Math.max(lastSeqRef.current, msg.seq);
          onBall && onBall(msg.data);
        } else if (msg.type === 'chat') {
          onChat && onChat(msg.data);
        } else if (msg.type === 'innings_summary') {
          onInningsSummary && onInningsSummary(msg.data);
        }
      } catch (e) {
        console.error('[WS] Parse error:', e);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      console.log('[WS] Disconnected, reconnecting in 2s...');
      reconnectTimer.current = setTimeout(connect, 2000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [matchId, token]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [connect]);

  return { connected };
}
