import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  TrendingUp, DollarSign, Users, Link2, Copy, Check, ExternalLink,
  Award, Trophy, Target, Zap, Gift, ChevronRight, Eye, EyeOff,
  Plus, Settings, Code, Webhook, Globe, Calendar, BarChart3,
  Ticket, Star, Crown, Medal, Shield, Lock, Unlock, Download,
  Share2, ArrowUpRight, ArrowDownRight, Percent, Tag, Clock,
  AlertCircle, CheckCircle, XCircle, HelpCircle, FileText,
  Network, Sparkles, TrendingDown, Activity, PieChart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface AffiliateTier {
  id: number;
  name: string;
  commissionRate: number;
  secondTierRate: number;
  minReferrals: number;
  minEarnings: number;
  cookieDuration: number;
  minPayout: number;
}

interface AffiliateData {
  affiliate: {
    id: number;
    affiliateCode: string;
    status: string;
    tierId: number;
    totalReferrals: number;
    activeReferrals: number;
    totalEarnings: number;
    pendingEarnings: number;
    paidEarnings: number;
    conversionRate: number;
    lifetimeClicks: number;
    website?: string;
    socialMedia?: any;
    paypalEmail?: string;
    createdAt: string;
  };
  tier: AffiliateTier;
  links: Array<{
    id: number;
    name: string;
    shortCode: string;
    destinationUrl: string;
    clicks: number;
    conversions: number;
  }>;
  recentCommissions: Array<{
    id: number;
    amount: number;
    type: string;
    status: string;
    createdAt: string;
  }>;
  networkStats: {
    totalSubAffiliates: number;
    activeSubAffiliates: number;
    networkEarnings: number;
  };
}

interface AnalyticsData {
  daily: Array<{
    date: string;
    clicks: number;
    conversions: number;
    revenue: number;
    commissions: number;
  }>;
  summary: {
    totalClicks: number;
    totalConversions: number;
    totalRevenue: number;
    avgConversionRate: number;
    bestDay: string;
    topProduct: string;
  };
}

interface Achievement {
  id: number;
  name: string;
  description: string;
  icon: string;
  category: string;
  requirement: any;
  xpReward: number;
  bonusAmount?: number;
  badgeColor: string;
  isSecret: boolean;
  unlocked: boolean;
  unlockedAt?: string;
  progress?: number;
}

interface PromoCode {
  id: number;
  code: string;
  discountType: string;
  discountValue: number;
  maxUses?: number;
  usedCount: number;
  isActive: boolean;
  validUntil?: string;
}

interface LeaderboardEntry {
  rank: number;
  affiliateCode: string;
  username: string;
  avatar?: string;
  earnings: number;
  referrals: number;
  isCurrentUser: boolean;
}

interface NetworkMember {
  id: number;
  affiliateCode: string;
  username: string;
  tier: string;
  status: string;
  referrals: number;
  earnings: number;
  joinedAt: string;
  subAffiliates?: NetworkMember[];
}

const TIER_COLORS: Record<string, string> = {
  starter: "bg-gray-500",
  bronze: "bg-amber-600",
  silver: "bg-gray-400",
  gold: "bg-yellow-500",
  platinum: "bg-purple-600",
};

const TIER_ICONS: Record<string, any> = {
  starter: Star,
  bronze: Medal,
  silver: Shield,
  gold: Crown,
  platinum: Sparkles,
};

