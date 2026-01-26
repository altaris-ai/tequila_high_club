import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Heart, MessageCircle, UserPlus, Star, Gift, Repeat2, Bell, Settings, Check, Loader2, Wifi, WifiOff } from "lucide-react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type NotificationItem = {
  id: number;
  userId: number;
  type: string;
  actorId?: number;
  postId?: number;
  storyId?: number;
  commentId?: number;
  content?: string;
  isRead: boolean;
  createdAt: string;
  fromUsername?: string;
  fromAvatar?: string;
  postImage?: string;
};

type NotificationFilter = 'all' | 'likes' | 'comments' | 'follows' | 'mentions';

const fallbackNotifications: NotificationItem[] = [
  {
    id: 1, userId: 1, type: 'like', actorId: 2, postId: 5, content: 'liked your post',
    isRead: false, createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    fromUsername: 'agave_lover', fromAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=50&h=50&fit=crop',
    postImage: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=80&h=80&fit=crop'
  },
  {
    id: 2, userId: 1, type: 'follow', actorId: 3, content: 'started following you',
    isRead: false, createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    fromUsername: 'mezcal_mike', fromAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50&h=50&fit=crop'
  },
  {
    id: 3, userId: 1, type: 'comment', actorId: 4, postId: 5, content: 'commented: "That looks amazing!"',
    isRead: true, createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    fromUsername: 'tequila_taster', fromAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=50&h=50&fit=crop',
    postImage: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=80&h=80&fit=crop'
  },
];

export default function Notifications() {
  const [, setLocation] = useLocation();
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?userId=1`;
    
    const connectWebSocket = () => {
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;
        
        ws.onopen = () => {
          setWsConnected(true);
        };
        
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'notification') {
              queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
              hapticFeedback('medium');
              toast({
                title: "New notification",
                description: data.data?.content || "You have a new notification",
              });
            }
          } catch {
            // Ignore parse errors
          }
        };
        
        ws.onclose = () => {
          setWsConnected(false);
          setTimeout(connectWebSocket, 3000);
        };
        
        ws.onerror = () => {
          setWsConnected(false);
        };
      } catch {
        setWsConnected(false);
      }
    };
    
    connectWebSocket();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [toast]);

  const { data: apiNotifications = [], isLoading } = useQuery<NotificationItem[]>({
    queryKey: ["/api/notifications", filter],
    queryFn: async () => {
      const res = await fetch(`/api/notifications?type=${filter}&limit=50`);
      if (!res.ok) return [];
      return res.json();
    },
  });

  const notifications = apiNotifications.length > 0 ? apiNotifications : fallbackNotifications;

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/notifications/read-all", { userId: 1 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      hapticSuccess();
    },
    onError: () => {
      hapticFeedback('light');
    },
  });

  const formatTime = (date: Date | string | null) => {
    if (!date) return "";
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return `${Math.floor(days / 7)}w`;
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'like': return <Heart className="w-4 h-4 text-[#e05841]" />;
      case 'comment': return <MessageCircle className="w-4 h-4 text-blue-500" />;
      case 'follow': return <UserPlus className="w-4 h-4 text-green-500" />;
      case 'mention': return <Star className="w-4 h-4 text-yellow-500" />;
      case 'gift': return <Gift className="w-4 h-4 text-purple-500" />;
      case 'repost': return <Repeat2 className="w-4 h-4 text-teal-500" />;
      default: return <Bell className="w-4 h-4 text-gray-500" />;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'likes') return n.type === 'like';
    if (filter === 'comments') return n.type === 'comment';
    if (filter === 'follows') return n.type === 'follow';
    if (filter === 'mentions') return n.type === 'mention';
    return true;
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-20">
      <header className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setLocation("/")} className="p-1">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold">Notifications</h1>
            {wsConnected && (
              <div className="flex items-center gap-1 text-green-500" title="Real-time connected">
                <Wifi className="w-3 h-3" />
              </div>
            )}
            {unreadCount > 0 && (
              <span className="bg-[#e05841] text-white text-xs px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
                className="text-[#e05841] text-xs"
              >
                {markAllReadMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-1" />
                    Mark all read
                  </>
                )}
              </Button>
            )}
            <button className="p-2 text-gray-500">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide">
        {(['all', 'likes', 'comments', 'follows', 'mentions'] as NotificationFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => {
              hapticFeedback('light');
              setFilter(f);
            }}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              filter === f
                ? 'bg-[#e05841] text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
        </div>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
        <AnimatePresence>
          {filteredNotifications.map((notification, index) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -100 }}
              transition={{ delay: index * 0.03 }}
              className={`flex items-start gap-3 px-4 py-3 ${
                !notification.isRead ? 'bg-[#e05841]/5' : 'bg-white dark:bg-gray-900'
              }`}
            >
              <div className="relative">
                <img
                  src={notification.fromAvatar}
                  alt={notification.fromUsername}
                  className="w-11 h-11 rounded-full object-cover"
                />
                <div className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-900 rounded-full p-1">
                  {getIcon(notification.type)}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  <Link href={`/user/${notification.fromUsername}`}>
                    <span className="font-semibold text-gray-900 dark:text-white hover:text-[#e05841]">
                      @{notification.fromUsername}
                    </span>
                  </Link>{' '}
                  <span className="text-gray-600 dark:text-gray-400">
                    {notification.content}
                  </span>
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatTime(notification.createdAt)}
                </p>
              </div>
              {notification.postImage && (
                <img
                  src={notification.postImage}
                  alt="Post"
                  className="w-11 h-11 rounded-lg object-cover"
                />
              )}
              {!notification.isRead && (
                <div className="w-2 h-2 bg-[#e05841] rounded-full mt-2" />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        </div>
      )}

      {!isLoading && filteredNotifications.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Bell className="w-12 h-12 mb-3 opacity-50" />
          <p className="font-medium">No notifications</p>
          <p className="text-sm">You're all caught up!</p>
        </div>
      )}

    </div>
  );
}
