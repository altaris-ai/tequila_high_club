import { useState } from "react";
import { Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import {
  ArrowLeft, Gift, DollarSign, Users, Clock, TrendingUp, Calendar,
  Wine, GlassWater, Beer, Plus, Trash2, Edit2, CheckCircle2, XCircle,
  Loader2, ChevronRight, QrCode, Bell, BarChart3, Wallet, RefreshCw,
  AlertCircle, ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

interface ShotGiftItem {
  id: number;
  itemName: string;
  itemCategory: string;
  quantity: number;
  redeemedQuantity: number;
  unitPrice: string;
  totalPrice: string;
}

interface ShotGift {
  id: number;
  senderName: string;
  recipientName: string;
  tequilaName: string;
  amount: number;
  redemptionCode: string;
  status: string;
  createdAt: string;
  expiresAt: string;
  items?: ShotGiftItem[];
}

interface Venue {
  id: number;
  name: string;
  city: string;
  country: string;
  logo?: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface DashboardStats {
  pendingShots: number;
  todayRedemptions: number;
  weeklyRevenue: number;
  pendingPayout: number;
}

interface VenueMenuItem {
  id: number;
  venueId: number;
  tequilaId?: number;
  customName: string;
  price: number;
  isAvailable: boolean;
  category: string;
  description?: string;
}

interface RedemptionsResponse {
  redemptions: ShotGift[];
  total: number;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "shots": return <Wine className="w-4 h-4" />;
    case "cocktails": return <GlassWater className="w-4 h-4" />;
    case "bottles": return <Beer className="w-4 h-4" />;
    default: return <Wine className="w-4 h-4" />;
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "paid": return "bg-blue-100 text-blue-700 border-blue-200";
    case "redeemed": return "bg-green-100 text-green-700 border-green-200";
    case "expired": return "bg-gray-100 text-gray-500 border-gray-200";
    case "refunded": return "bg-red-100 text-red-700 border-red-200";
    default: return "bg-gray-100 text-gray-500 border-gray-200";
  }
}

export default function VenueDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user: authUser, isLoading: authLoading } = useAuth();
  const [redemptionCode, setRedemptionCode] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<VenueMenuItem | null>(null);
  const [menuForm, setMenuForm] = useState({ customName: "", price: "", category: "shots", description: "" });
  const [redeemFeedback, setRedeemFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Fetch the venue linked to the authenticated user
  const { data: myVenue, isLoading: myVenueLoading, error: myVenueError } = useQuery<Venue>({
    queryKey: ["/api/venue/my-venue"],
    enabled: !!authUser,
  });

  const venueId = myVenue?.id || 0;
  const venue = myVenue;
  const venueLoading = myVenueLoading || authLoading;

  if (!authLoading && !authUser) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardContent className="pt-8 pb-8 text-center">
              <Wine className="w-12 h-12 text-[#e05841] mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Sign In Required</h2>
              <p className="text-gray-500 text-sm mb-6">Please sign in to access your venue dashboard.</p>
              <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => window.location.href = '/api/login'}>
                Sign In
              </Button>
            </CardContent>
          </Card>
        </main>
      </MobileLayout>
    );
  }

  if (!myVenueLoading && (myVenueError || !myVenue) && !authLoading && authUser) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardContent className="pt-8 pb-8 text-center">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Venue Found</h2>
              <p className="text-gray-500 text-sm mb-6">Your account is not linked to a venue. Contact support to get set up.</p>
              <Link href="/">
                <Button variant="outline">Go Home</Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </MobileLayout>
    );
  }

  const { data: dashboard, isLoading: dashboardLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/venue", venueId, "dashboard"],
  });

  const { data: pendingShots = [], isLoading: pendingLoading } = useQuery<ShotGift[]>({
    queryKey: ["/api/venue", venueId, "pending"],
  });

  const { data: redemptionsData, isLoading: historyLoading } = useQuery<RedemptionsResponse>({
    queryKey: ["/api/venue", venueId, "redemptions", historyPage],
  });

  const { data: menuItems = [], isLoading: menuLoading } = useQuery<VenueMenuItem[]>({
    queryKey: ["/api/venue", venueId, "menu"],
  });

  const partialRedeemMutation = useMutation({
    mutationFn: ({ shotId, items }: { shotId: number; items: { itemId: number; quantity: number }[] }) =>
      apiRequest("POST", `/api/shots/partial-redeem/${shotId}`, { items }),
    onSuccess: (_data, variables) => {
      toast({ title: "Items Redeemed", description: "Selected items have been served" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to redeem items", variant: "destructive" });
    },
  });

  const redeemMutation = useMutation({
    mutationFn: (code: string) => apiRequest("POST", `/api/shots/redeem/${code}`),
    onSuccess: () => {
      setRedeemFeedback({ type: "success", message: "Shot redeemed successfully!" });
      toast({ title: "Shot Redeemed!", description: "The shot has been successfully served" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId] });
      setRedemptionCode("");
      setTimeout(() => setRedeemFeedback(null), 3000);
    },
    onError: () => {
      setRedeemFeedback({ type: "error", message: "Invalid or expired code" });
      toast({ title: "Invalid Code", description: "Please check the redemption code and try again", variant: "destructive" });
      setTimeout(() => setRedeemFeedback(null), 3000);
    },
  });

  const addMenuMutation = useMutation({
    mutationFn: (item: { customName: string; price: number; category: string; description: string }) =>
      apiRequest("POST", `/api/venue/${venueId}/menu`, item),
    onSuccess: () => {
      toast({ title: "Menu Item Added", description: "New item has been added to your menu" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId, "menu"] });
      setShowAddForm(false);
      setMenuForm({ customName: "", price: "", category: "shots", description: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add menu item", variant: "destructive" });
    },
  });

  const updateMenuMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number; [key: string]: unknown }) =>
      apiRequest("PATCH", `/api/venue/menu/${id}`, data),
    onSuccess: () => {
      toast({ title: "Menu Updated", description: "Menu item has been updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId, "menu"] });
      setEditingItem(null);
      setMenuForm({ customName: "", price: "", category: "shots", description: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update menu item", variant: "destructive" });
    },
  });

  const deleteMenuMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/venue/menu/${id}`),
    onSuccess: () => {
      toast({ title: "Item Deleted", description: "Menu item has been removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId, "menu"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete menu item", variant: "destructive" });
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: number; isAvailable: boolean }) =>
      apiRequest("PATCH", `/api/venue/menu/${id}`, { isAvailable }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId, "menu"] });
    },
  });

  const handleRedeem = () => {
    if (redemptionCode.trim()) {
      redeemMutation.mutate(redemptionCode.trim());
    }
  };

  const handleAddMenuItem = () => {
    if (!menuForm.customName || !menuForm.price) return;
    addMenuMutation.mutate({
      customName: menuForm.customName,
      price: parseFloat(menuForm.price),
      category: menuForm.category,
      description: menuForm.description,
    });
  };

  const handleUpdateMenuItem = () => {
    if (!editingItem || !menuForm.customName || !menuForm.price) return;
    updateMenuMutation.mutate({
      id: editingItem.id,
      customName: menuForm.customName,
      price: parseFloat(menuForm.price),
      category: menuForm.category,
      description: menuForm.description,
    });
  };

  const startEdit = (item: VenueMenuItem) => {
    setEditingItem(item);
    setMenuForm({
      customName: item.customName,
      price: item.price.toString(),
      category: item.category,
      description: item.description || "",
    });
    setShowAddForm(false);
  };

  const [showNotifications, setShowNotifications] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    queryClient.invalidateQueries({ queryKey: ["/api/venue", venueId] });
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const redemptions = redemptionsData?.redemptions || [];
  const totalRedemptions = redemptionsData?.total || 0;
  const hasMore = redemptions.length < totalRedemptions;

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const { data: peakHoursApi } = useQuery<{ hour: string; count: number; pct: number }[]>({
    queryKey: ["/api/venue", venueId, "peak-hours"],
    queryFn: () => fetch(`/api/venue/${venueId}/peak-hours`).then(r => r.json()),
  });
  const peakHoursData = peakHoursApi && peakHoursApi.length > 0 ? peakHoursApi : [
    { hour: '6pm', pct: 0 }, { hour: '7pm', pct: 0 }, { hour: '8pm', pct: 0 },
    { hour: '9pm', pct: 0 }, { hour: '10pm', pct: 0 }, { hour: '11pm', pct: 0 },
    { hour: '12am', pct: 0 },
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between p-4">
            <Link href="/profile">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            </Link>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-gray-900 dark:text-white text-lg">
                {venueLoading ? "Loading..." : (venue?.name || "Venue Dashboard")}
              </h1>
              {venue?.isActive && (
                <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">Active</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                className={`p-2 rounded-full ${isRefreshing ? 'bg-[#e05841]/10' : 'hover:bg-gray-100'}`}
                disabled={isRefreshing}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'text-[#e05841] animate-spin' : 'text-gray-500'}`} />
              </button>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 relative"
              >
                <Bell className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                {(dashboard?.pendingShots ?? 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#e05841] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {dashboard?.pendingShots}
                  </span>
                )}
              </button>
            </div>
          </div>
          {showNotifications && (dashboard?.pendingShots ?? 0) > 0 && (
            <div className="mx-4 mb-3 bg-[#e05841]/5 border border-[#e05841]/20 rounded-xl p-3 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#e05841] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {dashboard?.pendingShots} shot{(dashboard?.pendingShots ?? 0) > 1 ? 's' : ''} waiting to be redeemed
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Check the Pending tab to serve your guests
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="bg-[#e05841] text-white p-4">
          <div className="flex items-center gap-2 mb-3">
            <QrCode className="w-5 h-5" />
            <h3 className="font-semibold text-lg">Quick Redeem</h3>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="THC-XXXXX"
              value={redemptionCode}
              onChange={(e) => setRedemptionCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleRedeem()}
              className="bg-white/20 border-white/30 text-white placeholder:text-white/60 font-mono text-lg tracking-wider"
            />
            <Button
              onClick={handleRedeem}
              disabled={!redemptionCode.trim() || redeemMutation.isPending}
              className="bg-white text-[#e05841] hover:bg-gray-100 font-bold px-6 text-lg min-w-[120px]"
            >
              {redeemMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "REDEEM"}
            </Button>
          </div>
          {redeemFeedback && (
            <div className={`mt-2 flex items-center gap-2 text-sm ${redeemFeedback.type === "success" ? "text-green-200" : "text-red-200"}`}>
              {redeemFeedback.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              {redeemFeedback.message}
            </div>
          )}
        </section>

        <section className="p-4">
          <div className="grid grid-cols-2 gap-3">
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Pending Shots</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {dashboardLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (dashboard?.pendingShots ?? 0)}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#e05841]/10 flex items-center justify-center">
                    <Gift className="w-5 h-5 text-[#e05841]" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Today's Redemptions</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {dashboardLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (dashboard?.todayRedemptions ?? 0)}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Weekly Revenue</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {dashboardLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : `$${(dashboard?.weeklyRevenue ?? 0).toFixed(2)}`}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Pending Payout</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {dashboardLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : `$${(dashboard?.pendingPayout ?? 0).toFixed(2)}`}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="px-4 pb-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700 overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#e05841]" />
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Peak Redemption Hours</h3>
                </div>
                <Badge variant="outline" className="text-[10px]">This Week</Badge>
              </div>
              <div className="flex items-end justify-between gap-1 h-24">
                {peakHoursData.map((bar) => (
                  <div key={bar.hour} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-t-sm relative" style={{ height: '80px' }}>
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-[#e05841] rounded-t-sm transition-all"
                        style={{ height: `${bar.pct}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-gray-400">{bar.hour}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="bg-white dark:bg-gray-800">
          <Tabs defaultValue="pending">
            <TabsList className="w-full grid grid-cols-4 rounded-none border-b dark:border-gray-700">
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
              <TabsTrigger value="menu">Menu</TabsTrigger>
              <TabsTrigger value="payouts">Payouts</TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="p-4">
              {pendingLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
                </div>
              ) : pendingShots.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
                    <Gift className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 font-medium">No pending shots</p>
                  <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Shots waiting to be redeemed will appear here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingShots.map((shot) => {
                    const hoursLeft = Math.max(0, Math.ceil((new Date(shot.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)));
                    const hasItems = shot.items && shot.items.length > 0;
                    const hasUnredeemedItems = hasItems && shot.items!.some(item => (item.redeemedQuantity || 0) < item.quantity);
                    return (
                      <Card key={shot.id} className="dark:bg-gray-700 dark:border-gray-600 overflow-hidden">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="font-semibold text-gray-900 dark:text-white">{shot.tequilaName}</h4>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                From: {shot.senderName}
                              </p>
                              {shot.recipientName && (
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  To: {shot.recipientName}
                                </p>
                              )}
                              {shot.status === 'partially_redeemed' && (
                                <span className="inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded bg-yellow-100 text-yellow-800">Partially Redeemed</span>
                              )}
                            </div>
                            <span className="font-bold text-lg text-[#e05841]">${shot.amount}</span>
                          </div>

                          {hasItems && (
                            <div className="space-y-2 mb-3">
                              {shot.items!.map((item) => {
                                const remaining = item.quantity - (item.redeemedQuantity || 0);
                                const isFullyRedeemed = remaining <= 0;
                                return (
                                  <div key={item.id} className={`flex items-center justify-between p-2 rounded-lg ${isFullyRedeemed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-gray-50 dark:bg-gray-600'}`}>
                                    <div className="flex-1">
                                      <p className={`text-sm font-medium ${isFullyRedeemed ? 'text-green-700 dark:text-green-400 line-through' : 'text-gray-900 dark:text-white'}`}>
                                        {item.itemName}
                                      </p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {isFullyRedeemed ? `${item.quantity}/${item.quantity} served` : `${item.redeemedQuantity || 0}/${item.quantity} served`}
                                      </p>
                                    </div>
                                    {!isFullyRedeemed && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="text-xs border-[#e05841] text-[#e05841] hover:bg-[#e05841] hover:text-white ml-2"
                                        disabled={partialRedeemMutation.isPending}
                                        onClick={() => partialRedeemMutation.mutate({
                                          shotId: shot.id,
                                          items: [{ itemId: item.id, quantity: 1 }]
                                        })}
                                      >
                                        Serve 1
                                      </Button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="bg-gray-50 dark:bg-gray-600 rounded-lg p-3 mb-3">
                            <p className="text-center font-mono text-lg font-bold text-gray-900 dark:text-white tracking-wider">
                              {shot.redemptionCode}
                            </p>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{hoursLeft}h remaining</span>
                            </div>
                            <Button
                              size="sm"
                              className="bg-[#e05841] hover:bg-[#c94a36] text-white"
                              disabled={redeemMutation.isPending}
                              onClick={() => redeemMutation.mutate(shot.redemptionCode)}
                            >
                              {redeemMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Redeem All"}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="p-4">
              {historyLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
                </div>
              ) : redemptions.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 font-medium">No redemption history</p>
                  <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Past redemptions will show here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {redemptions.map((item) => (
                    <Card key={item.id} className="dark:bg-gray-700 dark:border-gray-600">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
                                {item.redemptionCode}
                              </p>
                              <Badge className={`text-xs ${getStatusColor(item.status)}`}>
                                {item.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {new Date(item.createdAt).toLocaleDateString("en-US", {
                                month: "short", day: "numeric", year: "numeric",
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900 dark:text-white">${item.amount}</span>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {hasMore && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setHistoryPage((p) => p + 1)}
                    >
                      Load More
                    </Button>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="menu" className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">Menu Items</h3>
                <Button
                  size="sm"
                  className="bg-[#e05841] hover:bg-[#c94a36] text-white"
                  onClick={() => {
                    setShowAddForm(true);
                    setEditingItem(null);
                    setMenuForm({ customName: "", price: "", category: "shots", description: "" });
                  }}
                >
                  <Plus className="w-4 h-4 mr-1" /> Add Item
                </Button>
              </div>

              {(showAddForm || editingItem) && (
                <Card className="mb-4 dark:bg-gray-700 dark:border-gray-600">
                  <CardContent className="p-4 space-y-3">
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      {editingItem ? "Edit Item" : "New Menu Item"}
                    </h4>
                    <Input
                      placeholder="Item name"
                      value={menuForm.customName}
                      onChange={(e) => setMenuForm({ ...menuForm, customName: e.target.value })}
                    />
                    <Input
                      placeholder="Price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={menuForm.price}
                      onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                    />
                    <Select value={menuForm.category} onValueChange={(v) => setMenuForm({ ...menuForm, category: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="shots">Shots</SelectItem>
                        <SelectItem value="cocktails">Cocktails</SelectItem>
                        <SelectItem value="bottles">Bottles</SelectItem>
                      </SelectContent>
                    </Select>
                    <Textarea
                      placeholder="Description (optional)"
                      value={menuForm.description}
                      onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-[#e05841] hover:bg-[#c94a36] text-white"
                        disabled={!menuForm.customName || !menuForm.price || addMenuMutation.isPending || updateMenuMutation.isPending}
                        onClick={editingItem ? handleUpdateMenuItem : handleAddMenuItem}
                      >
                        {(addMenuMutation.isPending || updateMenuMutation.isPending) ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : editingItem ? "Save Changes" : "Add Item"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowAddForm(false);
                          setEditingItem(null);
                          setMenuForm({ customName: "", price: "", category: "shots", description: "" });
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {menuLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
                </div>
              ) : menuItems.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
                    <Wine className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 font-medium">No menu items yet</p>
                  <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Add your first item to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {menuItems.map((item) => (
                    <Card key={item.id} className="dark:bg-gray-700 dark:border-gray-600">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-600 flex items-center justify-center">
                            {getCategoryIcon(item.category)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-gray-900 dark:text-white truncate">{item.customName}</h4>
                              <Badge variant="outline" className="text-xs capitalize">{item.category}</Badge>
                            </div>
                            {item.description && (
                              <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{item.description}</p>
                            )}
                            <p className="text-sm font-bold text-[#e05841]">${item.price.toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={item.isAvailable}
                              onCheckedChange={(checked) =>
                                toggleAvailabilityMutation.mutate({ id: item.id, isAvailable: checked })
                              }
                            />
                            <button
                              className="p-1.5 text-gray-400 hover:text-blue-600"
                              onClick={() => startEdit(item)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              className="p-1.5 text-gray-400 hover:text-red-600"
                              onClick={() => deleteMenuMutation.mutate(item.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="payouts" className="p-4">
              <Card className="mb-4 dark:bg-gray-700 dark:border-gray-600">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <DollarSign className="w-5 h-5 text-[#e05841]" />
                    <h3 className="font-semibold text-gray-900 dark:text-white">Payout Summary</h3>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-600">
                      <span className="text-gray-500 dark:text-gray-400">Total Earned (All Time)</span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        ${((dashboard?.weeklyRevenue ?? 0) * 4).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-600">
                      <span className="text-gray-500 dark:text-gray-400">Pending Payout</span>
                      <span className="font-bold text-[#e05841]">
                        ${(dashboard?.pendingPayout ?? 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="mb-4 dark:bg-gray-700 dark:border-gray-600">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    <h4 className="font-semibold text-gray-900 dark:text-white">Revenue Split</h4>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Venue Share</span>
                      <span className="text-sm font-bold text-green-600">70%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                      <div className="bg-green-500 h-3 rounded-full" style={{ width: "70%" }} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Platform Fee</span>
                      <span className="text-sm font-bold text-gray-400">30%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button className="w-full" variant="outline" disabled>
                Request Payout (Coming Soon)
              </Button>

              <Card className="mt-4 dark:bg-gray-700 dark:border-gray-600">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <h4 className="font-semibold text-gray-900 dark:text-white">Monthly Breakdown</h4>
                  </div>
                  <div className="text-center py-6">
                    <Clock className="w-8 h-8 text-gray-300 dark:text-gray-500 mx-auto mb-2" />
                    <p className="text-sm text-gray-400 dark:text-gray-500">Detailed monthly reports coming soon</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </section>
      </main>
    </MobileLayout>
  );
}