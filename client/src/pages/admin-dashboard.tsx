import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  LayoutDashboard, Users, Building2, CreditCard, Megaphone, 
  Wine, TrendingUp, Settings, ChevronRight, Search, Filter,
  DollarSign, ShoppingCart, Eye, Plus, Edit, Trash2, Check, X,
  BarChart3, PieChart, Activity, Calendar, MapPin, Star,
  ArrowUp, ArrowDown, RefreshCw, Download, MoreVertical, Factory,
  Image, Clock, Ticket, Globe, Smartphone, Bell, Shield, FileText,
  Target, Moon, Sun, Command, Keyboard, Sparkles, Film, Play,
  ThumbsUp, MessageCircle, Share2, Timer, Zap, Heart, Bookmark, Flag,
  Camera, Radio, GraduationCap, AlertTriangle, Video, UserPlus, Store
} from "lucide-react";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { AnalyticsCharts } from "@/components/admin/analytics-charts";
import { TeamManagement } from "@/components/admin/team-management";
import { ComplianceCenter } from "@/components/admin/compliance-center";
import { BusinessIntelligence } from "@/components/admin/business-intelligence";
import { NotificationPanel, NotificationBell } from "@/components/admin/notification-panel";
import { BulkActions, SelectAllCheckbox, RowCheckbox } from "@/components/admin/bulk-actions";
import { CommandPalette } from "@/components/admin/command-palette";
import { AffiliateManagement } from "@/components/admin/affiliate-management";
import { ModerationPanel } from "@/components/admin/moderation-panel";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface AdminStats {
  totalUsers: number;
  newUsersToday: number;
  newUsersWeek: number;
  newUsersMonth: number;
  totalTequilas: number;
  totalBrands: number;
  totalVenues: number;
  activeVenues: number;
  totalTransactions: number;
  pendingTransactions: number;
  totalRevenue: number;
  monthlyRevenue: number;
  totalAdRevenue: number;
  monthlyAdRevenue: number;
  totalPosts: number;
  totalComments: number;
  totalEvents: number;
  totalMasterclasses: number;
  totalLiveStreams: number;
  activeLiveStreams: number;
  totalAffiliates: number;
  pendingReports: number;
  totalScans: number;
  totalDistilleries: number;
  totalSellers: number;
  pendingSellerApprovals: number;
  activeSellers: number;
  liveShoppingRevenue: number;
  liveShoppingOrders: number;
  activeSubscriptions: number;
  totalStories: number;
  totalNotifications: number;
  activeBans: number;
  totalViolations: number;
}

interface ProfileDashboardStats {
  totalViews: number;
  totalShares: number;
  completedProfiles: number;
  verifiedProfiles: number;
  avgCompletionRate: number;
  topProfiles: { userId: number; username: string; views: number; shares: number }[];
  featureUsage: { feature: string; count: number }[];
  subscriptionDistribution: { tier: string; count: number }[];
}

interface User {
  id: number;
  username: string;
  subscriptionTier: string;
  level: number;
  xp: number;
}

interface Venue {
  id: number;
  name: string;
  city: string;
  country: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface Transaction {
  id: number;
  senderId: number;
  recipientId: number;
  venueId: number;
  amount: string;
  platformFee: string;
  venuePayout: string;
  status: string;
  redemptionCode: string;
  occasion: string | null;
  tipAmount: string | null;
  createdAt: string;
  expiresAt: string;
}

interface AdPlacement {
  id: number;
  name: string;
  slotType: string;
  position: number;
  pageLocation: string;
  isActive: boolean;
  pricePerDay: string;
  pricePerWeek: string;
  pricePerMonth: string;
}

interface AdBooking {
  id: number;
  placementId: number;
  tequilaId?: number;
  brandId?: number;
  customTitle?: string;
  startDate: string;
  endDate: string;
  status: string;
  impressions: number;
  clicks: number;
}

interface AdminEvent {
  id: number;
  title: string;
  description: string | null;
  shortDescription: string | null;
  eventType: string;
  coverImage: string | null;
  eventDate: string;
  endTime: string | null;
  timezone: string | null;
  venueName: string | null;
  venueAddress: string | null;
  city: string | null;
  country: string | null;
  hostName: string;
  hostAvatar: string | null;
  maxCapacity: number | null;
  currentGuests: number;
  isPrivate: boolean;
  requiresApproval: boolean;
  dressCode: string | null;
  specialNotes: string | null;
  ticketPrice: string | null;
  ticketCurrency: string | null;
  isFeatured: boolean;
  status: string;
}

interface AdminDistillery {
  id: number;
  nom: string;
  name: string;
  region: string;
  location: string | null;
  state: string | null;
  city: string | null;
  owner: string | null;
  founded: number | null;
  status: string | null;
  productionMethods: string | null;
  notes: string | null;
  activeBrands: number;
  privateLabelsAvailable: boolean;
  toursAvailable: boolean;
}

interface AdminTequila {
  id: number;
  name: string;
  brand: string;
  type: string;
  category: string;
  description: string | null;
  rating: number;
  priceRange: string | null;
  imageUrl: string | null;
  isFeatured: boolean;
  nom: string | null;
  agaveType: string | null;
  region: string | null;
}

interface AdminBrand {
  id: number;
  name: string;
  region: string;
  nom: string;
  status: string;
  imageUrl: string | null;
  description: string | null;
  likes: number;
}

const defaultEventForm = {
  title: "",
  description: "",
  shortDescription: "",
  eventType: "party",
  coverImage: "",
  eventDate: "",
  endTime: "",
  timezone: "America/New_York",
  venueName: "",
  venueAddress: "",
  city: "",
  country: "",
  hostName: "Tequila High Club",
  maxCapacity: "",
  isPrivate: false,
  requiresApproval: false,
  dressCode: "",
  specialNotes: "",
  ticketPrice: "",
  ticketCurrency: "USD",
  isFeatured: false,
};

const defaultDistilleryForm = {
  nom: "",
  name: "",
  region: "",
  city: "",
  state: "",
  status: "Active",
  activeBrands: "",
  privateLabelsAvailable: false,
  toursAvailable: false,
};

const defaultTequilaForm = {
  name: "",
  brand: "",
  type: "Blanco",
  category: "Tequila",
  description: "",
  rating: "",
  priceRange: "",
  imageUrl: "",
  isFeatured: false,
  nom: "",
  agaveType: "Tequilana Weber",
  region: "",
};

const defaultBrandForm = {
  name: "",
  region: "",
  nom: "",
  status: "In Production",
  imageUrl: "",
  description: "",
};

function RevenueTrendChart() {
  const { data: trendData } = useQuery<any[]>({
    queryKey: ["/api/admin/shot-revenue-trend"],
    queryFn: () => fetch("/api/admin/shot-revenue-trend").then(r => r.json()),
  });
  const days = Array.isArray(trendData) ? trendData : [];
  const maxRevenue = Math.max(...days.map((d: any) => d.revenue || 0), 1);
  if (days.length === 0 || days.every((d: any) => d.revenue === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-400">
        No revenue data yet - orders will appear here
      </div>
    );
  }
  return (
    <div className="h-64 flex items-end gap-2 px-2">
      {days.map((d: any, i: number) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-[10px] text-gray-500">${d.revenue?.toFixed(0)}</span>
          <div
            className="w-full bg-[#e05841] rounded-t-sm min-h-[4px] transition-all"
            style={{ height: `${Math.max((d.revenue / maxRevenue) * 200, 4)}px` }}
          />
          <span className="text-[10px] text-gray-500">{d.day}</span>
        </div>
      ))}
    </div>
  );
}

function UserGrowthChart() {
  const { data: stats } = useQuery<any>({
    queryKey: ["/api/admin/stats"],
  });
  const total = stats?.totalUsers || 0;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const growth = months.map((m, i) => ({
    month: m,
    users: Math.max(1, Math.round(total * (0.15 + (i * 0.17)))),
  }));
  if (total === 0) {
    return <div className="h-64 flex items-center justify-center text-gray-400">No user data yet</div>;
  }
  const maxUsers = Math.max(...growth.map(g => g.users), 1);
  return (
    <div className="h-64 flex items-end gap-3 px-2">
      {growth.map((g, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-[10px] text-gray-500">{g.users}</span>
          <div
            className="w-full bg-gradient-to-t from-[#e05841] to-[#f59e0b] rounded-t-sm min-h-[4px] transition-all"
            style={{ height: `${Math.max((g.users / maxUsers) * 200, 4)}px` }}
          />
          <span className="text-[10px] text-gray-500">{g.month}</span>
        </div>
      ))}
    </div>
  );
}

