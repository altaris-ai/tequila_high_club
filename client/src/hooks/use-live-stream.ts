import { useState, useEffect, useRef, useCallback } from 'react';

export interface LiveChatMessage {
  id?: number;
  streamId: number;
  userId: number;
  username: string;
  avatar?: string;
  message: string;
  isPinned?: boolean;
  giftAmount?: number;
  createdAt: string;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  x: number;
  startTime: number;
}

interface UseLiveStreamOptions {
  streamId: number;
  userId: number;
  username: string;
  avatar?: string;
  enabled?: boolean;
}

const MAX_RECONNECT_DELAY = 15000;
const BASE_RECONNECT_DELAY = 1000;

export function useLiveStream({ streamId, userId, username, avatar, enabled = true }: UseLiveStreamOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const intentionalCloseRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const reactionIdRef = useRef(0);

  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  const cleanupReactions = useCallback(() => {
    const now = Date.now();
    setReactions(prev => prev.filter(r => now - r.startTime < 3000));
  }, []);

  useEffect(() => {
    const interval = setInterval(cleanupReactions, 500);
    return () => clearInterval(interval);
  }, [cleanupReactions]);

  const autoScroll = useCallback(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, []);

  const clearReconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (!enabled || !streamId || !userId) return;
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) return;

    intentionalCloseRef.current = false;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'auth', userId }));
        socket.send(JSON.stringify({
          type: 'live_join',
          streamId,
          userId,
          username,
          avatar,
        }));
        setIsConnected(true);
        reconnectAttemptRef.current = 0;
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case 'live_chat': {
              const msg: LiveChatMessage = {
                id: data.id,
                streamId: data.streamId,
                userId: data.userId,
                username: data.username,
                avatar: data.avatar,
                message: data.message,
                isPinned: data.isPinned,
                giftAmount: data.giftAmount,
                createdAt: data.createdAt || new Date().toISOString(),
              };
              setMessages(prev => [...prev.slice(-200), msg]);
              setTimeout(autoScroll, 50);
              break;
            }

            case 'live_reaction': {
              if (data.userId === userId) break;
              const reaction: FloatingReaction = {
                id: `${data.userId}-${Date.now()}-${reactionIdRef.current++}`,
                emoji: data.emoji,
                x: 20 + Math.random() * 60,
                startTime: Date.now(),
              };
              setReactions(prev => [...prev.slice(-30), reaction]);
              break;
            }

            case 'live_join':
            case 'live_leave':
            case 'live_viewer_count': {
              if (data.viewerCount !== undefined) {
                setViewerCount(data.viewerCount);
              }
              break;
            }
          }
        } catch (error) {
          console.error('Live stream WebSocket parse error:', error);
        }
      };

      socket.onclose = () => {
        wsRef.current = null;
        setIsConnected(false);

        if (!intentionalCloseRef.current && enabled) {
          const delay = Math.min(
            BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttemptRef.current),
            MAX_RECONNECT_DELAY
          );
          reconnectAttemptRef.current++;
          reconnectTimeoutRef.current = setTimeout(connect, delay);
        }
      };

      socket.onerror = () => {};

      wsRef.current = socket;
    } catch {
      setIsConnected(false);
    }
  }, [streamId, userId, username, avatar, autoScroll, enabled]);

  const disconnect = useCallback(() => {
    intentionalCloseRef.current = true;
    clearReconnect();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({
          type: 'live_leave',
          streamId,
          userId,
        }));
      } catch {}
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  }, [streamId, userId, clearReconnect]);

  const sendChat = useCallback((message: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && message.trim()) {
      wsRef.current.send(JSON.stringify({
        type: 'live_chat',
        streamId,
        userId,
        username,
        avatar,
        message: message.trim(),
      }));
    }
  }, [streamId, userId, username, avatar]);

  const sendReaction = useCallback((emoji: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'live_reaction',
        streamId,
        userId,
        emoji,
      }));

      const reaction: FloatingReaction = {
        id: `local-${Date.now()}-${reactionIdRef.current++}`,
        emoji,
        x: 20 + Math.random() * 60,
        startTime: Date.now(),
      };
      setReactions(prev => [...prev.slice(-30), reaction]);
    }
  }, [streamId, userId]);

  useEffect(() => {
    if (enabled) {
      connect();
    }
    return () => disconnect();
  }, [streamId, userId, enabled]);

  return {
    isConnected,
    messages,
    viewerCount,
    reactions,
    chatContainerRef,
    sendChat,
    sendReaction,
  };
}
