import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Bell, X, Check, AlertTriangle, Info, CheckCircle, 
  MessageSquare, DollarSign, Users, Settings
} from "lucide-react";

interface Notification {
  id: number;
  type: 'alert' | 'info' | 'success' | 'warning' | 'task' | 'mention';
  title: string;
  message: string;
  isRead: boolean;
  priority: 'low' | 'normal' | 'high' | 'critical';
  createdAt: Date;
  link?: string;
}

const sampleNotifications: Notification[] = [
  { id: 1, type: 'alert', title: 'High Churn Risk Detected', message: '15 premium users showing signs of disengagement', isRead: false, priority: 'critical', createdAt: new Date(Date.now() - 300000) },
  { id: 2, type: 'success', title: 'Weekly Payouts Completed', message: '$12,450 distributed to 8 partner venues', isRead: false, priority: 'normal', createdAt: new Date(Date.now() - 3600000) },
  { id: 3, type: 'info', title: 'New Brand Application', message: 'Casa Noble submitted for approval', isRead: false, priority: 'normal', createdAt: new Date(Date.now() - 7200000) },
  { id: 4, type: 'warning', title: 'Storage Usage Warning', message: 'Object storage at 67% capacity', isRead: true, priority: 'high', createdAt: new Date(Date.now() - 86400000) },
  { id: 5, type: 'mention', title: '@sarah mentioned you', message: 'in task: Review pending brand submissions', isRead: true, priority: 'normal', createdAt: new Date(Date.now() - 172800000) },
  { id: 6, type: 'task', title: 'Task Assigned', message: 'Process GDPR data export request', isRead: true, priority: 'high', createdAt: new Date(Date.now() - 259200000) },
];

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'alert': return <AlertTriangle className="w-5 h-5 text-red-500" />;
    case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
    case 'info': return <Info className="w-5 h-5 text-blue-500" />;
    case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
    case 'mention': return <MessageSquare className="w-5 h-5 text-purple-500" />;
    case 'task': return <Check className="w-5 h-5 text-[#e05841]" />;
    default: return <Bell className="w-5 h-5 text-gray-500" />;
  }
};

const getPriorityIndicator = (priority: string) => {
  switch (priority) {
    case 'critical': return 'border-l-4 border-red-500';
    case 'high': return 'border-l-4 border-orange-500';
    case 'normal': return 'border-l-4 border-blue-500';
    case 'low': return 'border-l-4 border-gray-300';
    default: return '';
  }
};

const formatTimeAgo = (date: Date) => {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>(sampleNotifications);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAsRead = (id: number) => {
    setNotifications(notifications.map(n => 
      n.id === id ? { ...n, isRead: true } : n
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
  };

  const dismissNotification = (id: number) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/20" />
      <Card 
        className="relative w-full max-w-md h-full rounded-none shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader className="flex flex-row items-center justify-between border-b">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg">Notifications</CardTitle>
            {unreadCount > 0 && (
              <Badge className="bg-[#e05841]">{unreadCount} new</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                Mark all read
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-100px)]">
            <div className="divide-y">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No notifications</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div 
                    key={notification.id}
                    className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors ${
                      !notification.isRead ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                    } ${getPriorityIndicator(notification.priority)}`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`font-medium text-sm ${!notification.isRead ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                            {notification.title}
                          </p>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 flex-shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(notification.id);
                            }}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                        <p className="text-sm text-gray-500 mt-0.5">{notification.message}</p>
                        <p className="text-xs text-gray-400 mt-1">{formatTimeAgo(notification.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

export function NotificationBell({ onClick, unreadCount }: { onClick: () => void; unreadCount: number }) {
  return (
    <Button variant="ghost" size="icon" className="relative" onClick={onClick}>
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#e05841] text-white text-xs rounded-full flex items-center justify-center">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Button>
  );
}