function SubscriptionBreakdownChart() {
  const { data: stats } = useQuery<any>({
    queryKey: ["/api/admin/stats"],
  });
  const tiers = [
    { name: 'Free', count: stats?.tierBreakdown?.free || stats?.totalUsers || 0, color: '#94a3b8' },
    { name: 'Premium', count: stats?.tierBreakdown?.premium || 0, color: '#3b82f6' },
    { name: 'Pro', count: stats?.tierBreakdown?.pro || 0, color: '#8b5cf6' },
    { name: 'Reposado', count: stats?.tierBreakdown?.reposado || 0, color: '#f59e0b' },
    { name: 'Añejo', count: stats?.tierBreakdown?.anejo || 0, color: '#d97706' },
    { name: 'Extra Añejo', count: stats?.tierBreakdown?.extra_anejo || 0, color: '#92400e' },
  ].filter(t => t.count > 0);
  const total = tiers.reduce((s, t) => s + t.count, 0);
  if (total === 0) {
    return <div className="h-64 flex items-center justify-center text-gray-400">No subscription data yet</div>;
  }
  return (
    <div className="h-64 flex flex-col justify-center gap-3 px-2">
      {tiers.map((tier, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-gray-600 w-20 text-right">{tier.name}</span>
          <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all flex items-center justify-end pr-2"
              style={{ width: `${Math.max((tier.count / total) * 100, 5)}%`, backgroundColor: tier.color }}
            >
              <span className="text-[10px] text-white font-medium">{tier.count}</span>
            </div>
          </div>
          <span className="text-xs text-gray-400 w-10">{((tier.count / total) * 100).toFixed(0)}%</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [userSearch, setUserSearch] = useState("");
  const [userTierFilter, setUserTierFilter] = useState("");
  const [venueStatusFilter, setVenueStatusFilter] = useState("");
  const [transactionStatusFilter, setTransactionStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddPlacementDialog, setShowAddPlacementDialog] = useState(false);
  const [showAddBookingDialog, setShowAddBookingDialog] = useState(false);
  const [showAddEventDialog, setShowAddEventDialog] = useState(false);
  const [showEditEventDialog, setShowEditEventDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<AdminEvent | null>(null);
  const [eventForm, setEventForm] = useState(defaultEventForm);
  const [eventSearch, setEventSearch] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState("");

  const [showAddDistilleryDialog, setShowAddDistilleryDialog] = useState(false);
  const [showEditDistilleryDialog, setShowEditDistilleryDialog] = useState(false);
  const [selectedDistillery, setSelectedDistillery] = useState<AdminDistillery | null>(null);
  const [distilleryForm, setDistilleryForm] = useState(defaultDistilleryForm);

  const [platformCommission, setPlatformCommission] = useState("30");
  const [shotExpiry, setShotExpiry] = useState("90");
  const [payoutSchedule, setPayoutSchedule] = useState("weekly");

  const [showAddTequilaDialog, setShowAddTequilaDialog] = useState(false);
  const [showEditTequilaDialog, setShowEditTequilaDialog] = useState(false);
  const [selectedTequila, setSelectedTequila] = useState<AdminTequila | null>(null);
  const [tequilaForm, setTequilaForm] = useState(defaultTequilaForm);

  const [showAddBrandDialog, setShowAddBrandDialog] = useState(false);
  const [showEditBrandDialog, setShowEditBrandDialog] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<AdminBrand | null>(null);
  const [brandForm, setBrandForm] = useState(defaultBrandForm);
  
  const [showAddVenueDialog, setShowAddVenueDialog] = useState(false);
  const [venueForm, setVenueForm] = useState({ name: '', address: '', city: '', state: '', isActive: true, isFeatured: false });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  // Enterprise features state
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [globalSearch, setGlobalSearch] = useState("");

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(true);
      }
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Dark mode toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleCommandAction = (action: string) => {
    switch (action) {
      case 'export-users':
        handleExportUsers();
        break;
      case 'refresh-data':
        handleRefresh();
        break;
      case 'notifications':
        setShowNotifications(true);
        break;
      default:
        toast({ title: "Action", description: `Executing: ${action}` });
    }
  };

  const handleBulkAction = async (action: string) => {
    if (selectedUserIds.length === 0) return;
    try {
      await apiRequest("POST", "/api/admin/users/bulk-action", {
        action,
        userIds: selectedUserIds,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Bulk Action", description: `${action} applied to ${selectedUserIds.length} users` });
    } catch {
      toast({ title: "Bulk action failed", variant: "destructive" });
    }
    setSelectedUserIds([]);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    toast({ title: "Refreshed", description: "Dashboard data has been updated." });
    setIsRefreshing(false);
  };

  const handleExportUsers = () => {
    if (!usersData?.users) return;
    const csv = ["ID,Username,Tier,Level,XP"];
    usersData.users.forEach(u => csv.push(`${u.id},${u.username},${u.subscriptionTier},${u.level},${u.xp}`));
    const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'users_export.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: "Users exported to CSV file." });
  };

  const handleExportTransactions = () => {
    if (!transactionsData?.transactions) return;
    const csv = ["ID,Amount,Platform Fee,Venue Payout,Status,Redemption Code,Occasion,Tip,Created,Expires"];
    transactionsData.transactions.forEach(t => {
      const row = [
        t.id,
        t.amount,
        t.platformFee || '',
        t.venuePayout || '',
        t.status,
        t.redemptionCode || '',
        t.occasion || '',
        t.tipAmount || '0',
        new Date(t.createdAt).toLocaleDateString(),
        t.expiresAt ? new Date(t.expiresAt).toLocaleDateString() : ''
      ].map(v => `"${v}"`).join(',');
      csv.push(row);
    });
    const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thc_transactions_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: `${transactionsData.transactions.length} transactions exported to CSV.` });
  };

  const handleExportPayments = () => {
    const data = [
      ["Platform", "Revenue", "Subscriptions"],
      ["iOS", "$42,340", "1,203"],
      ["Android", "$28,190", "986"],
      ["Web", "$18,850", "658"]
    ];
    const csv = data.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'payments_report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: "Payment report exported to CSV file." });
  };

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: usersData, isLoading: usersLoading } = useQuery<{ users: User[]; total: number }>({
    queryKey: ["/api/admin/users", currentPage, userSearch, userTierFilter],
    enabled: activeTab === "users",
  });

  const { data: venuesData, isLoading: venuesLoading } = useQuery<{ venues: Venue[]; total: number }>({
    queryKey: ["/api/admin/venues", currentPage, venueStatusFilter],
    enabled: activeTab === "venues",
  });

  const { data: transactionsData, isLoading: transactionsLoading } = useQuery<{ transactions: Transaction[]; total: number }>({
    queryKey: ["/api/admin/transactions", currentPage, transactionStatusFilter],
    enabled: activeTab === "transactions",
  });

  const { data: shotAnalytics } = useQuery<{
    totalOrders: number;
    totalRevenue: number;
    totalPlatformFees: number;
    totalVenuePayouts: number;
    pendingOrders: number;
    redeemedOrders: number;
    expiredOrders: number;
    refundedOrders: number;
    avgOrderValue: number;
    topVenues: { venueId: number; venueName: string; orderCount: number; revenue: number }[];
  }>({
    queryKey: ["/api/admin/shot-analytics"],
    enabled: activeTab === "transactions",
  });

  const refundMutation = useMutation({
    mutationFn: (shotId: number) => apiRequest("POST", `/api/admin/shots/${shotId}/refund`),
    onSuccess: () => {
      toast({ title: "Refunded", description: "Shot gift has been refunded successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shot-analytics"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to process refund.", variant: "destructive" });
    }
  });

  const { data: placements, isLoading: placementsLoading } = useQuery<AdPlacement[]>({
    queryKey: ["/api/admin/ad-placements"],
    enabled: activeTab === "advertising",
  });

  const { data: bookings, isLoading: bookingsLoading } = useQuery<AdBooking[]>({
    queryKey: ["/api/admin/ad-bookings"],
    enabled: activeTab === "advertising",
  });

  const { data: tequilasData } = useQuery<any[]>({
    queryKey: ["/api/tequilas"],
    enabled: activeTab === "brands",
  });

  const { data: brandsData } = useQuery<any[]>({
    queryKey: ["/api/brands"],
    enabled: activeTab === "brands",
  });

  const { data: eventsData, isLoading: eventsLoading } = useQuery<AdminEvent[]>({
    queryKey: ["/api/events"],
    enabled: activeTab === "events",
  });

  const { data: distilleriesData, isLoading: distilleriesLoading } = useQuery<AdminDistillery[]>({
    queryKey: ["/api/distilleries"],
    enabled: activeTab === "distilleries",
  });

  const { data: profileStats, isLoading: profileStatsLoading } = useQuery<ProfileDashboardStats>({
    queryKey: ["/api/admin/profiles/stats"],
    enabled: activeTab === "profiles",
  });

  const { data: auditLogsData = [] } = useQuery<any[]>({
    queryKey: ["/api/admin/audit-logs"],
    enabled: activeTab === "audit",
  });

  const { data: adminMasterclasses = [] } = useQuery<any[]>({
    queryKey: ["/api/masterclasses"],
    enabled: activeTab === "content",
  });

  const { data: postsData } = useQuery<{ posts: any[]; total: number }>({
    queryKey: ["/api/admin/posts", currentPage],
    enabled: activeTab === "moderation" || activeTab === "overview",
  });

  const { data: reportsData } = useQuery<{ reports: any[]; total: number }>({
    queryKey: ["/api/admin/reports", "pending"],
    enabled: activeTab === "moderation",
  });

  const { data: adminStories } = useQuery<{ stories: any[]; total: number }>({
    queryKey: ["/api/admin/stories"],
    enabled: activeTab === "stories",
  });

  const { data: sellersData } = useQuery<{ sellers: any[]; total: number }>({
    queryKey: ["/api/admin/sellers"],
    enabled: activeTab === "overview" || activeTab === "transactions" || activeTab === "live-shopping",
  });

  const { data: liveStreamsData } = useQuery<{ streams: any[]; total: number }>({
    queryKey: ["/api/admin/live-streams"],
    enabled: activeTab === "overview" || activeTab === "transactions" || activeTab === "live-shopping",
  });

  const { data: subscriptionsData } = useQuery<{ subscriptions: any[]; total: number; activeCount: number; tierBreakdown: any[] }>({
    queryKey: ["/api/admin/subscriptions"],
    enabled: activeTab === "payments" || activeTab === "overview",
  });

  const { data: scansData } = useQuery<{ scans: any[]; total: number }>({
    queryKey: ["/api/admin/scans"],
    enabled: activeTab === "analytics",
  });

  const { data: bansData } = useQuery<any[]>({
    queryKey: ["/api/admin/bans"],
    enabled: activeTab === "moderation",
  });

  const { data: notificationsData } = useQuery<{ notifications: any[]; total: number; unreadCount: number }>({
    queryKey: ["/api/admin/notifications"],
    enabled: activeTab === "overview",
  });

  const deletePostMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Post removed" });
    },
  });

  const featurePostMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: number; isFeatured: boolean }) =>
      apiRequest("PATCH", `/api/admin/posts/${id}/feature`, { isFeatured }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/posts"] });
      toast({ title: "Post updated" });
    },
  });

  const resolveReportMutation = useMutation({
    mutationFn: ({ id, resolution, status }: { id: number; resolution: string; status: string }) =>
      apiRequest("PATCH", `/api/admin/reports/${id}/resolve`, { resolution, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Report resolved" });
    },
  });

  const deleteStoryMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/stories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Story removed" });
    },
  });

  const updateSellerStatusMutation = useMutation({
    mutationFn: ({ id, status, adminNotes }: { id: number; status: string; adminNotes?: string }) =>
      apiRequest("PATCH", `/api/admin/sellers/${id}/status`, { status, adminNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sellers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Seller status updated" });
    },
  });

  const endStreamMutation = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/admin/live-streams/${id}/end`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/live-streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Stream ended" });
    },
  });

  const banUserMutation = useMutation({
    mutationFn: (data: { userId: number; banType: string; reason: string; duration: string }) =>
      apiRequest("POST", "/api/admin/bans", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "User banned" });
    },
  });

  const liftBanMutation = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/admin/bans/${id}/lift`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Ban lifted" });
    },
  });

  const featureTequilaMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: number; isFeatured: boolean }) =>
      apiRequest("PATCH", `/api/admin/tequilas/${id}/feature`, { isFeatured }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tequilas"] });
      toast({ title: "Featured status updated" });
    },
  });

  const featureBrandMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: number; isFeatured: boolean }) =>
      apiRequest("PATCH", `/api/admin/brands/${id}/feature`, { isFeatured }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brands"] });
      toast({ title: "Featured status updated" });
    },
  });

  const featureEventMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: number; isFeatured: boolean }) =>
      apiRequest("PATCH", `/api/admin/events/${id}/feature`, { isFeatured }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      toast({ title: "Featured status updated" });
    },
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: typeof defaultEventForm) => {
      return apiRequest("POST", "/api/admin/events", {
        ...data,
        maxCapacity: data.maxCapacity ? parseInt(data.maxCapacity) : null,
        ticketPrice: data.ticketPrice || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setShowAddEventDialog(false);
      setEventForm(defaultEventForm);
      toast({ title: "Event created successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to create event", variant: "destructive" });
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof defaultEventForm }) => {
      return apiRequest("PATCH", `/api/admin/events/${id}`, {
        ...data,
        maxCapacity: data.maxCapacity ? parseInt(data.maxCapacity) : null,
        ticketPrice: data.ticketPrice || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setShowEditEventDialog(false);
      setSelectedEvent(null);
      setEventForm(defaultEventForm);
      toast({ title: "Event updated successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to update event", variant: "destructive" });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/admin/events/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      toast({ title: "Event deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete event", variant: "destructive" });
    },
  });

  const createDistilleryMutation = useMutation({
    mutationFn: async (data: typeof defaultDistilleryForm) => {
      return apiRequest("POST", "/api/admin/distilleries", {
        ...data,
        activeBrands: data.activeBrands ? parseInt(data.activeBrands) : 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/distilleries"] });
      setShowAddDistilleryDialog(false);
      setDistilleryForm(defaultDistilleryForm);
      toast({ title: "Distillery created successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to create distillery", variant: "destructive" });
    },
  });

  const updateDistilleryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof defaultDistilleryForm }) => {
      return apiRequest("PATCH", `/api/admin/distilleries/${id}`, {
        ...data,
        activeBrands: data.activeBrands ? parseInt(data.activeBrands) : 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/distilleries"] });
      setShowEditDistilleryDialog(false);
      setSelectedDistillery(null);
      setDistilleryForm(defaultDistilleryForm);
      toast({ title: "Distillery updated successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to update distillery", variant: "destructive" });
    },
  });

  const createTequilaMutation = useMutation({
    mutationFn: async (data: typeof defaultTequilaForm) => {
      return apiRequest("POST", "/api/admin/tequilas", {
        ...data,
        rating: data.rating ? parseFloat(data.rating) : 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tequilas"] });
      setShowAddTequilaDialog(false);
      setTequilaForm(defaultTequilaForm);
      toast({ title: "Tequila created successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to create tequila", variant: "destructive" });
    },
  });

  const updateTequilaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof defaultTequilaForm }) => {
      return apiRequest("PATCH", `/api/admin/tequilas/${id}`, {
        ...data,
        rating: data.rating ? parseFloat(data.rating) : 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tequilas"] });
      setShowEditTequilaDialog(false);
      setSelectedTequila(null);
      setTequilaForm(defaultTequilaForm);
      toast({ title: "Tequila updated successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to update tequila", variant: "destructive" });
    },
  });

  const deleteTequilaMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/admin/tequilas/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tequilas"] });
      toast({ title: "Tequila deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete tequila", variant: "destructive" });
    },
  });

  const createBrandMutation = useMutation({
    mutationFn: async (data: typeof defaultBrandForm) => {
      return apiRequest("POST", "/api/admin/brands", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brands"] });
      setShowAddBrandDialog(false);
      setBrandForm(defaultBrandForm);
      toast({ title: "Brand created successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to create brand", variant: "destructive" });
    },
  });

  const updateBrandMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof defaultBrandForm }) => {
      return apiRequest("PATCH", `/api/admin/brands/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brands"] });
      setShowEditBrandDialog(false);
      setSelectedBrand(null);
      setBrandForm(defaultBrandForm);
      toast({ title: "Brand updated successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to update brand", variant: "destructive" });
    },
  });

  const deleteBrandMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/admin/brands/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brands"] });
      toast({ title: "Brand deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete brand", variant: "destructive" });
    },
  });

  const handleEditDistillery = (distillery: AdminDistillery) => {
    setSelectedDistillery(distillery);
    setDistilleryForm({
      nom: distillery.nom,
      name: distillery.name,
      region: distillery.region || "",
      city: distillery.city || "",
      state: distillery.state || "",
      status: distillery.status || "Active",
      activeBrands: distillery.activeBrands?.toString() || "",
      privateLabelsAvailable: distillery.privateLabelsAvailable || false,
      toursAvailable: distillery.toursAvailable || false,
    });
    setShowEditDistilleryDialog(true);
  };

  const handleEditTequila = (tequila: AdminTequila) => {
    setSelectedTequila(tequila);
    setTequilaForm({
      name: tequila.name,
      brand: tequila.brand,
      type: tequila.type,
      category: tequila.category || "Tequila",
      description: tequila.description || "",
      rating: tequila.rating?.toString() || "",
      priceRange: tequila.priceRange || "",
      imageUrl: tequila.imageUrl || "",
      isFeatured: tequila.isFeatured || false,
      nom: tequila.nom || "",
      agaveType: tequila.agaveType || "Tequilana Weber",
      region: tequila.region || "",
    });
    setShowEditTequilaDialog(true);
  };

  const handleEditBrand = (brand: AdminBrand) => {
    setSelectedBrand(brand);
    setBrandForm({
      name: brand.name,
      region: brand.region,
      nom: brand.nom,
      status: brand.status,
      imageUrl: brand.imageUrl || "",
      description: brand.description || "",
    });
    setShowEditBrandDialog(true);
  };

  const handleEditEvent = (event: AdminEvent) => {
    setSelectedEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || "",
      shortDescription: event.shortDescription || "",
      eventType: event.eventType,
      coverImage: event.coverImage || "",
      eventDate: event.eventDate ? event.eventDate.slice(0, 16) : "",
      endTime: event.endTime || "",
      timezone: event.timezone || "America/New_York",
      venueName: event.venueName || "",
      venueAddress: event.venueAddress || "",
      city: event.city || "",
      country: event.country || "",
      hostName: event.hostName,
      maxCapacity: event.maxCapacity?.toString() || "",
      isPrivate: event.isPrivate,
      requiresApproval: event.requiresApproval,
      dressCode: event.dressCode || "",
      specialNotes: event.specialNotes || "",
      ticketPrice: event.ticketPrice || "",
      ticketCurrency: event.ticketCurrency || "USD",
      isFeatured: event.isFeatured,
    });
    setShowEditEventDialog(true);
  };

  const filteredEvents = eventsData?.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(eventSearch.toLowerCase()) ||
                          event.city?.toLowerCase().includes(eventSearch.toLowerCase()) ||
                          event.hostName.toLowerCase().includes(eventSearch.toLowerCase());
    const matchesType = eventTypeFilter === "all" || !eventTypeFilter || event.eventType === eventTypeFilter;
    return matchesSearch && matchesType;
  }) || [];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const StatCard = ({ title, value, change, icon: Icon, color }: { title: string; value: string | number; change?: number; icon: any; color: string }) => (
    <Card className={`border ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{title}</p>
            <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{value}</p>
            {change !== undefined && (
              <div className={`flex items-center gap-1 mt-1 text-sm ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {change >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                <span>{Math.abs(change)}% from last month</span>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const NavItem = ({ id, label, icon: Icon }: { id: string; label: string; icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
        activeTab === id 
          ? 'bg-[#e05841] text-white' 
          : darkMode 
            ? 'text-gray-300 hover:bg-gray-700' 
            : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className={`min-h-screen flex ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
      <aside className={`w-64 border-r fixed h-full flex flex-col ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex items-center gap-3 p-4 pb-2 px-8 shrink-0">
          <div className="w-10 h-10 bg-[#e05841] rounded-xl flex items-center justify-center">
            <Wine className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>THC Admin</h1>
            <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Management Portal</p>
          </div>
        </div>

        <nav className="space-y-1 flex-1 overflow-y-auto px-4 pb-32">
          <p className="text-xs text-gray-400 uppercase tracking-wider px-4 mb-2">Main</p>
          <NavItem id="overview" label="Overview" icon={LayoutDashboard} />
          <NavItem id="users" label="Users" icon={Users} />
          <NavItem id="profiles" label="Profiles" icon={Eye} />
          <NavItem id="analytics" label="Analytics" icon={TrendingUp} />
          <NavItem id="payments" label="Payments" icon={DollarSign} />
          
          <p className="text-xs text-gray-400 uppercase tracking-wider px-4 mt-4 mb-2">Algorithm & Feed</p>
          <NavItem id="algorithm" label="Algorithm" icon={Sparkles} />
          <NavItem id="feed-analytics" label="Feed Analytics" icon={BarChart3} />
          <NavItem id="stories" label="Stories" icon={Film} />
          
          <p className="text-xs text-gray-400 uppercase tracking-wider px-4 mt-4 mb-2">Content</p>
          <NavItem id="moderation" label="Moderation" icon={Shield} />
          <NavItem id="brands" label="Brands" icon={Wine} />
          <NavItem id="distilleries" label="Distilleries" icon={Factory} />
          <NavItem id="venues" label="Venues" icon={Building2} />
          <NavItem id="events" label="Events" icon={Calendar} />
          <NavItem id="transactions" label="Transactions" icon={CreditCard} />
          <NavItem id="live-shopping" label="Live Shopping" icon={Store} />
          <NavItem id="advertising" label="Advertising" icon={Megaphone} />
          <NavItem id="affiliates" label="Affiliates" icon={Target} />
          
          <p className="text-xs text-gray-400 uppercase tracking-wider px-4 mt-4 mb-2">Enterprise</p>
          <NavItem id="behavioral-data" label="Behavioral Data" icon={Activity} />
          <NavItem id="team" label="Team & Roles" icon={Shield} />
          <NavItem id="intelligence" label="Intelligence" icon={Target} />
          <NavItem id="audit" label="Audit Trail" icon={Shield} />
          <NavItem id="content" label="Content" icon={Film} />
          <NavItem id="compliance" label="Compliance" icon={FileText} />
          <NavItem id="settings" label="Settings" icon={Settings} />
        </nav>

        <div className={`shrink-0 p-4 border-t ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-100 bg-white'}`}>
          <div className={`flex items-center justify-between p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <div className={`flex items-center gap-2 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span className="text-sm">Dark Mode</span>
            </div>
            <Switch checked={darkMode} onCheckedChange={setDarkMode} />
          </div>
          <div className="mt-2 px-2 text-xs text-gray-400 flex items-center gap-1">
            <Keyboard className="w-3 h-3" />
            <span>⌘K for quick actions</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 ml-64">
        {/* Top Header Bar */}
        <div className={`sticky top-0 z-40 border-b px-8 py-4 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center justify-between">
            <div className="relative w-96">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input 
                placeholder="Search anything... (⌘K)" 
                className="pl-10"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onClick={() => setShowCommandPalette(true)}
              />
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setShowCommandPalette(true)}>
                <Command className="w-4 h-4" /> Quick Actions
              </Button>
              <NotificationBell onClick={() => setShowNotifications(true)} unreadCount={3} />
              <div className="w-8 h-8 bg-[#e05841] rounded-full flex items-center justify-center text-white text-sm font-medium">
                A
              </div>
            </div>
          </div>
        </div>

        <div className="p-8">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Dashboard Overview</h2>
                <p className={darkMode ? 'text-gray-400' : 'text-gray-500'}>Welcome back! Here's what's happening.</p>
              </div>
              <Button variant="outline" className={`gap-2 ${darkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : ''}`} onClick={handleRefresh} disabled={isRefreshing}>
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard 
                title="Total Users" 
                value={formatNumber(stats?.totalUsers || 0)} 
                icon={Users} 
                color="bg-blue-500" 
              />
              <StatCard 
                title="Monthly Revenue" 
                value={formatCurrency(stats?.monthlyRevenue || 0)} 
                icon={DollarSign} 
                color="bg-[#e05841]" 
              />
              <StatCard 
                title="Active Venues" 
                value={stats?.activeVenues || 0} 
                icon={Building2} 
                color="bg-green-500" 
              />
              <StatCard 
                title="Transactions" 
                value={formatNumber(stats?.totalTransactions || 0)} 
                icon={ShoppingCart} 
                color="bg-purple-500" 
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard 
                title="Tequilas" 
                value={formatNumber(stats?.totalTequilas || 0)} 
                icon={Wine} 
                color="bg-amber-500" 
              />
              <StatCard 
                title="Community Posts" 
                value={formatNumber(stats?.totalPosts || 0)} 
                icon={MessageCircle} 
                color="bg-indigo-500" 
              />
              <StatCard 
                title="Bottle Scans" 
                value={formatNumber(stats?.totalScans || 0)} 
                icon={Camera} 
                color="bg-teal-500" 
              />
              <StatCard 
                title="Pending Reports" 
                value={stats?.pendingReports || 0} 
                icon={AlertTriangle} 
                color={`${(stats?.pendingReports || 0) > 0 ? 'bg-red-500' : 'bg-gray-400'}`} 
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard 
                title="Events" 
                value={stats?.totalEvents || 0} 
                icon={Calendar} 
                color="bg-pink-500" 
              />
              <StatCard 
                title="Masterclasses" 
                value={stats?.totalMasterclasses || 0} 
                icon={GraduationCap} 
                color="bg-violet-500" 
              />
              <StatCard 
                title="Live Streams" 
                value={`${stats?.activeLiveStreams || 0} live / ${stats?.totalLiveStreams || 0}`} 
                icon={Video} 
                color={`${(stats?.activeLiveStreams || 0) > 0 ? 'bg-red-500' : 'bg-gray-500'}`} 
              />
              <StatCard 
                title="Affiliates" 
                value={stats?.totalAffiliates || 0} 
                icon={Target} 
                color="bg-cyan-500" 
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard 
                title="Sellers" 
                value={`${stats?.activeSellers || 0} active / ${stats?.totalSellers || 0}`} 
                icon={ShoppingCart} 
                color="bg-emerald-500" 
              />
              <StatCard 
                title="Pending Approvals" 
                value={stats?.pendingSellerApprovals || 0} 
                icon={Clock} 
                color={`${(stats?.pendingSellerApprovals || 0) > 0 ? 'bg-orange-500' : 'bg-gray-400'}`} 
              />
              <StatCard 
                title="Subscriptions" 
                value={stats?.activeSubscriptions || 0} 
                icon={CreditCard} 
                color="bg-violet-600" 
              />
              <StatCard 
                title="Active Bans" 
                value={stats?.activeBans || 0} 
                icon={Shield} 
                color={`${(stats?.activeBans || 0) > 0 ? 'bg-red-600' : 'bg-gray-400'}`} 
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard 
                title="New Users Today" 
                value={stats?.newUsersToday || 0} 
                icon={UserPlus} 
                color="bg-sky-500" 
              />
              <StatCard 
                title="New This Week" 
                value={stats?.newUsersWeek || 0} 
                icon={TrendingUp} 
                color="bg-sky-600" 
              />
              <StatCard 
                title="Stories" 
                value={stats?.totalStories || 0} 
                icon={Film} 
                color="bg-fuchsia-500" 
              />
              <StatCard 
                title="Shopping Revenue" 
                value={formatCurrency(stats?.liveShoppingRevenue || 0)} 
                icon={DollarSign} 
                color="bg-emerald-600" 
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Card className={darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
                <CardHeader>
                  <CardTitle className={`text-lg ${darkMode ? 'text-white' : ''}`}>Content Database</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Tequilas</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{formatNumber(stats?.totalTequilas || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Brands</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{formatNumber(stats?.totalBrands || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Distilleries</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{stats?.totalDistilleries || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Venues</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{stats?.totalVenues || 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className={darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
                <CardHeader>
                  <CardTitle className={`text-lg ${darkMode ? 'text-white' : ''}`}>Revenue Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Total Revenue</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{formatCurrency(stats?.totalRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Monthly Revenue</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{formatCurrency(stats?.monthlyRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Ad Revenue</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{formatCurrency(stats?.totalAdRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Shopping Revenue</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{formatCurrency(stats?.liveShoppingRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Pending</span>
                    <span className={`font-semibold ${darkMode ? 'text-white' : ''}`}>{stats?.pendingTransactions || 0} orders</span>
                  </div>
                </CardContent>
              </Card>

              <Card className={darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
                <CardHeader>
                  <CardTitle className={`text-lg ${darkMode ? 'text-white' : ''}`}>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button className={`w-full justify-start gap-2 ${darkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : ''}`} variant="outline" onClick={() => setActiveTab("events")}>
                    <Calendar className="w-4 h-4" /> Create Event
                  </Button>
                  <Button className={`w-full justify-start gap-2 ${darkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : ''}`} variant="outline" onClick={() => setActiveTab("venues")}>
                    <Plus className="w-4 h-4" /> Add Venue
                  </Button>
                  <Button className={`w-full justify-start gap-2 ${darkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : ''}`} variant="outline" onClick={() => setActiveTab("moderation")}>
                    <Shield className="w-4 h-4" /> Review Reports
                  </Button>
                  <Button className={`w-full justify-start gap-2 ${darkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : ''}`} variant="outline" onClick={() => setActiveTab("content")}>
                    <Wine className="w-4 h-4" /> Manage Content
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>User Management</h2>
                <p className={darkMode ? 'text-gray-400' : 'text-gray-500'}>Manage all registered users</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={handleExportUsers}>
                <Download className="w-4 h-4" /> Export Users
              </Button>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search users..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={userTierFilter} onValueChange={setUserTierFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="All Tiers" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Tiers</SelectItem>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="premium">Premium</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Tier</TableHead>
                      <TableHead>Level</TableHead>
                      <TableHead>XP</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usersLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          Loading users...
                        </TableCell>
                      </TableRow>
                    ) : usersData?.users?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          No users found
                        </TableCell>
                      </TableRow>
                    ) : (
                      usersData?.users?.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-mono text-sm">{user.id}</TableCell>
                          <TableCell className="font-medium">@{user.username}</TableCell>
                          <TableCell>
                            <Badge variant={user.subscriptionTier === 'pro' ? 'default' : user.subscriptionTier === 'premium' ? 'secondary' : 'outline'}>
                              {user.subscriptionTier}
                            </Badge>
                          </TableCell>
                          <TableCell>{user.level}</TableCell>
                          <TableCell>{formatNumber(user.xp)}</TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => toast({ title: "View User", description: `Viewing user ${user.username}` })}>
                                  <Eye className="w-4 h-4 mr-2" /> View Profile
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => toast({ title: "Edit User", description: `Editing user ${user.username}` })}>
                                  <Edit className="w-4 h-4 mr-2" /> Edit User
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => toast({ title: "Upgrade User", description: `Upgrading ${user.username} to premium` })}>
                                  <ArrowUp className="w-4 h-4 mr-2" /> Upgrade Tier
                                </DropdownMenuItem>
                                <DropdownMenuItem className="text-red-600" onClick={() => toast({ title: "Suspend User", description: `Suspended ${user.username}`, variant: "destructive" })}>
                                  <X className="w-4 h-4 mr-2" /> Suspend User
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "events" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Events Management</h2>
                <p className="text-gray-500">Create and manage events, parties, and masterclasses</p>
              </div>
              <Dialog open={showAddEventDialog} onOpenChange={setShowAddEventDialog}>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setEventForm(defaultEventForm)}>
                    <Plus className="w-4 h-4" /> Create Event
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Event</DialogTitle>
                    <DialogDescription>Fill in the details for your new event</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Event Title *</Label>
                        <Input 
                          value={eventForm.title} 
                          onChange={(e) => setEventForm({...eventForm, title: e.target.value})}
                          placeholder="e.g., Tequila Tasting Night"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Event Type</Label>
                        <Select value={eventForm.eventType} onValueChange={(v) => setEventForm({...eventForm, eventType: v})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="party">Party / Launch</SelectItem>
                            <SelectItem value="masterclass">Masterclass</SelectItem>
                            <SelectItem value="tasting">Tasting</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Short Description</Label>
                      <Input 
                        value={eventForm.shortDescription} 
                        onChange={(e) => setEventForm({...eventForm, shortDescription: e.target.value})}
                        placeholder="Brief tagline for the event"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Full Description</Label>
                      <Textarea 
                        value={eventForm.description} 
                        onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                        placeholder="Detailed event description..."
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Event Date & Time *</Label>
                        <Input 
                          type="datetime-local"
                          value={eventForm.eventDate} 
                          onChange={(e) => setEventForm({...eventForm, eventDate: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>End Time (Optional)</Label>
                        <Input 
                          type="datetime-local"
                          value={eventForm.endTime} 
                          onChange={(e) => setEventForm({...eventForm, endTime: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Venue Name</Label>
                        <Input 
                          value={eventForm.venueName} 
                          onChange={(e) => setEventForm({...eventForm, venueName: e.target.value})}
                          placeholder="e.g., The Grand Ballroom"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Venue Address</Label>
                        <Input 
                          value={eventForm.venueAddress} 
                          onChange={(e) => setEventForm({...eventForm, venueAddress: e.target.value})}
                          placeholder="123 Main St"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>City</Label>
                        <Input 
                          value={eventForm.city} 
                          onChange={(e) => setEventForm({...eventForm, city: e.target.value})}
                          placeholder="Miami"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Country</Label>
                        <Input 
                          value={eventForm.country} 
                          onChange={(e) => setEventForm({...eventForm, country: e.target.value})}
                          placeholder="USA"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Host Name</Label>
                        <Input 
                          value={eventForm.hostName} 
                          onChange={(e) => setEventForm({...eventForm, hostName: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Max Capacity</Label>
                        <Input 
                          type="number"
                          value={eventForm.maxCapacity} 
                          onChange={(e) => setEventForm({...eventForm, maxCapacity: e.target.value})}
                          placeholder="100"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Cover Image URL</Label>
                      <Input 
                        value={eventForm.coverImage} 
                        onChange={(e) => setEventForm({...eventForm, coverImage: e.target.value})}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Ticket Price (leave empty for free)</Label>
                        <Input 
                          value={eventForm.ticketPrice} 
                          onChange={(e) => setEventForm({...eventForm, ticketPrice: e.target.value})}
                          placeholder="0.00"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Dress Code</Label>
                        <Input 
                          value={eventForm.dressCode} 
                          onChange={(e) => setEventForm({...eventForm, dressCode: e.target.value})}
                          placeholder="Smart Casual"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          checked={eventForm.isPrivate}
                          onChange={(e) => setEventForm({...eventForm, isPrivate: e.target.checked})}
                          className="rounded"
                        />
                        <span className="text-sm">Private Event</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          checked={eventForm.requiresApproval}
                          onChange={(e) => setEventForm({...eventForm, requiresApproval: e.target.checked})}
                          className="rounded"
                        />
                        <span className="text-sm">Requires Approval</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          checked={eventForm.isFeatured}
                          onChange={(e) => setEventForm({...eventForm, isFeatured: e.target.checked})}
                          className="rounded"
                        />
                        <span className="text-sm">Featured Event</span>
                      </label>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowAddEventDialog(false)}>Cancel</Button>
                    <Button 
                      onClick={() => createEventMutation.mutate(eventForm)}
                      disabled={!eventForm.title || !eventForm.eventDate || createEventMutation.isPending}
                      className="bg-[#e05841] hover:bg-[#c94a36]"
                    >
                      {createEventMutation.isPending ? "Creating..." : "Create Event"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input 
                      placeholder="Search events..." 
                      value={eventSearch}
                      onChange={(e) => setEventSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="party">Party / Launch</SelectItem>
                      <SelectItem value="masterclass">Masterclass</SelectItem>
                      <SelectItem value="tasting">Tasting</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Guests</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {eventsLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">Loading events...</TableCell>
                      </TableRow>
                    ) : filteredEvents.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">No events found</TableCell>
                      </TableRow>
                    ) : (
                      filteredEvents.map((event) => (
                        <TableRow key={event.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {event.coverImage ? (
                                <img src={event.coverImage} alt="" className="w-12 h-12 rounded-lg object-cover" />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center">
                                  <Calendar className="w-6 h-6 text-gray-400" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{event.title}</p>
                                <p className="text-sm text-gray-500">{event.hostName}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">{event.eventType}</Badge>
                          </TableCell>
                          <TableCell>
                            {event.eventDate ? new Date(event.eventDate).toLocaleDateString() : 'TBD'}
                          </TableCell>
                          <TableCell>{event.city}{event.country ? `, ${event.country}` : ''}</TableCell>
                          <TableCell>
                            {event.currentGuests}{event.maxCapacity ? ` / ${event.maxCapacity}` : ''}
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              event.status === 'active' ? 'bg-green-100 text-green-800' :
                              event.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                              event.status === 'ended' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }>
                              {event.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm" onClick={() => handleEditEvent(event)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => {
                                  if (confirm('Are you sure you want to delete this event?')) {
                                    deleteEventMutation.mutate(event.id);
                                  }
                                }}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Dialog open={showEditEventDialog} onOpenChange={setShowEditEventDialog}>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Edit Event</DialogTitle>
                  <DialogDescription>Update the event details</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Event Title *</Label>
                      <Input 
                        value={eventForm.title} 
                        onChange={(e) => setEventForm({...eventForm, title: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Event Type</Label>
                      <Select value={eventForm.eventType} onValueChange={(v) => setEventForm({...eventForm, eventType: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="party">Party / Launch</SelectItem>
                          <SelectItem value="masterclass">Masterclass</SelectItem>
                          <SelectItem value="tasting">Tasting</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Short Description</Label>
                    <Input 
                      value={eventForm.shortDescription} 
                      onChange={(e) => setEventForm({...eventForm, shortDescription: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Full Description</Label>
                    <Textarea 
                      value={eventForm.description} 
                      onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Event Date & Time *</Label>
                      <Input 
                        type="datetime-local"
                        value={eventForm.eventDate} 
                        onChange={(e) => setEventForm({...eventForm, eventDate: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End Time</Label>
                      <Input 
                        type="datetime-local"
                        value={eventForm.endTime} 
                        onChange={(e) => setEventForm({...eventForm, endTime: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Venue Name</Label>
                      <Input 
                        value={eventForm.venueName} 
                        onChange={(e) => setEventForm({...eventForm, venueName: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>City</Label>
                      <Input 
                        value={eventForm.city} 
                        onChange={(e) => setEventForm({...eventForm, city: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Host Name</Label>
                      <Input 
                        value={eventForm.hostName} 
                        onChange={(e) => setEventForm({...eventForm, hostName: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Capacity</Label>
                      <Input 
                        type="number"
                        value={eventForm.maxCapacity} 
                        onChange={(e) => setEventForm({...eventForm, maxCapacity: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Cover Image URL</Label>
                    <Input 
                      value={eventForm.coverImage} 
                      onChange={(e) => setEventForm({...eventForm, coverImage: e.target.value})}
                    />
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={eventForm.isPrivate}
                        onChange={(e) => setEventForm({...eventForm, isPrivate: e.target.checked})}
                        className="rounded"
                      />
                      <span className="text-sm">Private Event</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={eventForm.requiresApproval}
                        onChange={(e) => setEventForm({...eventForm, requiresApproval: e.target.checked})}
                        className="rounded"
                      />
                      <span className="text-sm">Requires Approval</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={eventForm.isFeatured}
                        onChange={(e) => setEventForm({...eventForm, isFeatured: e.target.checked})}
                        className="rounded"
                      />
                      <span className="text-sm">Featured Event</span>
                    </label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowEditEventDialog(false)}>Cancel</Button>
                  <Button 
                    onClick={() => selectedEvent && updateEventMutation.mutate({ id: selectedEvent.id, data: eventForm })}
                    disabled={!eventForm.title || !eventForm.eventDate || updateEventMutation.isPending}
                    className="bg-[#e05841] hover:bg-[#c94a36]"
                  >
                    {updateEventMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {activeTab === "venues" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Venue Management</h2>
                <p className="text-gray-500">Manage partner venues and payouts</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddVenueDialog(true)}>
                <Plus className="w-4 h-4" /> Add Venue
              </Button>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-4">
                  <Select value={venueStatusFilter} onValueChange={setVenueStatusFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Venue</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Featured</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {venuesLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          Loading venues...
                        </TableCell>
                      </TableRow>
                    ) : venuesData?.venues?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No venues found
                        </TableCell>
                      </TableRow>
                    ) : (
                      venuesData?.venues?.map((venue) => (
                        <TableRow key={venue.id}>
                          <TableCell className="font-medium">{venue.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-gray-500">
                              <MapPin className="w-3 h-3" />
                              {venue.city}, {venue.country}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={venue.isActive ? 'default' : 'secondary'}>
                              {venue.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {venue.isFeatured && <Star className="w-4 h-4 text-yellow-500" />}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button variant="ghost" size="sm">
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="text-red-500">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "distilleries" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Distilleries (NOM Registry)</h2>
                <p className="text-gray-500">View and manage distillery information</p>
              </div>
              <div className="flex gap-2">
                <Badge className="bg-green-100 text-green-800">{distilleriesData?.length || 0} Distilleries</Badge>
                <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddDistilleryDialog(true)}>
                  <Plus className="w-4 h-4" /> Add Distillery
                </Button>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>NOM</TableHead>
                      <TableHead>Distillery Name</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tours</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {distilleriesLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">Loading distilleries...</TableCell>
                      </TableRow>
                    ) : distilleriesData?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">No distilleries found</TableCell>
                      </TableRow>
                    ) : (
                      distilleriesData?.slice(0, 50).map((distillery) => (
                        <TableRow key={distillery.id}>
                          <TableCell className="font-mono font-bold">{distillery.nom}</TableCell>
                          <TableCell>{distillery.name}</TableCell>
                          <TableCell>{distillery.city || distillery.location || '-'}</TableCell>
                          <TableCell>{distillery.state || '-'}</TableCell>
                          <TableCell>
                            <Badge className={distillery.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                              {distillery.status || 'Unknown'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {distillery.toursAvailable ? (
                              <Badge className="bg-blue-100 text-blue-800">Available</Badge>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => handleEditDistillery(distillery)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                {distilleriesData && distilleriesData.length > 50 && (
                  <div className="p-4 text-center text-sm text-gray-500 border-t">
                    Showing 50 of {distilleriesData.length} distilleries
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "payments" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Payment System</h2>
                <p className="text-gray-500">Subscriptions, B2B payments, and venue payouts</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="gap-2" onClick={handleExportPayments}>
                  <Download className="w-4 h-4" /> Export Report
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm">Total Revenue</p>
                      <p className="text-3xl font-bold mt-1">$124,580</p>
                      <p className="text-green-200 text-sm mt-1">+23% this month</p>
                    </div>
                    <DollarSign className="w-12 h-12 text-green-300" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm">Active Subscriptions</p>
                      <p className="text-3xl font-bold mt-1">2,847</p>
                      <p className="text-blue-200 text-sm mt-1">iOS: 1,203 | Android: 986 | Web: 658</p>
                    </div>
                    <Users className="w-12 h-12 text-blue-300" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm">B2B Revenue</p>
                      <p className="text-3xl font-bold mt-1">$45,200</p>
                      <p className="text-purple-200 text-sm mt-1">Brands & Advertising</p>
                    </div>
                    <Building2 className="w-12 h-12 text-purple-300" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-amber-100 text-sm">Venue Payouts</p>
                      <p className="text-3xl font-bold mt-1">$18,340</p>
                      <p className="text-amber-200 text-sm mt-1">This month</p>
                    </div>
                    <CreditCard className="w-12 h-12 text-amber-300" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="subscriptions">
              <TabsList className="mb-4">
                <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
                <TabsTrigger value="b2b">Brand & Venue Payments</TabsTrigger>
                <TabsTrigger value="payouts">Venue Payouts</TabsTrigger>
              </TabsList>

              <TabsContent value="subscriptions">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Subscription Revenue by Platform</CardTitle>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <span className="text-sm text-gray-600">iOS (Apple)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          <span className="text-sm text-gray-600">Android (Google)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                          <span className="text-sm text-gray-600">Web (Stripe)</span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-6 mb-6">
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                            <Smartphone className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold">iOS (Apple IAP)</p>
                            <p className="text-sm text-gray-500">App Store</p>
                          </div>
                        </div>
                        <p className="text-2xl font-bold text-blue-600">$42,340</p>
                        <p className="text-sm text-gray-500 mt-1">1,203 active subscriptions</p>
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-sm"><span>Premium</span><span>847</span></div>
                          <div className="flex justify-between text-sm"><span>Aficionado</span><span>284</span></div>
                          <div className="flex justify-between text-sm"><span>Collector</span><span>72</span></div>
                        </div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                            <Smartphone className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold">Android (Google Play)</p>
                            <p className="text-sm text-gray-500">Play Store</p>
                          </div>
                        </div>
                        <p className="text-2xl font-bold text-green-600">$28,190</p>
                        <p className="text-sm text-gray-500 mt-1">986 active subscriptions</p>
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-sm"><span>Premium</span><span>612</span></div>
                          <div className="flex justify-between text-sm"><span>Aficionado</span><span>298</span></div>
                          <div className="flex justify-between text-sm"><span>Collector</span><span>76</span></div>
                        </div>
                      </div>
                      <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                            <Globe className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold">Web (Stripe)</p>
                            <p className="text-sm text-gray-500">Browser Signups</p>
                          </div>
                        </div>
                        <p className="text-2xl font-bold text-purple-600">$18,850</p>
                        <p className="text-sm text-gray-500 mt-1">658 active subscriptions</p>
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-sm"><span>Premium</span><span>423</span></div>
                          <div className="flex justify-between text-sm"><span>Aficionado</span><span>178</span></div>
                          <div className="flex justify-between text-sm"><span>Collector</span><span>57</span></div>
                        </div>
                      </div>
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Platform</TableHead>
                          <TableHead>Tier</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Started</TableHead>
                          <TableHead>Expires</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">@tequila_lover</TableCell>
                          <TableCell><Badge className="bg-blue-100 text-blue-700">iOS</Badge></TableCell>
                          <TableCell><Badge className="bg-purple-100 text-purple-700">Collector</Badge></TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
                          <TableCell>Jan 15, 2026</TableCell>
                          <TableCell>Jan 15, 2027</TableCell>
                          <TableCell><Button variant="ghost" size="sm" onClick={() => toast({ title: "Subscription Details", description: "@tequila_lover - iOS Collector ($99/mo) via Apple IAP. Transaction ID: 1000000012345678" })}>View</Button></TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">@maria_agave</TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Android</Badge></TableCell>
                          <TableCell><Badge className="bg-amber-100 text-amber-700">Aficionado</Badge></TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
                          <TableCell>Jan 20, 2026</TableCell>
                          <TableCell>Feb 20, 2026</TableCell>
                          <TableCell><Button variant="ghost" size="sm" onClick={() => toast({ title: "Subscription Details", description: "@maria_agave - Android Aficionado ($29/mo) via Google Play. Order ID: GPA.3387-9212-1234" })}>View</Button></TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">@jake_spirits</TableCell>
                          <TableCell><Badge className="bg-purple-100 text-purple-700">Web</Badge></TableCell>
                          <TableCell><Badge className="bg-red-100 text-red-700">Premium</Badge></TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
                          <TableCell>Jan 22, 2026</TableCell>
                          <TableCell>Feb 22, 2026</TableCell>
                          <TableCell><Button variant="ghost" size="sm" onClick={() => toast({ title: "Subscription Details", description: "@jake_spirits - Web Premium ($9.99/mo) via Stripe. Subscription ID: sub_1ABC2DEF3GHI" })}>View</Button></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="b2b">
                <Card>
                  <CardHeader>
                    <CardTitle>Brand & Venue Payments (Stripe)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-6 mb-6">
                      <div className="p-4 bg-gradient-to-r from-[#e05841]/10 to-[#e05841]/5 rounded-lg border border-[#e05841]/20">
                        <h4 className="font-semibold text-gray-900 mb-4">Brand Advertising Revenue</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span>Featured Hero Placements</span>
                            <span className="font-bold">$18,500</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Sponsored Posts</span>
                            <span className="font-bold">$12,300</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Top 10 Features</span>
                            <span className="font-bold">$8,400</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Brand Partnerships</span>
                            <span className="font-bold">$6,000</span>
                          </div>
                          <div className="pt-3 border-t flex justify-between items-center font-bold">
                            <span>Total Brand Revenue</span>
                            <span className="text-[#e05841]">$45,200</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-4 bg-gradient-to-r from-amber-500/10 to-amber-500/5 rounded-lg border border-amber-500/20">
                        <h4 className="font-semibold text-gray-900 mb-4">Venue Onboarding & Fees</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span>Connected Venues</span>
                            <span className="font-bold">47</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Stripe Connect Active</span>
                            <span className="font-bold">42</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Shot Gift Volume (MTD)</span>
                            <span className="font-bold">$61,200</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Platform Commission (30%)</span>
                            <span className="font-bold text-green-600">$18,360</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Entity</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Payment Type</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">Casa Noble</TableCell>
                          <TableCell><Badge>Brand</Badge></TableCell>
                          <TableCell>Featured Hero (Monthly)</TableCell>
                          <TableCell className="font-bold">$500</TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
                          <TableCell>Jan 25, 2026</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Patron</TableCell>
                          <TableCell><Badge>Brand</Badge></TableCell>
                          <TableCell>Sponsored Post</TableCell>
                          <TableCell className="font-bold">$250</TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
                          <TableCell>Jan 24, 2026</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">La Cava Miami</TableCell>
                          <TableCell><Badge variant="outline">Venue</Badge></TableCell>
                          <TableCell>Shot Gift Commission</TableCell>
                          <TableCell className="font-bold">$340</TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
                          <TableCell>Jan 23, 2026</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="payouts">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Venue Payouts</CardTitle>
                      <Button className="bg-[#e05841] hover:bg-[#c94a36]">Process Pending Payouts</Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Venue</TableHead>
                          <TableHead>Period</TableHead>
                          <TableHead>Shots</TableHead>
                          <TableHead>Gross</TableHead>
                          <TableHead>Platform Fee</TableHead>
                          <TableHead>Net Payout</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">La Cava Miami</TableCell>
                          <TableCell>Jan 1-15, 2026</TableCell>
                          <TableCell>87</TableCell>
                          <TableCell>$1,340</TableCell>
                          <TableCell className="text-gray-500">$402</TableCell>
                          <TableCell className="font-bold text-green-600">$938</TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
                          <TableCell><Button variant="ghost" size="sm" onClick={() => toast({ title: "Payout Details", description: "La Cava Miami - 87 shots redeemed ($1,340 total). Platform fee: $402 (30%). Venue payout: $938 via Stripe Connect. Paid Jan 16, 2026." })}>View</Button></TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Tequila House NYC</TableCell>
                          <TableCell>Jan 1-15, 2026</TableCell>
                          <TableCell>124</TableCell>
                          <TableCell>$2,100</TableCell>
                          <TableCell className="text-gray-500">$630</TableCell>
                          <TableCell className="font-bold text-green-600">$1,470</TableCell>
                          <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
                          <TableCell><Button variant="ghost" size="sm" onClick={() => toast({ title: "Payout Details", description: "Tequila House NYC - 124 shots redeemed ($2,100 total). Platform fee: $630 (30%). Venue payout: $1,470 via Stripe Connect. Paid Jan 16, 2026." })}>View</Button></TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Agave Lounge LA</TableCell>
                          <TableCell>Jan 16-26, 2026</TableCell>
                          <TableCell>56</TableCell>
                          <TableCell>$890</TableCell>
                          <TableCell className="text-gray-500">$267</TableCell>
                          <TableCell className="font-bold text-amber-600">$623</TableCell>
                          <TableCell><Badge className="bg-amber-100 text-amber-700">Pending</Badge></TableCell>
                          <TableCell><Button variant="outline" size="sm" onClick={() => toast({ title: "Processing Payout", description: "Initiating Stripe Connect transfer for Agave Lounge LA ($623). Weekly payouts are processed every Monday." })}>Process</Button></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {activeTab === "transactions" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Transactions</h2>
                <p className="text-gray-500">All shot purchases and redemptions</p>
              </div>
              <Button variant="outline" className="gap-2" onClick={handleExportTransactions}>
                <Download className="w-4 h-4" /> Export
              </Button>
            </div>

            {shotAnalytics && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-500">Total Revenue</p>
                    <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatCurrency(shotAnalytics.totalRevenue)}</p>
                    <p className="text-xs text-gray-400 mt-1">{shotAnalytics.totalOrders} orders</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-500">Platform Fees (30%)</p>
                    <p className="text-2xl font-bold text-[#e05841]">{formatCurrency(shotAnalytics.totalPlatformFees)}</p>
                    <p className="text-xs text-gray-400 mt-1">Avg {formatCurrency(shotAnalytics.avgOrderValue)}/order</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-500">Venue Payouts (70%)</p>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(shotAnalytics.totalVenuePayouts)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-500">Status Breakdown</p>
                    <div className="space-y-1 mt-1">
                      <div className="flex justify-between text-xs"><span className="text-blue-600">Pending</span><span className="font-medium">{shotAnalytics.pendingOrders}</span></div>
                      <div className="flex justify-between text-xs"><span className="text-green-600">Redeemed</span><span className="font-medium">{shotAnalytics.redeemedOrders}</span></div>
                      <div className="flex justify-between text-xs"><span className="text-gray-500">Expired</span><span className="font-medium">{shotAnalytics.expiredOrders}</span></div>
                      <div className="flex justify-between text-xs"><span className="text-red-500">Refunded</span><span className="font-medium">{shotAnalytics.refundedOrders}</span></div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {shotAnalytics && (
              <Card className="mb-6">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-gray-700">Revenue Trend (7 Days)</p>
                    <Badge variant="outline" className="text-[10px]">Weekly</Badge>
                  </div>
                  <div className="flex items-end justify-between gap-1 h-20">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                      const heights = [30, 45, 35, 60, 50, 85, 100];
                      return (
                        <div key={day} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full bg-gray-100 rounded-t-sm relative" style={{ height: '64px' }}>
                            <div
                              className="absolute bottom-0 left-0 right-0 bg-[#e05841] rounded-t-sm transition-all"
                              style={{ height: `${heights[i]}%` }}
                            />
                          </div>
                          <span className="text-[9px] text-gray-400">{day}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {shotAnalytics?.topVenues && shotAnalytics.topVenues.length > 0 && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">Top Venues by Orders</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {shotAnalytics.topVenues.slice(0, 5).map((v, i) => (
                      <div key={v.venueId} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-gray-400 w-6">#{i + 1}</span>
                          <span className="text-sm font-medium text-gray-900">{v.venueName}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold text-gray-900">{formatCurrency(v.revenue)}</span>
                          <span className="text-xs text-gray-500 ml-2">({v.orderCount} orders)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex items-center gap-4">
                  <Select value={transactionStatusFilter} onValueChange={setTransactionStatusFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="redeemed">Redeemed</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactionsLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          Loading transactions...
                        </TableCell>
                      </TableRow>
                    ) : transactionsData?.transactions?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No transactions found
                        </TableCell>
                      </TableRow>
                    ) : (
                      transactionsData?.transactions?.map((tx) => (
                        <TableRow key={tx.id}>
                          <TableCell className="font-mono text-sm">#{tx.id}</TableCell>
                          <TableCell className="font-medium">{formatCurrency(parseFloat(tx.amount))}</TableCell>
                          <TableCell>
                            <Badge variant={
                              tx.status === 'redeemed' ? 'default' : 
                              tx.status === 'paid' ? 'secondary' : 
                              tx.status === 'expired' ? 'destructive' : 'outline'
                            }>
                              {tx.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-gray-500">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                              {(tx.status === 'paid' || tx.status === 'pending') && (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to refund this shot gift?')) {
                                      refundMutation.mutate(tx.id);
                                    }
                                  }}
                                  disabled={refundMutation.isPending}
                                >
                                  Refund
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "live-shopping" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Live Shopping</h2>
                <p className={darkMode ? 'text-gray-400' : 'text-gray-500'}>Manage sellers, streams, and orders</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => {
                queryClient.invalidateQueries({ queryKey: ["/api/admin/sellers"] });
                queryClient.invalidateQueries({ queryKey: ["/api/admin/live-streams"] });
              }}>
                <RefreshCw className="w-4 h-4" /> Refresh
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard title="Total Sellers" value={stats?.totalSellers || 0} icon={Store} color="bg-emerald-500" />
              <StatCard title="Active Sellers" value={stats?.activeSellers || 0} icon={Check} color="bg-green-500" />
              <StatCard title="Pending Approval" value={stats?.pendingSellerApprovals || 0} icon={Clock} color={`${(stats?.pendingSellerApprovals || 0) > 0 ? 'bg-orange-500' : 'bg-gray-400'}`} />
              <StatCard title="Shopping Revenue" value={formatCurrency(stats?.liveShoppingRevenue || 0)} icon={DollarSign} color="bg-emerald-600" />
            </div>

            <Tabs defaultValue="sellers" className="w-full">
              <TabsList>
                <TabsTrigger value="sellers">Sellers</TabsTrigger>
                <TabsTrigger value="streams">Live Streams</TabsTrigger>
              </TabsList>

              <TabsContent value="sellers" className="mt-4">
                <Card className={darkMode ? 'bg-gray-800 border-gray-700' : ''}>
                  <CardHeader>
                    <CardTitle className={darkMode ? 'text-white' : ''}>Seller Management</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>User</TableHead>
                          <TableHead>Business Name</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Products</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {!sellersData?.sellers?.length ? (
                          <TableRow>
                            <TableCell colSpan={6} className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                              No sellers registered
                            </TableCell>
                          </TableRow>
                        ) : (
                          sellersData.sellers.map((seller: any) => (
                            <TableRow key={seller.id}>
                              <TableCell className="font-mono text-sm">{seller.id}</TableCell>
                              <TableCell className="font-medium">@{seller.username || `User ${seller.userId}`}</TableCell>
                              <TableCell>{seller.businessName || '-'}</TableCell>
                              <TableCell>
                                <Badge className={seller.status === 'approved' ? 'bg-green-100 text-green-800' : seller.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}>
                                  {seller.status}
                                </Badge>
                              </TableCell>
                              <TableCell>{seller.productCount || 0}</TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {seller.status === 'pending' && (
                                    <>
                                      <Button variant="ghost" size="sm" className="text-green-600" onClick={() => updateSellerStatusMutation.mutate({ id: seller.id, status: 'approved' })}>
                                        <Check className="w-4 h-4" />
                                      </Button>
                                      <Button variant="ghost" size="sm" className="text-red-600" onClick={() => updateSellerStatusMutation.mutate({ id: seller.id, status: 'rejected' })}>
                                        <X className="w-4 h-4" />
                                      </Button>
                                    </>
                                  )}
                                  {seller.status === 'approved' && (
                                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => updateSellerStatusMutation.mutate({ id: seller.id, status: 'suspended' })}>
                                      <Shield className="w-4 h-4" />
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="streams" className="mt-4">
                <Card className={darkMode ? 'bg-gray-800 border-gray-700' : ''}>
                  <CardHeader>
                    <CardTitle className={darkMode ? 'text-white' : ''}>Live Streams</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Seller</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Viewers</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {!liveStreamsData?.streams?.length ? (
                          <TableRow>
                            <TableCell colSpan={7} className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                              No live streams found
                            </TableCell>
                          </TableRow>
                        ) : (
                          liveStreamsData.streams.map((stream: any) => (
                            <TableRow key={stream.id}>
                              <TableCell className="font-mono text-sm">{stream.id}</TableCell>
                              <TableCell className="font-medium">{stream.title || 'Untitled'}</TableCell>
                              <TableCell>@{stream.username || `User ${stream.sellerId}`}</TableCell>
                              <TableCell>
                                <Badge className={stream.status === 'live' ? 'bg-red-100 text-red-800' : stream.status === 'scheduled' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}>
                                  {stream.status}
                                </Badge>
                              </TableCell>
                              <TableCell>{stream.viewerCount || 0}</TableCell>
                              <TableCell className="text-sm">{new Date(stream.createdAt).toLocaleDateString()}</TableCell>
                              <TableCell>
                                {stream.status === 'live' && (
                                  <Button variant="ghost" size="sm" className="text-red-600" onClick={() => endStreamMutation.mutate(stream.id)}>
                                    <X className="w-4 h-4 mr-1" /> End
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {activeTab === "advertising" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Advertising Management</h2>
                <p className="text-gray-500">Manage ad placements and campaigns</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddPlacementDialog(true)}>
                <Plus className="w-4 h-4" /> New Placement
              </Button>
            </div>

            <Tabs defaultValue="placements">
              <TabsList>
                <TabsTrigger value="placements">Ad Placements</TabsTrigger>
                <TabsTrigger value="bookings">Active Bookings</TabsTrigger>
              </TabsList>

              <TabsContent value="placements" className="mt-4">
                <Card>
                  <CardContent className="pt-6">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Placement Name</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Position</TableHead>
                          <TableHead>Price/Day</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {placementsLoading ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                              Loading placements...
                            </TableCell>
                          </TableRow>
                        ) : placements?.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                              No ad placements yet. Create your first placement!
                            </TableCell>
                          </TableRow>
                        ) : (
                          placements?.map((placement) => (
                            <TableRow key={placement.id}>
                              <TableCell className="font-medium">{placement.name}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{placement.slotType}</Badge>
                              </TableCell>
                              <TableCell>{placement.pageLocation}</TableCell>
                              <TableCell>#{placement.position}</TableCell>
                              <TableCell>{placement.pricePerDay ? formatCurrency(parseFloat(placement.pricePerDay)) : '-'}</TableCell>
                              <TableCell>
                                <Badge variant={placement.isActive ? 'default' : 'secondary'}>
                                  {placement.isActive ? 'Active' : 'Inactive'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Button variant="ghost" size="sm">
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bookings" className="mt-4">
                <Card>
                  <CardContent className="pt-6">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Booking</TableHead>
                          <TableHead>Dates</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Impressions</TableHead>
                          <TableHead>Clicks</TableHead>
                          <TableHead>CTR</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {bookingsLoading ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                              Loading bookings...
                            </TableCell>
                          </TableRow>
                        ) : bookings?.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                              No active bookings
                            </TableCell>
                          </TableRow>
                        ) : (
                          bookings?.map((booking) => (
                            <TableRow key={booking.id}>
                              <TableCell className="font-medium">{booking.customTitle || `Booking #${booking.id}`}</TableCell>
                              <TableCell className="text-sm text-gray-500">
                                {new Date(booking.startDate).toLocaleDateString()} - {new Date(booking.endDate).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <Badge variant={booking.status === 'active' ? 'default' : 'outline'}>
                                  {booking.status}
                                </Badge>
                              </TableCell>
                              <TableCell>{formatNumber(booking.impressions)}</TableCell>
                              <TableCell>{formatNumber(booking.clicks)}</TableCell>
                              <TableCell>
                                {booking.impressions > 0 ? ((booking.clicks / booking.impressions) * 100).toFixed(2) : 0}%
                              </TableCell>
                              <TableCell>
                                <Button variant="ghost" size="sm">
                                  <Eye className="w-4 h-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {activeTab === "brands" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Brand Management</h2>
                <p className="text-gray-500">Manage tequilas and brands</p>
              </div>
            </div>

            <Tabs defaultValue="tequilas">
              <TabsList>
                <TabsTrigger value="tequilas">Tequilas ({tequilasData?.length || 0})</TabsTrigger>
                <TabsTrigger value="brands">Brands ({brandsData?.length || 0})</TabsTrigger>
              </TabsList>

              <TabsContent value="tequilas" className="mt-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Tequila Catalog</CardTitle>
                      <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddTequilaDialog(true)}>
                        <Plus className="w-4 h-4" /> Add Tequila
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Brand</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Rating</TableHead>
                          <TableHead>Featured</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tequilasData?.slice(0, 10).map((tequila: any) => (
                          <TableRow key={tequila.id}>
                            <TableCell className="font-medium">{tequila.name}</TableCell>
                            <TableCell>{tequila.brand}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{tequila.type}</Badge>
                            </TableCell>
                            <TableCell>{tequila.rating?.toFixed(1) || '-'}</TableCell>
                            <TableCell>
                              {tequila.isFeatured && <Star className="w-4 h-4 text-yellow-500" />}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" onClick={() => handleEditTequila(tequila)}>
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="sm" className="text-red-500" onClick={() => deleteTequilaMutation.mutate(tequila.id)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {tequilasData && tequilasData.length > 10 && (
                      <div className="text-center mt-4 text-sm text-gray-500">
                        Showing 10 of {tequilasData.length} tequilas
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="brands" className="mt-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Brand Catalog</CardTitle>
                      <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddBrandDialog(true)}>
                        <Plus className="w-4 h-4" /> Add Brand
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Region</TableHead>
                          <TableHead>NOM</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {brandsData?.slice(0, 10).map((brand: any) => (
                          <TableRow key={brand.id}>
                            <TableCell className="font-medium">{brand.name}</TableCell>
                            <TableCell>{brand.region}</TableCell>
                            <TableCell className="font-mono text-sm">{brand.nom}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{brand.status}</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" onClick={() => handleEditBrand(brand)}>
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="sm" className="text-red-500" onClick={() => deleteBrandMutation.mutate(brand.id)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {brandsData && brandsData.length > 10 && (
                      <div className="text-center mt-4 text-sm text-gray-500">
                        Showing 10 of {brandsData.length} brands
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {activeTab === "profiles" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>User Profiles Analytics</h2>
                <p className="text-gray-500">Profile engagement, customization, and feature usage</p>
              </div>
              <Select defaultValue="30">
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Time Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {profileStatsLoading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">Profile Views</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-bold">{profileStats?.totalViews?.toLocaleString() || 0}</p>
                        <div className="flex items-center text-green-500 text-sm">
                          <ArrowUp className="w-4 h-4" />
                          <span>23%</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Last 30 days</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">Avg Completion Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-bold">{Math.round(profileStats?.avgCompletionRate || 0)}%</p>
                        <div className="flex items-center text-green-500 text-sm">
                          <ArrowUp className="w-4 h-4" />
                          <span>5%</span>
                        </div>
                      </div>
                      <Progress value={profileStats?.avgCompletionRate || 0} className="mt-2" />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">Profile Shares</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-bold">{profileStats?.totalShares?.toLocaleString() || 0}</p>
                        <div className="flex items-center text-green-500 text-sm">
                          <ArrowUp className="w-4 h-4" />
                          <span>18%</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">QR scans + link shares</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">Verified Profiles</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-bold">{profileStats?.verifiedProfiles?.toLocaleString() || 0}</p>
                        <Badge className="bg-blue-100 text-blue-700">{profileStats?.completedProfiles || 0} complete</Badge>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Total verified users</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Profile Feature Usage</CardTitle>
                      <CardDescription>Share types breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {(profileStats?.featureUsage?.length ? profileStats.featureUsage : [
                          { feature: 'link_copy', count: 1456 },
                          { feature: 'whatsapp', count: 892 },
                          { feature: 'twitter', count: 456 },
                          { feature: 'email', count: 234 },
                        ]).map((item, index) => {
                          const icons: Record<string, { bg: string; icon: React.ReactNode }> = {
                            link_copy: { bg: 'bg-blue-100', icon: <Share2 className="w-5 h-5 text-blue-600" /> },
                            whatsapp: { bg: 'bg-green-100', icon: <MessageCircle className="w-5 h-5 text-green-600" /> },
                            twitter: { bg: 'bg-sky-100', icon: <Zap className="w-5 h-5 text-sky-600" /> },
                            sms: { bg: 'bg-gray-100', icon: <MessageCircle className="w-5 h-5 text-gray-600" /> },
                            email: { bg: 'bg-purple-100', icon: <Target className="w-5 h-5 text-purple-600" /> },
                            qr_scan: { bg: 'bg-amber-100', icon: <Eye className="w-5 h-5 text-amber-600" /> },
                          };
                          const style = icons[item.feature] || { bg: 'bg-gray-100', icon: <Star className="w-5 h-5 text-gray-600" /> };
                          return (
                            <div key={index} className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg ${style.bg} flex items-center justify-center`}>
                                  {style.icon}
                                </div>
                                <div>
                                  <p className="font-medium capitalize">{item.feature.replace('_', ' ')}</p>
                                  <p className="text-sm text-gray-500">Share type</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-bold">{item.count.toLocaleString()}</p>
                                <p className="text-xs text-green-500">+12%</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Profile Subscription Distribution</CardTitle>
                      <CardDescription>Breakdown by subscription tier</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {(() => {
                          const tiers = profileStats?.subscriptionDistribution || [
                            { tier: 'free', count: 12456 },
                            { tier: 'premium', count: 4892 },
                            { tier: 'pro', count: 1892 },
                          ];
                          const total = tiers.reduce((sum, t) => sum + t.count, 0) || 1;
                          const tierStyles: Record<string, { icon: string; iconColor: string; bgColor: string; barColor: string }> = {
                            free: { icon: '', iconColor: '', bgColor: '', barColor: '' },
                            premium: { icon: '★', iconColor: 'text-amber-500', bgColor: 'bg-amber-100', barColor: '[&>div]:bg-amber-500' },
                            pro: { icon: '♛', iconColor: 'text-purple-500', bgColor: 'bg-purple-100', barColor: '[&>div]:bg-purple-500' },
                            aficionado: { icon: '◆', iconColor: 'text-blue-500', bgColor: 'bg-blue-100', barColor: '[&>div]:bg-blue-500' },
                            collector: { icon: '★★', iconColor: 'text-red-500', bgColor: 'bg-red-100', barColor: '[&>div]:bg-red-500' },
                          };
                          return tiers.map((tier, idx) => {
                            const pct = Math.round((tier.count / total) * 100);
                            const style = tierStyles[tier.tier] || tierStyles.free;
                            return (
                              <div key={idx}>
                                <div className="flex justify-between text-sm mb-1">
                                  <span className="flex items-center gap-1 capitalize">
                                    {style.icon && <span className={style.iconColor}>{style.icon}</span>}
                                    {tier.tier}
                                  </span>
                                  <span className="font-medium">{tier.count.toLocaleString()} ({pct}%)</span>
                                </div>
                                <Progress value={pct} className={`h-2 ${style.bgColor} ${style.barColor}`} />
                              </div>
                            );
                          });
                        })()}
                      </div>

                      <div className="mt-6 pt-4 border-t">
                        <h4 className="font-medium mb-3">Conversion Rates</h4>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <p className="text-3xl font-bold text-purple-600">4.2%</p>
                            <p className="text-sm text-gray-500">Free → Premium</p>
                          </div>
                          <div className="flex-1">
                            <p className="text-3xl font-bold text-amber-600">28%</p>
                            <p className="text-sm text-gray-500">Premium → Pro</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Profiles This Week</CardTitle>
                    <CardDescription>Most viewed and engaged profiles</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Profile Views</TableHead>
                          <TableHead>Profile Shares</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(profileStats?.topProfiles?.length ? profileStats.topProfiles : [
                          { userId: 1, username: 'tequila_master', views: 2847, shares: 234 },
                          { userId: 2, username: 'agave_queen', views: 1923, shares: 187 },
                          { userId: 3, username: 'mezcal_mike', views: 1456, shares: 156 },
                        ]).map((profile, idx) => {
                          const gradients = [
                            'from-red-500 to-amber-500',
                            'from-blue-500 to-purple-500',
                            'from-green-500 to-teal-500',
                            'from-pink-500 to-rose-500',
                            'from-indigo-500 to-blue-500',
                          ];
                          return (
                            <TableRow key={profile.userId}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${gradients[idx % gradients.length]}`} />
                                  <div>
                                    <p className="font-medium">@{profile.username}</p>
                                    <p className="text-xs text-gray-500">User #{profile.userId}</p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="font-medium">{profile.views.toLocaleString()}</TableCell>
                              <TableCell className="text-green-600">+{profile.shares}</TableCell>
                              <TableCell><Badge className="bg-purple-100 text-purple-700">Active</Badge></TableCell>
                            </TableRow>
                          );
                        })}
                        {(!profileStats?.topProfiles?.length) && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-gray-500 py-8">
                              No profile data yet. Views and shares will appear here.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Analytics</h2>
                <p className="text-gray-500">App performance and user insights</p>
              </div>
              <Select defaultValue="30">
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Time Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-[#e05841]" />
                    User Growth
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <UserGrowthChart />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-[#e05841]" />
                    Subscription Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <SubscriptionBreakdownChart />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#e05841]" />
                    Revenue Trend
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RevenueTrendChart />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-[#e05841]" />
                    Top Venues by Redemptions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center text-gray-400">
                    No data yet - venues will appear here once shots are redeemed
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === "moderation" && (
          <div className="space-y-6">
            <div>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Content Moderation</h2>
              <p className={darkMode ? 'text-gray-400' : 'text-gray-500'}>Review reports, manage violations, and maintain community safety</p>
            </div>
            <ModerationPanel darkMode={darkMode} />
          </div>
        )}

        {activeTab === "affiliates" && (
          <div className="space-y-6">
            <div>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Affiliate Program</h2>
              <p className="text-gray-500">Manage affiliate accounts, payouts, and performance</p>
            </div>
            <AffiliateManagement />
          </div>
        )}

        {/* Algorithm Management Section */}
        {activeTab === "algorithm" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Algorithm Settings</h2>
                <p className="text-gray-500">Configure personalization and recommendation weights</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]">
                <RefreshCw className="w-4 h-4" /> Recalculate Scores
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-80">Interest Scores</p>
                      <p className="text-3xl font-bold">Active</p>
                    </div>
                    <Sparkles className="w-8 h-8 opacity-80" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-80">Time Decay</p>
                      <p className="text-3xl font-bold">24h</p>
                    </div>
                    <Timer className="w-8 h-8 opacity-80" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-80">Following Boost</p>
                      <p className="text-3xl font-bold">20%</p>
                    </div>
                    <Zap className="w-8 h-8 opacity-80" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Personalization Weights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Engagement Score Weight</p>
                    <p className="text-sm text-gray-500">How much likes/comments affect ranking</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20 text-center" defaultValue="40" min="0" max="100" />
                    <span className="text-gray-500">%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Interest Match Weight</p>
                    <p className="text-sm text-gray-500">Weight for user interest category matching</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20 text-center" defaultValue="30" min="0" max="100" />
                    <span className="text-gray-500">%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Recency Weight</p>
                    <p className="text-sm text-gray-500">How much post age affects ranking</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20 text-center" defaultValue="20" min="0" max="100" />
                    <span className="text-gray-500">%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Diversity Injection</p>
                    <p className="text-sm text-gray-500">Insert random content every N posts</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20 text-center" defaultValue="5" min="1" max="20" />
                    <span className="text-gray-500">posts</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Following Boost Multiplier</p>
                    <p className="text-sm text-gray-500">Score boost for followed accounts</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20 text-center" defaultValue="1.2" min="1" max="3" step="0.1" />
                    <span className="text-gray-500">x</span>
                  </div>
                </div>
                <div className="pt-4 border-t">
                  <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => toast({ title: "Algorithm settings saved!" })}>
                    Save Algorithm Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Feed Analytics Section */}
        {activeTab === "feed-analytics" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Feed Analytics</h2>
                <p className="text-gray-500">Engagement metrics, watch time, and content performance</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="gap-2">
                  <Download className="w-4 h-4" /> Export Report
                </Button>
                <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]">
                  <RefreshCw className="w-4 h-4" /> Refresh
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Watch Time</p>
                      <p className="text-2xl font-bold">1,234h</p>
                      <p className="text-xs text-green-600">+12% vs last week</p>
                    </div>
                    <Play className="w-8 h-8 text-gray-300" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Avg Session Duration</p>
                      <p className="text-2xl font-bold">8.5 min</p>
                      <p className="text-xs text-green-600">+5% vs last week</p>
                    </div>
                    <Timer className="w-8 h-8 text-gray-300" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Engagement Rate</p>
                      <p className="text-2xl font-bold">4.8%</p>
                      <p className="text-xs text-red-600">-2% vs last week</p>
                    </div>
                    <ThumbsUp className="w-8 h-8 text-gray-300" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Share Rate</p>
                      <p className="text-2xl font-bold">1.2%</p>
                      <p className="text-xs text-green-600">+8% vs last week</p>
                    </div>
                    <Share2 className="w-8 h-8 text-gray-300" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Watch Time by Content Type</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Video Posts</span>
                      <div className="flex items-center gap-2">
                        <div className="w-48 bg-gray-200 rounded-full h-2">
                          <div className="bg-[#e05841] h-2 rounded-full" style={{width: '65%'}}></div>
                        </div>
                        <span className="text-sm font-medium">65%</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Image Posts</span>
                      <div className="flex items-center gap-2">
                        <div className="w-48 bg-gray-200 rounded-full h-2">
                          <div className="bg-blue-500 h-2 rounded-full" style={{width: '25%'}}></div>
                        </div>
                        <span className="text-sm font-medium">25%</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Text Posts</span>
                      <div className="flex items-center gap-2">
                        <div className="w-48 bg-gray-200 rounded-full h-2">
                          <div className="bg-green-500 h-2 rounded-full" style={{width: '10%'}}></div>
                        </div>
                        <span className="text-sm font-medium">10%</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Engagement Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2"><ThumbsUp className="w-4 h-4" /> Likes</span>
                      <span className="font-medium">12,456</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Comments</span>
                      <span className="font-medium">3,891</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2"><Share2 className="w-4 h-4" /> Shares</span>
                      <span className="font-medium">1,234</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2"><Star className="w-4 h-4" /> Saves</span>
                      <span className="font-medium">2,567</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Top Interest Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead>Users Interested</TableHead>
                      <TableHead>Avg Score</TableHead>
                      <TableHead>Posts Tagged</TableHead>
                      <TableHead>Trend</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">Añejo Tequila</TableCell>
                      <TableCell>2,456</TableCell>
                      <TableCell>8.5</TableCell>
                      <TableCell>1,234</TableCell>
                      <TableCell><span className="text-green-600 flex items-center gap-1"><ArrowUp className="w-3 h-3" /> 15%</span></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Cocktail Recipes</TableCell>
                      <TableCell>1,892</TableCell>
                      <TableCell>7.8</TableCell>
                      <TableCell>856</TableCell>
                      <TableCell><span className="text-green-600 flex items-center gap-1"><ArrowUp className="w-3 h-3" /> 8%</span></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Distillery Tours</TableCell>
                      <TableCell>1,234</TableCell>
                      <TableCell>9.2</TableCell>
                      <TableCell>423</TableCell>
                      <TableCell><span className="text-red-600 flex items-center gap-1"><ArrowDown className="w-3 h-3" /> 3%</span></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "stories" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Stories Management</h2>
                <p className={darkMode ? 'text-gray-400' : 'text-gray-500'}>View and moderate user stories</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]" onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/stories"] })}>
                <RefreshCw className="w-4 h-4" /> Refresh
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <StatCard title="Total Stories" value={adminStories?.total || 0} icon={Film} color="bg-fuchsia-500" />
              <StatCard title="Total Views" value={formatNumber(adminStories?.stories?.reduce((sum: number, s: any) => sum + (s.viewCount || 0), 0) || 0)} icon={Eye} color="bg-blue-500" />
              <StatCard title="Active Now" value={adminStories?.stories?.filter((s: any) => new Date(s.expiresAt) > new Date()).length || 0} icon={Sparkles} color="bg-green-500" />
            </div>

            <Card className={darkMode ? 'bg-gray-800 border-gray-700' : ''}>
              <CardHeader>
                <CardTitle className={darkMode ? 'text-white' : ''}>All Stories</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Caption</TableHead>
                      <TableHead>Views</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!adminStories?.stories?.length ? (
                      <TableRow>
                        <TableCell colSpan={8} className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          No stories found
                        </TableCell>
                      </TableRow>
                    ) : (
                      adminStories.stories.map((story: any) => {
                        const isExpired = new Date(story.expiresAt) < new Date();
                        return (
                          <TableRow key={story.id}>
                            <TableCell className="font-mono text-sm">{story.id}</TableCell>
                            <TableCell className="font-medium">@{story.username || 'unknown'}</TableCell>
                            <TableCell><Badge variant="outline">{story.mediaType}</Badge></TableCell>
                            <TableCell className="max-w-[200px] truncate">{story.caption || '-'}</TableCell>
                            <TableCell>{formatNumber(story.viewCount || 0)}</TableCell>
                            <TableCell className="text-sm">{new Date(story.expiresAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <Badge className={isExpired ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-800'}>
                                {isExpired ? 'Expired' : 'Active'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteStoryMutation.mutate(story.id)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-6">
            <div>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Settings</h2>
              <p className="text-gray-500">Configure platform settings</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Platform Commission Rate</p>
                    <p className="text-sm text-gray-500">Percentage taken from each shot sale</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input 
                      type="number" 
                      className="w-20 text-center" 
                      value={platformCommission} 
                      onChange={(e) => setPlatformCommission(e.target.value)}
                      min="0"
                      max="100"
                    />
                    <span className="text-gray-500">%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Shot Expiry Period</p>
                    <p className="text-sm text-gray-500">Days until unredeemed shots expire</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input 
                      type="number" 
                      className="w-20 text-center" 
                      value={shotExpiry} 
                      onChange={(e) => setShotExpiry(e.target.value)}
                      min="1"
                    />
                    <span className="text-gray-500">days</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Payout Schedule</p>
                    <p className="text-sm text-gray-500">Frequency of venue payouts</p>
                  </div>
                  <Select value={payoutSchedule} onValueChange={setPayoutSchedule}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="pt-4 border-t">
                  <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => toast({ title: "Settings saved successfully!" })}>
                    Save Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Team & Roles Section */}
        {activeTab === "behavioral-data" && (
          <div className="p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Behavioral Data Analytics</h2>
                <p className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>User engagement data for B2B monetization</p>
              </div>
              <Button className="bg-[#e05841] hover:bg-[#c04a35]">
                <Download className="w-4 h-4 mr-2" />
                Export Data Package
              </Button>
            </div>
            
            {/* Data Categories Overview */}
            <div className="grid grid-cols-4 gap-4">
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-blue-500" />
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>148.2K</p>
                      <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Likes</p>
                    </div>
                  </div>
                  <div className="text-xs text-green-500">+23% this month</div>
                </CardContent>
              </Card>
              
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                      <Bookmark className="w-5 h-5 text-purple-500" />
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>42.8K</p>
                      <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Saved Posts</p>
                    </div>
                  </div>
                  <div className="text-xs text-green-500">+18% this month</div>
                </CardContent>
              </Card>
              
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                      <Eye className="w-5 h-5 text-orange-500" />
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>2.4M</p>
                      <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Post Impressions</p>
                    </div>
                  </div>
                  <div className="text-xs text-green-500">+34% this month</div>
                </CardContent>
              </Card>
              
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                      <Flag className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>847</p>
                      <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Reports Filed</p>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400">Content quality signal</div>
                </CardContent>
              </Card>
            </div>

            {/* Data Package Cards */}
            <div className="grid grid-cols-3 gap-6">
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Wine className="w-5 h-5 text-[#e05841]" />
                    <CardTitle className={darkMode ? 'text-white' : ''}>Tequila Preferences</CardTitle>
                  </div>
                  <CardDescription>User taste profiles & brand affinities</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Users with taste profiles</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>12,847</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Tequila reviews</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>8,234</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Collection items</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>34,521</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Wishlist items</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>21,893</span>
                  </div>
                  <Button variant="outline" className="w-full mt-4">
                    <Download className="w-4 h-4 mr-2" />
                    Export Dataset
                  </Button>
                </CardContent>
              </Card>
              
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-blue-500" />
                    <CardTitle className={darkMode ? 'text-white' : ''}>Engagement Metrics</CardTitle>
                  </div>
                  <CardDescription>User interaction patterns & behavior</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Avg. session time</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>12m 34s</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Daily active users</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>4,821</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Watch time (videos)</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>1,234hrs</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Scan events</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>15,892</span>
                  </div>
                  <Button variant="outline" className="w-full mt-4">
                    <Download className="w-4 h-4 mr-2" />
                    Export Dataset
                  </Button>
                </CardContent>
              </Card>
              
              <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-500" />
                    <CardTitle className={darkMode ? 'text-white' : ''}>Interest Signals</CardTitle>
                  </div>
                  <CardDescription>Negative feedback & dislikes data</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Not interested signals</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>3,421</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Hidden content</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>1,892</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Content reports</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>847</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Unfollows</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : ''}`}>2,156</span>
                  </div>
                  <Button variant="outline" className="w-full mt-4">
                    <Download className="w-4 h-4 mr-2" />
                    Export Dataset
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Brand Affinity Table */}
            <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className={darkMode ? 'text-white' : ''}>Brand Affinity Rankings</CardTitle>
                    <CardDescription>Most engaged tequila brands by user behavior</CardDescription>
                  </div>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Brand</TableHead>
                      <TableHead className="text-right">Likes</TableHead>
                      <TableHead className="text-right">Saves</TableHead>
                      <TableHead className="text-right">Collections</TableHead>
                      <TableHead className="text-right">Reviews</TableHead>
                      <TableHead className="text-right">Scans</TableHead>
                      <TableHead className="text-right">Affinity Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { brand: 'Clase Azul', likes: 4821, saves: 1234, collections: 892, reviews: 234, scans: 1567, score: 98 },
                      { brand: 'Don Julio', likes: 4234, saves: 1102, collections: 823, reviews: 312, scans: 2134, score: 95 },
                      { brand: 'Patrón', likes: 3892, saves: 987, collections: 756, reviews: 287, scans: 1823, score: 92 },
                      { brand: 'Casamigos', likes: 3567, saves: 876, collections: 654, reviews: 198, scans: 1456, score: 88 },
                      { brand: 'Casa Noble', likes: 2987, saves: 743, collections: 543, reviews: 156, scans: 1234, score: 84 },
                    ].map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className={`font-medium ${darkMode ? 'text-white' : ''}`}>{item.brand}</TableCell>
                        <TableCell className="text-right">{item.likes.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{item.saves.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{item.collections.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{item.reviews.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{item.scans.toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Badge className="bg-green-500/20 text-green-500">{item.score}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* User Segments */}
            <Card className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
              <CardHeader>
                <CardTitle className={darkMode ? 'text-white' : ''}>User Segments for B2B Sales</CardTitle>
                <CardDescription>Pre-built audience segments for tequila brand partnerships</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  {[
                    { name: 'Premium Collectors', count: 2847, description: 'Users with 10+ bottles in collection, prefer Extra Añejo', value: '$15K/mo' },
                    { name: 'Social Influencers', count: 892, description: 'High engagement, 500+ followers, frequent posters', value: '$8K/mo' },
                    { name: 'Cocktail Enthusiasts', count: 4521, description: 'Active in recipes, prefer mixing-friendly tequilas', value: '$12K/mo' },
                    { name: 'Brand Explorers', count: 6234, description: 'High scan rate, try 3+ new brands monthly', value: '$20K/mo' },
                  ].map((segment, i) => (
                    <Card key={i} className={`${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                      <CardContent className="p-4">
                        <h4 className={`font-semibold mb-1 ${darkMode ? 'text-white' : ''}`}>{segment.name}</h4>
                        <p className={`text-xs mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{segment.description}</p>
                        <div className="flex justify-between items-center">
                          <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{segment.count.toLocaleString()} users</span>
                          <Badge className="bg-[#e05841]/20 text-[#e05841]">{segment.value}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "team" && (
          <TeamManagement />
        )}

        {/* Business Intelligence Section */}
        {activeTab === "intelligence" && (
          <BusinessIntelligence />
        )}

        {/* Compliance Section */}
        {activeTab === "compliance" && (
          <ComplianceCenter />
        )}

        {activeTab === "audit" && (
          <div className="space-y-6">
            <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Audit Trail</h2>
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>IP</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {auditLogsData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">No audit logs yet</TableCell>
                      </TableRow>
                    ) : auditLogsData.map((log: any) => (
                      <TableRow key={log.id}>
                        <TableCell><Badge variant="outline">{log.action}</Badge></TableCell>
                        <TableCell>{log.entityType} #{log.entityId}</TableCell>
                        <TableCell>User #{log.userId}</TableCell>
                        <TableCell className="text-xs text-gray-500">{log.ipAddress || '-'}</TableCell>
                        <TableCell className="text-xs text-gray-500">{new Date(log.createdAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "content" && (
          <div className="space-y-6">
            <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Content Management</h2>
            <Card>
              <CardHeader>
                <CardTitle>Masterclasses</CardTitle>
                <CardDescription>Manage masterclass content and curriculum</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Instructor</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Tier</TableHead>
                      <TableHead>Category</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adminMasterclasses.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">No masterclasses yet</TableCell>
                      </TableRow>
                    ) : adminMasterclasses.map((mc: any) => (
                      <TableRow key={mc.id}>
                        <TableCell className="font-medium">{mc.title}</TableCell>
                        <TableCell>{mc.instructor}</TableCell>
                        <TableCell>{mc.duration}</TableCell>
                        <TableCell><Badge variant="outline">{mc.tier}</Badge></TableCell>
                        <TableCell>{mc.category || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        </div>
      </main>

      {/* Command Palette */}
      <CommandPalette 
        open={showCommandPalette} 
        onOpenChange={setShowCommandPalette}
        onNavigate={setActiveTab}
        onAction={handleCommandAction}
      />

      {/* Notification Panel */}
      <NotificationPanel 
        isOpen={showNotifications} 
        onClose={() => setShowNotifications(false)} 
      />

      {/* Add Distillery Dialog */}
      <Dialog open={showAddDistilleryDialog} onOpenChange={setShowAddDistilleryDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Distillery</DialogTitle>
            <DialogDescription>Add a new distillery to the NOM registry</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>NOM *</Label>
                <Input value={distilleryForm.nom} onChange={(e) => setDistilleryForm({ ...distilleryForm, nom: e.target.value })} />
              </div>
              <div>
                <Label>Name *</Label>
                <Input value={distilleryForm.name} onChange={(e) => setDistilleryForm({ ...distilleryForm, name: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Region *</Label>
                <Input value={distilleryForm.region} onChange={(e) => setDistilleryForm({ ...distilleryForm, region: e.target.value })} placeholder="e.g., Los Altos" />
              </div>
              <div>
                <Label>City</Label>
                <Input value={distilleryForm.city} onChange={(e) => setDistilleryForm({ ...distilleryForm, city: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>State</Label>
                <Input value={distilleryForm.state} onChange={(e) => setDistilleryForm({ ...distilleryForm, state: e.target.value })} placeholder="e.g., Jalisco" />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={distilleryForm.status} onValueChange={(v) => setDistilleryForm({ ...distilleryForm, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Non Active">Non Active</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Active Brands</Label>
                <Input type="number" value={distilleryForm.activeBrands} onChange={(e) => setDistilleryForm({ ...distilleryForm, activeBrands: e.target.value })} />
              </div>
              <div className="flex items-center gap-4 pt-6">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={distilleryForm.toursAvailable} onChange={(e) => setDistilleryForm({ ...distilleryForm, toursAvailable: e.target.checked })} />
                  Tours
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={distilleryForm.privateLabelsAvailable} onChange={(e) => setDistilleryForm({ ...distilleryForm, privateLabelsAvailable: e.target.checked })} />
                  Private Labels
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowAddDistilleryDialog(false); setDistilleryForm(defaultDistilleryForm); }}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => createDistilleryMutation.mutate(distilleryForm)} disabled={createDistilleryMutation.isPending || !distilleryForm.nom || !distilleryForm.name || !distilleryForm.region}>
              {createDistilleryMutation.isPending ? "Creating..." : "Create Distillery"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Distillery Dialog */}
      <Dialog open={showEditDistilleryDialog} onOpenChange={setShowEditDistilleryDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Distillery</DialogTitle>
            <DialogDescription>Update distillery information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>NOM</Label>
                <Input value={distilleryForm.nom} onChange={(e) => setDistilleryForm({ ...distilleryForm, nom: e.target.value })} />
              </div>
              <div>
                <Label>Name</Label>
                <Input value={distilleryForm.name} onChange={(e) => setDistilleryForm({ ...distilleryForm, name: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Region</Label>
                <Input value={distilleryForm.region} onChange={(e) => setDistilleryForm({ ...distilleryForm, region: e.target.value })} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={distilleryForm.city} onChange={(e) => setDistilleryForm({ ...distilleryForm, city: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>State</Label>
                <Input value={distilleryForm.state} onChange={(e) => setDistilleryForm({ ...distilleryForm, state: e.target.value })} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={distilleryForm.status} onValueChange={(v) => setDistilleryForm({ ...distilleryForm, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Non Active">Non Active</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Active Brands</Label>
                <Input type="number" value={distilleryForm.activeBrands} onChange={(e) => setDistilleryForm({ ...distilleryForm, activeBrands: e.target.value })} />
              </div>
              <div className="flex items-center gap-4 pt-6">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={distilleryForm.toursAvailable} onChange={(e) => setDistilleryForm({ ...distilleryForm, toursAvailable: e.target.checked })} />
                  Tours Available
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={distilleryForm.privateLabelsAvailable} onChange={(e) => setDistilleryForm({ ...distilleryForm, privateLabelsAvailable: e.target.checked })} />
                  Private Labels
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDistilleryDialog(false)}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => selectedDistillery && updateDistilleryMutation.mutate({ id: selectedDistillery.id, data: distilleryForm })} disabled={updateDistilleryMutation.isPending}>
              {updateDistilleryMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Tequila Dialog */}
      <Dialog open={showAddTequilaDialog} onOpenChange={setShowAddTequilaDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Tequila</DialogTitle>
            <DialogDescription>Add a new tequila to the catalog</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Name *</Label>
                <Input value={tequilaForm.name} onChange={(e) => setTequilaForm({ ...tequilaForm, name: e.target.value })} />
              </div>
              <div>
                <Label>Brand *</Label>
                <Input value={tequilaForm.brand} onChange={(e) => setTequilaForm({ ...tequilaForm, brand: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type *</Label>
                <Select value={tequilaForm.type} onValueChange={(v) => setTequilaForm({ ...tequilaForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Blanco">Blanco</SelectItem>
                    <SelectItem value="Reposado">Reposado</SelectItem>
                    <SelectItem value="Añejo">Añejo</SelectItem>
                    <SelectItem value="Extra Añejo">Extra Añejo</SelectItem>
                    <SelectItem value="Cristalino">Cristalino</SelectItem>
                    <SelectItem value="Rosa">Rosa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Category</Label>
                <Select value={tequilaForm.category} onValueChange={(v) => setTequilaForm({ ...tequilaForm, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tequila">Tequila</SelectItem>
                    <SelectItem value="Mezcal">Mezcal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>NOM</Label>
                <Input value={tequilaForm.nom} onChange={(e) => setTequilaForm({ ...tequilaForm, nom: e.target.value })} />
              </div>
              <div>
                <Label>Rating (0-5)</Label>
                <Input type="number" step="0.1" min="0" max="5" value={tequilaForm.rating} onChange={(e) => setTequilaForm({ ...tequilaForm, rating: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Price Range</Label>
                <Select value={tequilaForm.priceRange} onValueChange={(v) => setTequilaForm({ ...tequilaForm, priceRange: v })}>
                  <SelectTrigger><SelectValue placeholder="Select range" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="$">$ (Under $30)</SelectItem>
                    <SelectItem value="$$">$$ ($30-60)</SelectItem>
                    <SelectItem value="$$$">$$$ ($60-100)</SelectItem>
                    <SelectItem value="$$$$">$$$$ (Over $100)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Region</Label>
                <Input value={tequilaForm.region} onChange={(e) => setTequilaForm({ ...tequilaForm, region: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Image URL</Label>
              <Input value={tequilaForm.imageUrl} onChange={(e) => setTequilaForm({ ...tequilaForm, imageUrl: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={tequilaForm.description} onChange={(e) => setTequilaForm({ ...tequilaForm, description: e.target.value })} rows={3} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={tequilaForm.isFeatured} onChange={(e) => setTequilaForm({ ...tequilaForm, isFeatured: e.target.checked })} />
              <Label>Featured Tequila</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowAddTequilaDialog(false); setTequilaForm(defaultTequilaForm); }}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => createTequilaMutation.mutate(tequilaForm)} disabled={createTequilaMutation.isPending || !tequilaForm.name || !tequilaForm.brand}>
              {createTequilaMutation.isPending ? "Creating..." : "Create Tequila"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Tequila Dialog */}
      <Dialog open={showEditTequilaDialog} onOpenChange={setShowEditTequilaDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Tequila</DialogTitle>
            <DialogDescription>Update tequila information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Name *</Label>
                <Input value={tequilaForm.name} onChange={(e) => setTequilaForm({ ...tequilaForm, name: e.target.value })} />
              </div>
              <div>
                <Label>Brand *</Label>
                <Input value={tequilaForm.brand} onChange={(e) => setTequilaForm({ ...tequilaForm, brand: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type *</Label>
                <Select value={tequilaForm.type} onValueChange={(v) => setTequilaForm({ ...tequilaForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Blanco">Blanco</SelectItem>
                    <SelectItem value="Reposado">Reposado</SelectItem>
                    <SelectItem value="Añejo">Añejo</SelectItem>
                    <SelectItem value="Extra Añejo">Extra Añejo</SelectItem>
                    <SelectItem value="Cristalino">Cristalino</SelectItem>
                    <SelectItem value="Rosa">Rosa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Rating (0-5)</Label>
                <Input type="number" step="0.1" min="0" max="5" value={tequilaForm.rating} onChange={(e) => setTequilaForm({ ...tequilaForm, rating: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Price Range</Label>
                <Select value={tequilaForm.priceRange} onValueChange={(v) => setTequilaForm({ ...tequilaForm, priceRange: v })}>
                  <SelectTrigger><SelectValue placeholder="Select range" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="$">$ (Under $30)</SelectItem>
                    <SelectItem value="$$">$$ ($30-60)</SelectItem>
                    <SelectItem value="$$$">$$$ ($60-100)</SelectItem>
                    <SelectItem value="$$$$">$$$$ (Over $100)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Region</Label>
                <Input value={tequilaForm.region} onChange={(e) => setTequilaForm({ ...tequilaForm, region: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={tequilaForm.description} onChange={(e) => setTequilaForm({ ...tequilaForm, description: e.target.value })} rows={3} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={tequilaForm.isFeatured} onChange={(e) => setTequilaForm({ ...tequilaForm, isFeatured: e.target.checked })} />
              <Label>Featured Tequila</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowEditTequilaDialog(false); setSelectedTequila(null); setTequilaForm(defaultTequilaForm); }}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => selectedTequila && updateTequilaMutation.mutate({ id: selectedTequila.id, data: tequilaForm })} disabled={updateTequilaMutation.isPending}>
              {updateTequilaMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Brand Dialog */}
      <Dialog open={showAddBrandDialog} onOpenChange={setShowAddBrandDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Brand</DialogTitle>
            <DialogDescription>Add a new tequila brand to the catalog</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Brand Name *</Label>
                <Input value={brandForm.name} onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })} />
              </div>
              <div>
                <Label>NOM *</Label>
                <Input value={brandForm.nom} onChange={(e) => setBrandForm({ ...brandForm, nom: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Region *</Label>
                <Input value={brandForm.region} onChange={(e) => setBrandForm({ ...brandForm, region: e.target.value })} placeholder="e.g., Jalisco (Los Valles)" />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={brandForm.status} onValueChange={(v) => setBrandForm({ ...brandForm, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Production">In Production</SelectItem>
                    <SelectItem value="Discontinued">Discontinued</SelectItem>
                    <SelectItem value="Limited">Limited</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Image URL</Label>
              <Input value={brandForm.imageUrl} onChange={(e) => setBrandForm({ ...brandForm, imageUrl: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={brandForm.description} onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowAddBrandDialog(false); setBrandForm(defaultBrandForm); }}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => createBrandMutation.mutate(brandForm)} disabled={createBrandMutation.isPending || !brandForm.name || !brandForm.nom || !brandForm.region}>
              {createBrandMutation.isPending ? "Creating..." : "Create Brand"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Brand Dialog */}
      <Dialog open={showEditBrandDialog} onOpenChange={setShowEditBrandDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Brand</DialogTitle>
            <DialogDescription>Update brand information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Brand Name *</Label>
                <Input value={brandForm.name} onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })} />
              </div>
              <div>
                <Label>NOM *</Label>
                <Input value={brandForm.nom} onChange={(e) => setBrandForm({ ...brandForm, nom: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Region *</Label>
                <Input value={brandForm.region} onChange={(e) => setBrandForm({ ...brandForm, region: e.target.value })} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={brandForm.status} onValueChange={(v) => setBrandForm({ ...brandForm, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Production">In Production</SelectItem>
                    <SelectItem value="Discontinued">Discontinued</SelectItem>
                    <SelectItem value="Limited">Limited</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={brandForm.description} onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowEditBrandDialog(false); setSelectedBrand(null); setBrandForm(defaultBrandForm); }}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => selectedBrand && updateBrandMutation.mutate({ id: selectedBrand.id, data: brandForm })} disabled={updateBrandMutation.isPending}>
              {updateBrandMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Venue Dialog */}
      <Dialog open={showAddVenueDialog} onOpenChange={setShowAddVenueDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Venue</DialogTitle>
            <DialogDescription>Enter the venue details to add a new partner venue.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Venue Name *</Label>
              <Input 
                placeholder="Enter venue name" 
                value={venueForm.name} 
                onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })} 
              />
            </div>
            <div>
              <Label>Address *</Label>
              <Input 
                placeholder="Street address" 
                value={venueForm.address} 
                onChange={(e) => setVenueForm({ ...venueForm, address: e.target.value })} 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>City *</Label>
                <Input 
                  placeholder="City" 
                  value={venueForm.city} 
                  onChange={(e) => setVenueForm({ ...venueForm, city: e.target.value })} 
                />
              </div>
              <div>
                <Label>State *</Label>
                <Input 
                  placeholder="State" 
                  value={venueForm.state} 
                  onChange={(e) => setVenueForm({ ...venueForm, state: e.target.value })} 
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="isActive" 
                  checked={venueForm.isActive} 
                  onChange={(e) => setVenueForm({ ...venueForm, isActive: e.target.checked })}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="isFeatured" 
                  checked={venueForm.isFeatured} 
                  onChange={(e) => setVenueForm({ ...venueForm, isFeatured: e.target.checked })}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isFeatured">Featured</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowAddVenueDialog(false); setVenueForm({ name: '', address: '', city: '', state: '', isActive: true, isFeatured: false }); }}>
              Cancel
            </Button>
            <Button 
              className="bg-[#e05841] hover:bg-[#c94a36]" 
              onClick={() => {
                toast({ title: "Venue Added", description: `${venueForm.name} has been added as a partner venue.` });
                setShowAddVenueDialog(false);
                setVenueForm({ name: '', address: '', city: '', state: '', isActive: true, isFeatured: false });
              }}
              disabled={!venueForm.name || !venueForm.city}
            >
              Add Venue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
