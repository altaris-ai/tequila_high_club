import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  User, CreditCard, Wine, Building2, Bell, Edit, 
  Trash2, Plus, LogIn, Download, Settings, Shield
} from "lucide-react";

interface ActivityItem {
  id: number;
  type: 'user' | 'payment' | 'content' | 'system' | 'team';
  action: string;
  actor: string;
  target?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'user': return <User className="w-4 h-4" />;
    case 'payment': return <CreditCard className="w-4 h-4" />;
    case 'content': return <Wine className="w-4 h-4" />;
    case 'system': return <Settings className="w-4 h-4" />;
    case 'team': return <Shield className="w-4 h-4" />;
    default: return <Bell className="w-4 h-4" />;
  }
};

const getActivityColor = (type: string) => {
  switch (type) {
    case 'user': return 'bg-blue-100 text-blue-700';
    case 'payment': return 'bg-green-100 text-green-700';
    case 'content': return 'bg-amber-100 text-amber-700';
    case 'system': return 'bg-gray-100 text-gray-700';
    case 'team': return 'bg-purple-100 text-purple-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const formatTimeAgo = (date: Date) => {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

export function ActivityFeed() {
  const [activities, setActivities] = useState<ActivityItem[]>([
    { id: 1, type: 'user', action: 'New user registered', actor: '@tequila_lover', timestamp: new Date(Date.now() - 300000) },
    { id: 2, type: 'payment', action: 'Subscription upgraded to Collector', actor: '@maria_agave', timestamp: new Date(Date.now() - 600000) },
    { id: 3, type: 'content', action: 'Added new tequila', actor: 'Admin', target: 'Casa Dragones Joven', timestamp: new Date(Date.now() - 900000) },
    { id: 4, type: 'payment', action: 'Shot gift purchased', actor: '@jake_spirits', target: 'La Cava Miami', timestamp: new Date(Date.now() - 1200000) },
    { id: 5, type: 'system', action: 'Daily backup completed', actor: 'System', timestamp: new Date(Date.now() - 1800000) },
    { id: 6, type: 'team', action: 'Role updated to Manager', actor: 'Super Admin', target: 'Sarah Chen', timestamp: new Date(Date.now() - 3600000) },
    { id: 7, type: 'user', action: 'User reached Level 10', actor: '@agave_master', timestamp: new Date(Date.now() - 7200000) },
    { id: 8, type: 'payment', action: 'Venue payout processed', actor: 'System', target: 'Tequila House NYC ($1,470)', timestamp: new Date(Date.now() - 10800000) },
  ]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#e05841]" />
          Live Activity Feed
          <Badge className="ml-auto bg-green-100 text-green-700 text-xs">Live</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px] px-4">
          <div className="space-y-3 pb-4">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <div className={`p-2 rounded-full ${getActivityColor(activity.type)}`}>
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {activity.action}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    by {activity.actor}
                    {activity.target && <span className="text-[#e05841]"> → {activity.target}</span>}
                  </p>
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap">
                  {formatTimeAgo(activity.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
