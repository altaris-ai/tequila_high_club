import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Heart, MessageCircle, Gift, Award, X, CheckCheck } from 'lucide-react';
import { hapticFeedback } from '@/lib/haptics';
import { useAppUser } from '@/hooks/use-app-user';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface Notification {
  id: number;
  type: string;
  content: string | null;
  createdAt: string;
  isRead: boolean;
  actorId: number | null;
  postId: number | null;
  actorUsername: string | null;
  actorAvatar: string | null;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'like':
      return <Heart className="w-5 h-5 text-red-500" />;
    case 'comment':
      return <MessageCircle className="w-5 h-5 text-blue-500" />;
    case 'shot':
      return <Gift className="w-5 h-5 text-amber-500" />;
    case 'achievement':
      return <Award className="w-5 h-5 text-purple-500" />;
    default:
      return <Bell className="w-5 h-5 text-gray-500" />;
  }
};

function formatTimeAgo(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function NotificationCenter({ isOpen, onClose }: NotificationCenterProps) {
  const { userId } = useAppUser();

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications', { credentials: 'include' });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId && isOpen,
    refetchInterval: isOpen ? 30000 : false,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => apiRequest('PATCH', `/api/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAllAsRead = () => {
    hapticFeedback('light');
    markAllReadMutation.mutate();
  };

  const markAsRead = (id: number) => {
    hapticFeedback('light');
    markReadMutation.mutate(id);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white dark:bg-gray-900 z-50 shadow-2xl safe-area-inset"
          >
            <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100 dark:border-gray-800 safe-area-top">
              <div className="flex items-center space-x-3">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="bg-brand-red text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-2">
                {unreadCount > 0 && (
                  <motion.button
                    onClick={markAllAsRead}
                    className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    whileTap={{ scale: 0.9 }}
                  >
                    <CheckCheck className="w-5 h-5" />
                  </motion.button>
                )}
                <motion.button
                  onClick={onClose}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            <div className="overflow-y-auto h-full pb-20">
              {!userId ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">Log in to see notifications</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">No notifications yet</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {notifications.map((notification, index) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`px-4 py-4 flex items-start space-x-3 cursor-pointer transition-colors ${
                        notification.isRead
                          ? 'bg-white dark:bg-gray-900'
                          : 'bg-amber-50 dark:bg-amber-900/20'
                      } hover:bg-gray-50 dark:hover:bg-gray-800`}
                      onClick={() => !notification.isRead && markAsRead(notification.id)}
                    >
                      <div className="flex-shrink-0 mt-1">
                        {notification.actorAvatar ? (
                          <img
                            src={notification.actorAvatar}
                            alt={notification.actorUsername || ''}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                            {getNotificationIcon(notification.type)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div>
                            {notification.actorUsername && (
                              <span className="font-semibold text-gray-900 dark:text-white">
                                @{notification.actorUsername}{' '}
                              </span>
                            )}
                            <span className="text-gray-700 dark:text-gray-300">
                              {notification.content}
                            </span>
                          </div>
                          {!notification.isRead && (
                            <div className="w-2 h-2 bg-brand-red rounded-full flex-shrink-0 ml-2 mt-2" />
                          )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function NotificationBadge({ count }: { count: number }) {
  if (count === 0) return null;
  
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="absolute -top-1 -right-1 bg-brand-red text-white text-xs font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1"
    >
      {count > 99 ? '99+' : count}
    </motion.div>
  );
}
