import { useEffect, useRef, useCallback, useState } from 'react';

export interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

type ConnectionState = 'connecting' | 'connected' | 'disconnected';

interface UseWebSocketOptions {
  userId: number;
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  enabled?: boolean;
}

const MAX_RECONNECT_DELAY = 30000;
const BASE_RECONNECT_DELAY = 1000;

export function useWebSocket({ userId, onMessage, onConnect, onDisconnect, enabled = true }: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const intentionalCloseRef = useRef(false);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [typingUsers, setTypingUsers] = useState<Map<number, number>>(new Map());

  const onMessageRef = useRef(onMessage);
  const onConnectRef = useRef(onConnect);
  const onDisconnectRef = useRef(onDisconnect);

  useEffect(() => { onMessageRef.current = onMessage; }, [onMessage]);
  useEffect(() => { onConnectRef.current = onConnect; }, [onConnect]);
  useEffect(() => { onDisconnectRef.current = onDisconnect; }, [onDisconnect]);

  const clearReconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (!enabled || !userId || userId === 0) return;
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) return;

    intentionalCloseRef.current = false;
    setConnectionState('connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'auth', userId }));
        setConnectionState('connected');
        reconnectAttemptRef.current = 0;
        onConnectRef.current?.();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'typing') {
            setTypingUsers(prev => {
              const next = new Map(prev);
              if (data.isTyping) {
                next.set(data.userId, data.conversationId);
              } else {
                next.delete(data.userId);
              }
              return next;
            });
          }

          onMessageRef.current?.(data);
        } catch (error) {
          console.error('WebSocket message parse error:', error);
        }
      };

      socket.onclose = () => {
        wsRef.current = null;
        setConnectionState('disconnected');
        onDisconnectRef.current?.();

        if (!intentionalCloseRef.current && enabled) {
          const delay = Math.min(
            BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttemptRef.current),
            MAX_RECONNECT_DELAY
          );
          reconnectAttemptRef.current++;
          reconnectTimeoutRef.current = setTimeout(connect, delay);
        }
      };

      socket.onerror = () => {
        // onclose will fire after onerror, reconnect handled there
      };

      wsRef.current = socket;
    } catch {
      setConnectionState('disconnected');
    }
  }, [userId, enabled, clearReconnect]);

  const disconnect = useCallback(() => {
    intentionalCloseRef.current = true;
    clearReconnect();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionState('disconnected');
  }, [clearReconnect]);

  const send = useCallback((message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
      return true;
    }
    return false;
  }, []);

  const sendTyping = useCallback((conversationId: number, isTyping: boolean) => {
    send({ type: isTyping ? 'typing' : 'stop_typing', conversationId, isTyping });
  }, [send]);

  const sendMessage = useCallback((conversationId: number, content: string) => {
    send({ type: 'message', conversationId, content });
  }, [send]);

  const sendReaction = useCallback((messageId: number, emoji: string) => {
    send({ type: 'reaction', messageId, emoji });
  }, [send]);

  const markAsRead = useCallback((conversationId: number) => {
    send({ type: 'read', conversationId });
  }, [send]);

  useEffect(() => {
    if (enabled && userId && userId !== 0) {
      connect();
    }
    return () => disconnect();
  }, [userId, enabled]);

  return {
    isConnected: connectionState === 'connected',
    connectionState,
    typingUsers,
    send,
    sendTyping,
    sendMessage,
    sendReaction,
    markAsRead,
  };
}