export default function AffiliateDashboard() {
  const { toast } = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const [showCreateLink, setShowCreateLink] = useState(false);
  const [showCreatePromo, setShowCreatePromo] = useState(false);
  const [showCreateWebhook, setShowCreateWebhook] = useState(false);
  const [showCreateApiKey, setShowCreateApiKey] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState("USD");
  const [dateRange, setDateRange] = useState("30d");
  
  const [newLink, setNewLink] = useState({ name: "", destinationUrl: "" });
  const [newPromo, setNewPromo] = useState({ 
    code: "", discountType: "percentage", discountValue: 10, maxUses: 100 
  });
  const [newWebhook, setNewWebhook] = useState({ url: "", events: ["conversion"] });
  const [disputeForm, setDisputeForm] = useState({ type: "", description: "" });
  
  const [applicationForm, setApplicationForm] = useState({
    website: "",
    socialMedia: "",
    promotionMethods: "",
    expectedReferrals: "",
    paypalEmail: "",
  });
  
  const { data: dashboard, isLoading } = useQuery<AffiliateData>({
    queryKey: ["/api/affiliate/dashboard"],
  });
  
  const { data: analytics } = useQuery<AnalyticsData>({
    queryKey: ["/api/affiliate/analytics", dateRange],
    queryFn: async () => {
      const res = await fetch(`/api/affiliate/analytics?range=${dateRange}`, { credentials: 'include' });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: achievements } = useQuery<Achievement[]>({
    queryKey: ["/api/affiliate/achievements"],
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: promoCodes } = useQuery<PromoCode[]>({
    queryKey: ["/api/affiliate/promo-codes"],
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: leaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/affiliate/leaderboard"],
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: network } = useQuery<NetworkMember[]>({
    queryKey: ["/api/affiliate/network"],
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: webhooks } = useQuery<any[]>({
    queryKey: ["/api/affiliate/webhooks"],
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: apiKeys } = useQuery<any[]>({
    queryKey: ["/api/affiliate/api-keys"],
    enabled: !!dashboard?.affiliate,
  });
  
  const { data: tiers } = useQuery<AffiliateTier[]>({
    queryKey: ["/api/affiliate/tiers"],
  });
  
  const applyMutation = useMutation({
    mutationFn: async (formData: any) => {
      const res = await apiRequest("POST", "/api/affiliate/apply", formData);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Application submitted!", description: "We'll review your application soon." });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/dashboard"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const createLinkMutation = useMutation({
    mutationFn: async (data: { name: string; destinationUrl: string }) => {
      const res = await apiRequest("POST", "/api/affiliate/links", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Link created!" });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/dashboard"] });
      setShowCreateLink(false);
      setNewLink({ name: "", destinationUrl: "" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const createPromoMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/affiliate/promo-codes", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Promo code created!" });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/promo-codes"] });
      setShowCreatePromo(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const createWebhookMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/affiliate/webhooks", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Webhook created!" });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/webhooks"] });
      setShowCreateWebhook(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const createApiKeyMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/affiliate/api-keys", data);
      return res.json();
    },
    onSuccess: (data) => {
      toast({ 
        title: "API Key created!", 
        description: `Save this key: ${data.key} - it won't be shown again!` 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/api-keys"] });
      setShowCreateApiKey(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const submitDisputeMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/affiliate/disputes", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Dispute submitted", description: "We'll review it within 48 hours." });
      setShowDispute(false);
      setDisputeForm({ type: "", description: "" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const payoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/affiliate/payouts/request", {});
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Payout requested!", description: "We'll process your payout soon." });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/dashboard"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
    toast({ title: "Copied to clipboard!" });
  };
  
  const formatCurrency = (cents: number, currency = "USD") => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format((cents || 0) / 100);
  };
  
  const formatPercent = (value: number) => {
    return `${(value || 0).toFixed(1)}%`;
  };
  
  const getTierProgress = () => {
    if (!dashboard?.affiliate || !tiers) return { progress: 0, nextTier: null };
    const currentTier = dashboard.tier;
    const sortedTiers = [...tiers].sort((a, b) => a.minEarnings - b.minEarnings);
    const currentIndex = sortedTiers.findIndex(t => t.id === currentTier.id);
    const nextTier = sortedTiers[currentIndex + 1];
    
    if (!nextTier) return { progress: 100, nextTier: null };
    
    const currentEarnings = dashboard.affiliate.totalEarnings;
    const needed = nextTier.minEarnings - currentTier.minEarnings;
    const earned = currentEarnings - currentTier.minEarnings;
    const progress = Math.min(100, (earned / needed) * 100);
    
    return { progress, nextTier };
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[#e05841] border-t-transparent rounded-full"></div>
      </div>
    );
  }
  
  if (!dashboard?.affiliate) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-[#e05841] to-[#c94a35] rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Affiliate Program</h1>
            <p className="text-gray-400 text-lg">Earn up to 30% commission on every referral</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {tiers?.slice(0, 3).map((tier) => {
              const TierIcon = TIER_ICONS[tier.name.toLowerCase()] || Star;
              return (
                <Card key={tier.id} className="bg-gray-800/50 border-gray-700 text-white">
                  <CardContent className="p-6 text-center">
                    <div className={`w-12 h-12 ${TIER_COLORS[tier.name.toLowerCase()]} rounded-full flex items-center justify-center mx-auto mb-3`}>
                      <TierIcon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-bold text-lg capitalize mb-1">{tier.name}</h3>
                    <p className="text-3xl font-bold text-[#e05841] mb-2">{tier.commissionRate}%</p>
                    <p className="text-sm text-gray-400">
                      {tier.cookieDuration} day cookies
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Apply to Join</CardTitle>
              <CardDescription className="text-gray-400">
                Tell us about yourself and how you plan to promote Tequila High Club
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-300">Website or Blog</Label>
                  <Input
                    placeholder="https://your-website.com"
                    value={applicationForm.website}
                    onChange={(e) => setApplicationForm({ ...applicationForm, website: e.target.value })}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
                <div>
                  <Label className="text-gray-300">Social Media Profiles</Label>
                  <Input
                    placeholder="@yourhandle on Instagram, Twitter, etc."
                    value={applicationForm.socialMedia}
                    onChange={(e) => setApplicationForm({ ...applicationForm, socialMedia: e.target.value })}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
              </div>
              <div>
                <Label className="text-gray-300">How will you promote us?</Label>
                <Textarea
                  placeholder="Describe your promotion strategy..."
                  value={applicationForm.promotionMethods}
                  onChange={(e) => setApplicationForm({ ...applicationForm, promotionMethods: e.target.value })}
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-300">Expected Monthly Referrals</Label>
                  <Select 
                    value={applicationForm.expectedReferrals}
                    onValueChange={(v) => setApplicationForm({ ...applicationForm, expectedReferrals: v })}
                  >
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                      <SelectValue placeholder="Select range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1-10">1-10</SelectItem>
                      <SelectItem value="10-50">10-50</SelectItem>
                      <SelectItem value="50-100">50-100</SelectItem>
                      <SelectItem value="100+">100+</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-gray-300">PayPal Email (for payouts)</Label>
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={applicationForm.paypalEmail}
                    onChange={(e) => setApplicationForm({ ...applicationForm, paypalEmail: e.target.value })}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
              </div>
              <Button 
                className="w-full bg-[#e05841] hover:bg-[#c94a35]"
                onClick={() => applyMutation.mutate(applicationForm)}
                disabled={applyMutation.isPending}
              >
                {applyMutation.isPending ? "Submitting..." : "Submit Application"}
              </Button>
            </CardContent>
          </Card>
          
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-[#e05841]">30%</p>
              <p className="text-sm text-gray-400">Max Commission</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-[#e05841]">120</p>
              <p className="text-sm text-gray-400">Day Cookies</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-[#e05841]">2-Tier</p>
              <p className="text-sm text-gray-400">Network Earnings</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-[#e05841]">Lifetime</p>
              <p className="text-sm text-gray-400">Recurring Revenue</p>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  if (dashboard.affiliate.status === "pending") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <Card className="bg-gray-800/50 border-gray-700 max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-yellow-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Application Pending</h2>
            <p className="text-gray-400 mb-4">
              Your affiliate application is being reviewed. We'll notify you once it's approved.
            </p>
            <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/50">
              Under Review
            </Badge>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const { progress: tierProgress, nextTier } = getTierProgress();
  const TierIcon = TIER_ICONS[dashboard.tier.name.toLowerCase()] || Star;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">Affiliate Dashboard</h1>
            <p className="text-gray-400">Track your earnings and grow your network</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
              <SelectTrigger className="w-24 bg-gray-800 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
                <SelectItem value="MXN">MXN</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              className="border-gray-700 text-gray-300"
              onClick={() => setShowDispute(true)}
            >
              <HelpCircle className="w-4 h-4 mr-2" />
              Support
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-green-600/20 to-green-800/20 border-green-700/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-300 text-sm mb-1">Total Earnings</p>
                  <p className="text-3xl font-bold text-white">{formatCurrency(dashboard.affiliate.totalEarnings)}</p>
                  <div className="flex items-center gap-1 mt-1 text-green-400 text-sm">
                    <ArrowUpRight className="w-3 h-3" />
                    <span>+12% this month</span>
                  </div>
                </div>
                <div className="w-14 h-14 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-7 h-7 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 border-blue-700/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-300 text-sm mb-1">Total Referrals</p>
                  <p className="text-3xl font-bold text-white">{dashboard.affiliate.totalReferrals}</p>
                  <p className="text-blue-400 text-sm mt-1">{dashboard.affiliate.activeReferrals} active</p>
                </div>
                <div className="w-14 h-14 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Users className="w-7 h-7 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border-purple-700/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-300 text-sm mb-1">Conversion Rate</p>
                  <p className="text-3xl font-bold text-white">{formatPercent(dashboard.affiliate.conversionRate)}</p>
                  <p className="text-purple-400 text-sm mt-1">{dashboard.affiliate.lifetimeClicks} clicks</p>
                </div>
                <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Target className="w-7 h-7 text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-600/20 to-amber-800/20 border-amber-700/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-300 text-sm mb-1">Pending Payout</p>
                  <p className="text-3xl font-bold text-white">{formatCurrency(dashboard.affiliate.pendingEarnings)}</p>
                  <Button 
                    size="sm" 
                    className="mt-2 bg-amber-600 hover:bg-amber-700"
                    disabled={dashboard.affiliate.pendingEarnings < (dashboard.tier.minPayout * 100)}
                    onClick={() => payoutMutation.mutate()}
                  >
                    Request Payout
                  </Button>
                </div>
                <div className="w-14 h-14 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <Gift className="w-7 h-7 text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <Card className="bg-gray-800/50 border-gray-700 mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 ${TIER_COLORS[dashboard.tier.name.toLowerCase()]} rounded-xl flex items-center justify-center`}>
                  <TierIcon className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white capitalize">{dashboard.tier.name} Tier</h3>
                  <p className="text-gray-400">{dashboard.tier.commissionRate}% commission rate</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-gray-400 text-sm">Your code</p>
                <div className="flex items-center gap-2">
                  <code className="text-lg font-mono text-[#e05841]">{dashboard.affiliate.affiliateCode}</code>
                  <Button 
                    size="icon" 
                    variant="ghost"
                    onClick={() => copyToClipboard(dashboard.affiliate.affiliateCode, "code")}
                  >
                    {copied === "code" ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-400" />}
                  </Button>
                </div>
              </div>
            </div>
            {nextTier && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-400">Progress to {nextTier.name}</span>
                  <span className="text-gray-300">{formatCurrency(dashboard.affiliate.totalEarnings)} / {formatCurrency(nextTier.minEarnings * 100)}</span>
                </div>
                <Progress value={tierProgress} className="h-2" />
              </div>
            )}
          </CardContent>
        </Card>
        
        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="bg-gray-800 border-gray-700 flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="analytics" className="data-[state=active]:bg-[#e05841]">
              <BarChart3 className="w-4 h-4 mr-2" />Analytics
            </TabsTrigger>
            <TabsTrigger value="links" className="data-[state=active]:bg-[#e05841]">
              <Link2 className="w-4 h-4 mr-2" />Links
            </TabsTrigger>
            <TabsTrigger value="promo" className="data-[state=active]:bg-[#e05841]">
              <Tag className="w-4 h-4 mr-2" />Promo Codes
            </TabsTrigger>
            <TabsTrigger value="network" className="data-[state=active]:bg-[#e05841]">
              <Network className="w-4 h-4 mr-2" />Network
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="data-[state=active]:bg-[#e05841]">
              <Trophy className="w-4 h-4 mr-2" />Leaderboard
            </TabsTrigger>
            <TabsTrigger value="achievements" className="data-[state=active]:bg-[#e05841]">
              <Award className="w-4 h-4 mr-2" />Achievements
            </TabsTrigger>
            <TabsTrigger value="developer" className="data-[state=active]:bg-[#e05841]">
              <Code className="w-4 h-4 mr-2" />Developer
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="analytics">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white">Performance Overview</CardTitle>
                    <Select value={dateRange} onValueChange={setDateRange}>
                      <SelectTrigger className="w-32 bg-gray-700 border-gray-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7d">Last 7 days</SelectItem>
                        <SelectItem value="30d">Last 30 days</SelectItem>
                        <SelectItem value="90d">Last 90 days</SelectItem>
                        <SelectItem value="1y">Last year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center">
                    <div className="text-center">
                      <Activity className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">Analytics chart coming soon</p>
                      <p className="text-gray-500 text-sm">Track clicks, conversions, and earnings over time</p>
                    </div>
                  </div>
                  
                  {analytics?.daily && analytics.daily.length > 0 && (
                    <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-700">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-white">{analytics.summary?.totalClicks || 0}</p>
                        <p className="text-gray-400 text-sm">Total Clicks</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-white">{analytics.summary?.totalConversions || 0}</p>
                        <p className="text-gray-400 text-sm">Conversions</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-white">{formatPercent(analytics.summary?.avgConversionRate || 0)}</p>
                        <p className="text-gray-400 text-sm">Avg Conv. Rate</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-white">{formatCurrency(analytics.summary?.totalRevenue || 0)}</p>
                        <p className="text-gray-400 text-sm">Revenue Generated</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card className="bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Recent Commissions</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    {dashboard.recentCommissions?.length ? (
                      <div className="space-y-3">
                        {dashboard.recentCommissions.map((commission) => (
                          <div key={commission.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                            <div>
                              <p className="text-white font-medium capitalize">{commission.type}</p>
                              <p className="text-gray-400 text-sm">
                                {new Date(commission.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-green-400 font-bold">+{formatCurrency(commission.amount)}</p>
                              <Badge className={
                                commission.status === 'paid' ? 'bg-green-500/20 text-green-400' :
                                commission.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-gray-500/20 text-gray-400'
                              }>
                                {commission.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        No commissions yet. Start sharing your links!
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="links">
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white">Referral Links</CardTitle>
                  <Button onClick={() => setShowCreateLink(true)} className="bg-[#e05841] hover:bg-[#c94a35]">
                    <Plus className="w-4 h-4 mr-2" />Create Link
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {dashboard.links?.length ? (
                  <div className="space-y-4">
                    {dashboard.links.map((link) => {
                      const fullUrl = `${window.location.origin}/r/${link.shortCode}`;
                      return (
                        <div key={link.id} className="p-4 bg-gray-700/50 rounded-xl">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="text-white font-medium">{link.name}</h4>
                              <p className="text-gray-400 text-sm">{link.destinationUrl}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-gray-600"
                                onClick={() => copyToClipboard(fullUrl, link.shortCode)}
                              >
                                {copied === link.shortCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-gray-600"
                                onClick={() => window.open(fullUrl, '_blank')}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <code className="flex-1 text-sm bg-gray-800 text-gray-300 px-3 py-2 rounded-lg truncate">
                              {fullUrl}
                            </code>
                          </div>
                          <div className="flex items-center gap-6 mt-3 text-sm">
                            <span className="text-gray-400">
                              <Eye className="w-4 h-4 inline mr-1" />{link.clicks} clicks
                            </span>
                            <span className="text-gray-400">
                              <Users className="w-4 h-4 inline mr-1" />{link.conversions} conversions
                            </span>
                            <span className="text-gray-400">
                              <Percent className="w-4 h-4 inline mr-1" />
                              {link.clicks > 0 ? ((link.conversions / link.clicks) * 100).toFixed(1) : 0}% rate
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Link2 className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400 mb-4">No referral links yet</p>
                    <Button onClick={() => setShowCreateLink(true)} className="bg-[#e05841] hover:bg-[#c94a35]">
                      Create Your First Link
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="promo">
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Promo Codes</CardTitle>
                    <CardDescription className="text-gray-400">
                      Create custom discount codes for your audience
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowCreatePromo(true)} className="bg-[#e05841] hover:bg-[#c94a35]">
                    <Plus className="w-4 h-4 mr-2" />Create Code
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {promoCodes?.length ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {promoCodes.map((promo) => (
                      <div key={promo.id} className="p-4 bg-gray-700/50 rounded-xl">
                        <div className="flex items-center justify-between mb-3">
                          <code className="text-xl font-bold text-[#e05841]">{promo.code}</code>
                          <Badge className={promo.isActive ? "bg-green-500/20 text-green-400" : "bg-gray-500/20 text-gray-400"}>
                            {promo.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">Discount</span>
                            <span className="text-white">
                              {promo.discountType === 'percentage' ? `${promo.discountValue}%` : formatCurrency(promo.discountValue)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">Used</span>
                            <span className="text-white">
                              {promo.usedCount} / {promo.maxUses || '∞'}
                            </span>
                          </div>
                          {promo.validUntil && (
                            <div className="flex items-center justify-between">
                              <span className="text-gray-400">Expires</span>
                              <span className="text-white">
                                {new Date(promo.validUntil).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full mt-3 border-gray-600"
                          onClick={() => copyToClipboard(promo.code, `promo-${promo.id}`)}
                        >
                          {copied === `promo-${promo.id}` ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                          Copy Code
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Tag className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400 mb-4">No promo codes yet</p>
                    <Button onClick={() => setShowCreatePromo(true)} className="bg-[#e05841] hover:bg-[#c94a35]">
                      Create Your First Code
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="network">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Network Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm">Sub-Affiliates</p>
                    <p className="text-2xl font-bold text-white">{dashboard.networkStats?.totalSubAffiliates || 0}</p>
                    <p className="text-green-400 text-sm">{dashboard.networkStats?.activeSubAffiliates || 0} active</p>
                  </div>
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm">Network Earnings</p>
                    <p className="text-2xl font-bold text-white">{formatCurrency(dashboard.networkStats?.networkEarnings || 0)}</p>
                    <p className="text-gray-400 text-sm">{dashboard.tier.secondTierRate}% of sub-affiliate earnings</p>
                  </div>
                  <div className="p-4 bg-gradient-to-r from-[#e05841]/20 to-purple-500/20 rounded-lg border border-[#e05841]/30">
                    <p className="text-white font-medium mb-2">Grow Your Network</p>
                    <p className="text-gray-400 text-sm mb-3">
                      Recruit other affiliates and earn {dashboard.tier.secondTierRate}% of their commissions!
                    </p>
                    <Button
                      size="sm"
                      className="bg-[#e05841] hover:bg-[#c94a35]"
                      onClick={() => copyToClipboard(
                        `${window.location.origin}/affiliate?ref=${dashboard.affiliate.affiliateCode}`,
                        "network-link"
                      )}
                    >
                      {copied === "network-link" ? <Check className="w-4 h-4 mr-2" /> : <Share2 className="w-4 h-4 mr-2" />}
                      Copy Recruitment Link
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="lg:col-span-2 bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Network Tree</CardTitle>
                  <CardDescription className="text-gray-400">
                    Your affiliate network hierarchy
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {network?.length ? (
                    <ScrollArea className="h-80">
                      <div className="space-y-3">
                        {network.map((member) => (
                          <div key={member.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                                <Users className="w-5 h-5 text-gray-400" />
                              </div>
                              <div>
                                <p className="text-white font-medium">{member.username}</p>
                                <p className="text-gray-400 text-sm">{member.affiliateCode}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-white">{member.referrals} referrals</p>
                              <p className="text-green-400 text-sm">{formatCurrency(member.earnings)} earned</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-12">
                      <Network className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400 mb-2">No sub-affiliates yet</p>
                      <p className="text-gray-500 text-sm">Share your recruitment link to grow your network</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="leaderboard">
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Top Affiliates</CardTitle>
                    <CardDescription className="text-gray-400">
                      This month's top performers
                    </CardDescription>
                  </div>
                  <Badge className="bg-[#e05841]/20 text-[#e05841]">
                    <Trophy className="w-4 h-4 mr-1" />
                    Monthly Contest
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {leaderboard?.length ? (
                  <div className="space-y-3">
                    {leaderboard.map((entry) => (
                      <div 
                        key={entry.affiliateCode}
                        className={`flex items-center justify-between p-4 rounded-xl ${
                          entry.isCurrentUser 
                            ? 'bg-[#e05841]/20 border border-[#e05841]/50' 
                            : 'bg-gray-700/50'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${
                            entry.rank === 1 ? 'bg-yellow-500 text-yellow-900' :
                            entry.rank === 2 ? 'bg-gray-300 text-gray-700' :
                            entry.rank === 3 ? 'bg-amber-600 text-white' :
                            'bg-gray-600 text-gray-300'
                          }`}>
                            {entry.rank <= 3 ? (
                              entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'
                            ) : entry.rank}
                          </div>
                          <div>
                            <p className="text-white font-medium">
                              {entry.username}
                              {entry.isCurrentUser && <span className="text-[#e05841] ml-2">(You)</span>}
                            </p>
                            <p className="text-gray-400 text-sm">{entry.referrals} referrals</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-white">{formatCurrency(entry.earnings)}</p>
                          {entry.rank <= 3 && (
                            <Badge className="bg-gradient-to-r from-yellow-500/20 to-amber-500/20 text-yellow-400">
                              Top Performer
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Trophy className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400">Leaderboard data coming soon</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="achievements">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Your Achievements</CardTitle>
                  <CardDescription className="text-gray-400">
                    Unlock badges and earn bonus rewards
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {achievements?.length ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {achievements.map((achievement) => (
                        <div 
                          key={achievement.id}
                          className={`p-4 rounded-xl text-center transition-all ${
                            achievement.unlocked
                              ? 'bg-gradient-to-br from-[#e05841]/20 to-purple-500/20 border border-[#e05841]/30'
                              : achievement.isSecret && !achievement.unlocked
                              ? 'bg-gray-800/50 border border-gray-700'
                              : 'bg-gray-700/30 border border-gray-700 opacity-60'
                          }`}
                        >
                          <div className={`text-4xl mb-2 ${!achievement.unlocked && 'grayscale'}`}>
                            {achievement.isSecret && !achievement.unlocked ? '❓' : achievement.icon}
                          </div>
                          <h4 className="text-white font-medium text-sm mb-1">
                            {achievement.isSecret && !achievement.unlocked ? '???' : achievement.name}
                          </h4>
                          <p className="text-gray-400 text-xs mb-2">
                            {achievement.isSecret && !achievement.unlocked 
                              ? 'Secret achievement' 
                              : achievement.description}
                          </p>
                          {achievement.unlocked ? (
                            <Badge className="bg-green-500/20 text-green-400">
                              <CheckCircle className="w-3 h-3 mr-1" />Unlocked
                            </Badge>
                          ) : achievement.progress !== undefined ? (
                            <div className="mt-2">
                              <Progress value={achievement.progress} className="h-1" />
                              <p className="text-gray-500 text-xs mt-1">{achievement.progress}%</p>
                            </div>
                          ) : (
                            <Badge className="bg-gray-600/50 text-gray-400">
                              <Lock className="w-3 h-3 mr-1" />Locked
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Award className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">Achievements coming soon</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card className="bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Progress</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center p-4 bg-gray-700/50 rounded-xl">
                    <p className="text-4xl font-bold text-[#e05841] mb-1">
                      {achievements?.filter(a => a.unlocked).length || 0}
                    </p>
                    <p className="text-gray-400">Achievements Unlocked</p>
                  </div>
                  <div className="text-center p-4 bg-gray-700/50 rounded-xl">
                    <p className="text-4xl font-bold text-green-400 mb-1">
                      {formatCurrency(achievements?.filter(a => a.unlocked && a.bonusAmount)
                        .reduce((sum, a) => sum + (a.bonusAmount || 0), 0) || 0)}
                    </p>
                    <p className="text-gray-400">Bonus Earned</p>
                  </div>
                  <div className="text-center p-4 bg-gray-700/50 rounded-xl">
                    <p className="text-4xl font-bold text-purple-400 mb-1">
                      {achievements?.filter(a => a.unlocked)
                        .reduce((sum, a) => sum + a.xpReward, 0) || 0}
                    </p>
                    <p className="text-gray-400">XP Earned</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="developer">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">API Keys</CardTitle>
                      <CardDescription className="text-gray-400">
                        Programmatic access to your affiliate data
                      </CardDescription>
                    </div>
                    <Button onClick={() => setShowCreateApiKey(true)} size="sm" className="bg-[#e05841] hover:bg-[#c94a35]">
                      <Plus className="w-4 h-4 mr-2" />Create Key
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {apiKeys?.length ? (
                    <div className="space-y-3">
                      {apiKeys.map((key: any) => (
                        <div key={key.id} className="p-3 bg-gray-700/50 rounded-lg flex items-center justify-between">
                          <div>
                            <p className="text-white font-medium">{key.name}</p>
                            <code className="text-gray-400 text-sm">{key.keyPrefix}...</code>
                          </div>
                          <Badge className={key.isActive ? "bg-green-500/20 text-green-400" : "bg-gray-500/20 text-gray-400"}>
                            {key.isActive ? "Active" : "Revoked"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Code className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                      <p className="text-gray-400 text-sm">No API keys yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card className="bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Webhooks</CardTitle>
                      <CardDescription className="text-gray-400">
                        Get notified of events in real-time
                      </CardDescription>
                    </div>
                    <Button onClick={() => setShowCreateWebhook(true)} size="sm" className="bg-[#e05841] hover:bg-[#c94a35]">
                      <Plus className="w-4 h-4 mr-2" />Add Webhook
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {webhooks?.length ? (
                    <div className="space-y-3">
                      {webhooks.map((webhook: any) => (
                        <div key={webhook.id} className="p-3 bg-gray-700/50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <code className="text-gray-300 text-sm truncate max-w-[200px]">{webhook.url}</code>
                            <Badge className={webhook.isActive ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}>
                              {webhook.isActive ? "Active" : "Failed"}
                            </Badge>
                          </div>
                          <div className="flex gap-1">
                            {webhook.events?.map((event: string) => (
                              <Badge key={event} variant="outline" className="text-xs border-gray-600 text-gray-400">
                                {event}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Webhook className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                      <p className="text-gray-400 text-sm">No webhooks configured</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card className="lg:col-span-2 bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">API Documentation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-700/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">GET /api/affiliate/stats</h4>
                      <p className="text-gray-400 text-sm">Fetch your affiliate statistics and earnings</p>
                    </div>
                    <div className="p-4 bg-gray-700/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">GET /api/affiliate/referrals</h4>
                      <p className="text-gray-400 text-sm">List all your referrals with details</p>
                    </div>
                    <div className="p-4 bg-gray-700/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">GET /api/affiliate/commissions</h4>
                      <p className="text-gray-400 text-sm">View commission history and pending payments</p>
                    </div>
                    <div className="p-4 bg-gray-700/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">POST /api/affiliate/links</h4>
                      <p className="text-gray-400 text-sm">Create new tracking links programmatically</p>
                    </div>
                  </div>
                  <Button variant="outline" className="mt-4 border-gray-600 text-gray-300">
                    <FileText className="w-4 h-4 mr-2" />View Full Documentation
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      
      <Dialog open={showCreateLink} onOpenChange={setShowCreateLink}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Create Referral Link</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-300">Link Name</Label>
              <Input
                placeholder="e.g., Instagram Bio"
                value={newLink.name}
                onChange={(e) => setNewLink({ ...newLink, name: e.target.value })}
                className="bg-gray-700 border-gray-600 text-white"
              />
            </div>
            <div>
              <Label className="text-gray-300">Destination URL</Label>
              <Input
                placeholder="https://tequilahighclub.com/premium"
                value={newLink.destinationUrl}
                onChange={(e) => setNewLink({ ...newLink, destinationUrl: e.target.value })}
                className="bg-gray-700 border-gray-600 text-white"
              />
            </div>
            <Button 
              className="w-full bg-[#e05841] hover:bg-[#c94a35]"
              onClick={() => createLinkMutation.mutate(newLink)}
              disabled={createLinkMutation.isPending}
            >
              Create Link
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showCreatePromo} onOpenChange={setShowCreatePromo}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Create Promo Code</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-300">Promo Code</Label>
              <Input
                placeholder="e.g., JOHN20"
                value={newPromo.code}
                onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                className="bg-gray-700 border-gray-600 text-white uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Discount Type</Label>
                <Select 
                  value={newPromo.discountType}
                  onValueChange={(v) => setNewPromo({ ...newPromo, discountType: v })}
                >
                  <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage</SelectItem>
                    <SelectItem value="fixed">Fixed Amount</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">
                  {newPromo.discountType === 'percentage' ? 'Discount %' : 'Amount ($)'}
                </Label>
                <Input
                  type="number"
                  value={newPromo.discountValue}
                  onChange={(e) => setNewPromo({ ...newPromo, discountValue: parseInt(e.target.value) })}
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>
            </div>
            <div>
              <Label className="text-gray-300">Max Uses (optional)</Label>
              <Input
                type="number"
                placeholder="Unlimited"
                value={newPromo.maxUses || ""}
                onChange={(e) => setNewPromo({ ...newPromo, maxUses: parseInt(e.target.value) || 0 })}
                className="bg-gray-700 border-gray-600 text-white"
              />
            </div>
            <Button 
              className="w-full bg-[#e05841] hover:bg-[#c94a35]"
              onClick={() => createPromoMutation.mutate(newPromo)}
              disabled={createPromoMutation.isPending}
            >
              Create Promo Code
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showCreateWebhook} onOpenChange={setShowCreateWebhook}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Add Webhook</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-300">Webhook URL</Label>
              <Input
                placeholder="https://your-server.com/webhook"
                value={newWebhook.url}
                onChange={(e) => setNewWebhook({ ...newWebhook, url: e.target.value })}
                className="bg-gray-700 border-gray-600 text-white"
              />
            </div>
            <div>
              <Label className="text-gray-300">Events</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {['click', 'conversion', 'commission', 'payout'].map((event) => (
                  <Badge
                    key={event}
                    className={`cursor-pointer ${
                      newWebhook.events.includes(event)
                        ? 'bg-[#e05841] text-white'
                        : 'bg-gray-700 text-gray-400'
                    }`}
                    onClick={() => {
                      const events = newWebhook.events.includes(event)
                        ? newWebhook.events.filter(e => e !== event)
                        : [...newWebhook.events, event];
                      setNewWebhook({ ...newWebhook, events });
                    }}
                  >
                    {event}
                  </Badge>
                ))}
              </div>
            </div>
            <Button 
              className="w-full bg-[#e05841] hover:bg-[#c94a35]"
              onClick={() => createWebhookMutation.mutate(newWebhook)}
              disabled={createWebhookMutation.isPending}
            >
              Add Webhook
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showDispute} onOpenChange={setShowDispute}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Submit Dispute</DialogTitle>
            <DialogDescription className="text-gray-400">
              Report an issue with your commissions or payouts
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-300">Issue Type</Label>
              <Select 
                value={disputeForm.type}
                onValueChange={(v) => setDisputeForm({ ...disputeForm, type: v })}
              >
                <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                  <SelectValue placeholder="Select issue type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="missing_commission">Missing Commission</SelectItem>
                  <SelectItem value="incorrect_amount">Incorrect Amount</SelectItem>
                  <SelectItem value="delayed_payout">Delayed Payout</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-gray-300">Description</Label>
              <Textarea
                placeholder="Describe the issue in detail..."
                value={disputeForm.description}
                onChange={(e) => setDisputeForm({ ...disputeForm, description: e.target.value })}
                className="bg-gray-700 border-gray-600 text-white min-h-[100px]"
              />
            </div>
            <Button 
              className="w-full bg-[#e05841] hover:bg-[#c94a35]"
              onClick={() => submitDisputeMutation.mutate(disputeForm)}
              disabled={submitDisputeMutation.isPending}
            >
              Submit Dispute
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
