import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  LayoutDashboard, Users, Building2, CreditCard, Megaphone, 
  Wine, TrendingUp, Settings, ChevronRight, Search, Filter,
  DollarSign, ShoppingCart, Eye, Plus, Edit, Trash2, Check, X,
  BarChart3, PieChart, Activity, Calendar, MapPin, Star,
  ArrowUp, ArrowDown, RefreshCw, Download, MoreVertical
} from "lucide-react";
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
import { queryClient, apiRequest } from "@/lib/queryClient";

interface AdminStats {
  totalUsers: number;
  newUsersToday: number;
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
  status: string;
  createdAt: string;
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

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [userSearch, setUserSearch] = useState("");
  const [userTierFilter, setUserTierFilter] = useState("");
  const [venueStatusFilter, setVenueStatusFilter] = useState("");
  const [transactionStatusFilter, setTransactionStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddPlacementDialog, setShowAddPlacementDialog] = useState(false);
  const [showAddBookingDialog, setShowAddBookingDialog] = useState(false);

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
    enabled: activeTab === "content",
  });

  const { data: brandsData } = useQuery<any[]>({
    queryKey: ["/api/brands"],
    enabled: activeTab === "content",
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const StatCard = ({ title, value, change, icon: Icon, color }: { title: string; value: string | number; change?: number; icon: any; color: string }) => (
    <Card className="bg-white border border-gray-100">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {change !== undefined && (
              <div className={`flex items-center gap-1 mt-1 text-sm ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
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
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-64 bg-white border-r border-gray-200 p-4 fixed h-full">
        <div className="flex items-center gap-3 mb-8 px-4">
          <div className="w-10 h-10 bg-[#e05841] rounded-xl flex items-center justify-center">
            <Wine className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900">THC Admin</h1>
            <p className="text-xs text-gray-500">Management Portal</p>
          </div>
        </div>

        <nav className="space-y-1">
          <NavItem id="overview" label="Overview" icon={LayoutDashboard} />
          <NavItem id="users" label="Users" icon={Users} />
          <NavItem id="venues" label="Venues" icon={Building2} />
          <NavItem id="transactions" label="Transactions" icon={CreditCard} />
          <NavItem id="advertising" label="Advertising" icon={Megaphone} />
          <NavItem id="content" label="Content" icon={Wine} />
          <NavItem id="analytics" label="Analytics" icon={TrendingUp} />
          <NavItem id="settings" label="Settings" icon={Settings} />
        </nav>
      </aside>

      <main className="flex-1 ml-64 p-8">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
                <p className="text-gray-500">Welcome back! Here's what's happening.</p>
              </div>
              <Button variant="outline" className="gap-2">
                <RefreshCw className="w-4 h-4" />
                Refresh
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard 
                title="Total Users" 
                value={formatNumber(stats?.totalUsers || 0)} 
                change={12.5}
                icon={Users} 
                color="bg-blue-500" 
              />
              <StatCard 
                title="Active Venues" 
                value={stats?.activeVenues || 0} 
                change={8.2}
                icon={Building2} 
                color="bg-green-500" 
              />
              <StatCard 
                title="Monthly Revenue" 
                value={formatCurrency(stats?.monthlyRevenue || 0)} 
                change={23.1}
                icon={DollarSign} 
                color="bg-[#e05841]" 
              />
              <StatCard 
                title="Transactions" 
                value={formatNumber(stats?.totalTransactions || 0)} 
                change={15.3}
                icon={ShoppingCart} 
                color="bg-purple-500" 
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Card className="bg-white">
                <CardHeader>
                  <CardTitle className="text-lg">Content Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total Tequilas</span>
                    <span className="font-semibold">{formatNumber(stats?.totalTequilas || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total Brands</span>
                    <span className="font-semibold">{formatNumber(stats?.totalBrands || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total Venues</span>
                    <span className="font-semibold">{stats?.totalVenues || 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white">
                <CardHeader>
                  <CardTitle className="text-lg">Revenue Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Shot Revenue</span>
                    <span className="font-semibold">{formatCurrency(stats?.totalRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Ad Revenue</span>
                    <span className="font-semibold">{formatCurrency(stats?.totalAdRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Pending Transactions</span>
                    <span className="font-semibold">{stats?.pendingTransactions || 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white">
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button className="w-full justify-start gap-2" variant="outline" onClick={() => setActiveTab("venues")}>
                    <Plus className="w-4 h-4" /> Add New Venue
                  </Button>
                  <Button className="w-full justify-start gap-2" variant="outline" onClick={() => setActiveTab("advertising")}>
                    <Megaphone className="w-4 h-4" /> Create Ad Placement
                  </Button>
                  <Button className="w-full justify-start gap-2" variant="outline" onClick={() => setActiveTab("content")}>
                    <Wine className="w-4 h-4" /> Add Tequila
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
                <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
                <p className="text-gray-500">Manage all registered users</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]">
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
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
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

        {activeTab === "venues" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Venue Management</h2>
                <p className="text-gray-500">Manage partner venues and payouts</p>
              </div>
              <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]">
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

        {activeTab === "transactions" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Transactions</h2>
                <p className="text-gray-500">All shot purchases and redemptions</p>
              </div>
              <Button variant="outline" className="gap-2">
                <Download className="w-4 h-4" /> Export
              </Button>
            </div>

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
          </div>
        )}

        {activeTab === "advertising" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Advertising Management</h2>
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

        {activeTab === "content" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Content Management</h2>
                <p className="text-gray-500">Manage tequilas, brands, and masterclasses</p>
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
                      <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]">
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
                                <Button variant="ghost" size="sm">
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="sm" className="text-red-500">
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
                      <Button className="gap-2 bg-[#e05841] hover:bg-[#c94a36]">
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
                                <Button variant="ghost" size="sm">
                                  <Edit className="w-4 h-4" />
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

        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Analytics</h2>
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
                  <div className="h-64 flex items-center justify-center text-gray-400">
                    Chart placeholder - User growth over time
                  </div>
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
                  <div className="h-64 flex items-center justify-center text-gray-400">
                    Chart placeholder - Free vs Premium vs Pro
                  </div>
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
                  <div className="h-64 flex items-center justify-center text-gray-400">
                    Chart placeholder - Daily revenue trend
                  </div>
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
                    Chart placeholder - Venue performance
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
              <p className="text-gray-500">Configure admin dashboard settings</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Platform Commission Rate</p>
                    <p className="text-sm text-gray-500">Percentage taken from each shot sale</p>
                  </div>
                  <Badge variant="outline" className="text-lg">30%</Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Shot Expiry Period</p>
                    <p className="text-sm text-gray-500">Days until unredeemed shots expire</p>
                  </div>
                  <Badge variant="outline" className="text-lg">90 days</Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Payout Schedule</p>
                    <p className="text-sm text-gray-500">Frequency of venue payouts</p>
                  </div>
                  <Badge variant="outline" className="text-lg">Weekly</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
