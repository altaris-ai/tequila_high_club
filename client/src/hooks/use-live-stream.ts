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
}

export function useLiveStream({ streamId, userId, username, avatar }: UseLiveStreamOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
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

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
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

          case 'live_join': {
            if (data.viewerCount !== undefined) {
              setViewerCount(data.viewerCount);
            }
            break;
          }

          case 'live_leave': {
            if (data.viewerCount !== undefined) {
              setViewerCount(data.viewerCount);
            }
            break;
          }

          case 'live_viewer_count': {
            setViewerCount(data.viewerCount);
            break;
          }
        }
      } catch (error) {
        console.error('Live stream WebSocket parse error:', error);
      }
    };

    socket.onclose = () => {
      setIsConnected(false);
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    };

    socket.onerror = (error) => {
      console.error('Live stream WebSocket error:', error);
    };

    wsRef.current = socket;
  }, [streamId, userId, username, avatar, autoScroll]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({
        type: 'live_leave',
        streamId,
        userId,
      }));
      wsRef.current.close();
      wsRef.current = null;
    }
  }, [streamId, userId]);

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
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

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
