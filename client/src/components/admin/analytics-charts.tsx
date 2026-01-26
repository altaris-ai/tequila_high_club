import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { TrendingUp, Users, DollarSign, Activity } from "lucide-react";

const userGrowthData = [
  { month: 'Jul', users: 12500, premium: 1250, active: 8750 },
  { month: 'Aug', users: 15200, premium: 1520, active: 10640 },
  { month: 'Sep', users: 18900, premium: 1890, active: 13230 },
  { month: 'Oct', users: 23400, premium: 2340, active: 16380 },
  { month: 'Nov', users: 28100, premium: 2810, active: 19670 },
  { month: 'Dec', users: 32500, premium: 3250, active: 22750 },
  { month: 'Jan', users: 38200, premium: 3820, active: 26740 },
];

const revenueData = [
  { month: 'Jul', ios: 45000, android: 32000, web: 18000, b2b: 12000 },
  { month: 'Aug', ios: 52000, android: 38000, web: 22000, b2b: 15000 },
  { month: 'Sep', ios: 61000, android: 45000, web: 28000, b2b: 19000 },
  { month: 'Oct', ios: 73000, android: 54000, web: 35000, b2b: 24000 },
  { month: 'Nov', ios: 89000, android: 66000, web: 42000, b2b: 31000 },
  { month: 'Dec', ios: 105000, android: 78000, web: 52000, b2b: 38000 },
  { month: 'Jan', ios: 118000, android: 88000, web: 61000, b2b: 45000 },
];

const subscriptionTiers = [
  { name: 'Enthusiast', value: 28500, color: '#94a3b8' },
  { name: 'Premium', value: 6200, color: '#e05841' },
  { name: 'Aficionado', value: 2800, color: '#f59e0b' },
  { name: 'Collector', value: 700, color: '#8b5cf6' },
];

const retentionData = [
  { week: 'W1', rate: 100 },
  { week: 'W2', rate: 72 },
  { week: 'W3', rate: 58 },
  { week: 'W4', rate: 48 },
  { week: 'W5', rate: 42 },
  { week: 'W6', rate: 38 },
  { week: 'W7', rate: 35 },
  { week: 'W8', rate: 33 },
];

const engagementData = [
  { day: 'Mon', scans: 1240, ratings: 890, posts: 320 },
  { day: 'Tue', scans: 1380, ratings: 920, posts: 280 },
  { day: 'Wed', scans: 1520, ratings: 1050, posts: 410 },
  { day: 'Thu', scans: 1680, ratings: 1180, posts: 390 },
  { day: 'Fri', scans: 2100, ratings: 1420, posts: 520 },
  { day: 'Sat', scans: 2850, ratings: 1890, posts: 680 },
  { day: 'Sun', scans: 2420, ratings: 1650, posts: 540 },
];

export function AnalyticsCharts() {
  const [dateRange, setDateRange] = useState("7d");

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="1y">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="growth" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="growth">User Growth</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="retention">Retention</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
        </TabsList>

        <TabsContent value="growth" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#e05841]" />
                  User Growth Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={userGrowthData}>
                    <defs>
                      <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#e05841" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#e05841" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="users" stroke="#e05841" fillOpacity={1} fill="url(#colorUsers)" name="Total Users" />
                    <Line type="monotone" dataKey="active" stroke="#22c55e" name="Active Users" />
                    <Line type="monotone" dataKey="premium" stroke="#8b5cf6" name="Premium Users" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Subscription Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={subscriptionTiers}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {subscriptionTiers.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                Revenue by Platform
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="ios" fill="#3b82f6" name="iOS (Apple IAP)" />
                  <Bar dataKey="android" fill="#22c55e" name="Android (Google Play)" />
                  <Bar dataKey="web" fill="#8b5cf6" name="Web (Stripe)" />
                  <Bar dataKey="b2b" fill="#f59e0b" name="B2B Revenue" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="retention" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#e05841]" />
                User Retention Curve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={retentionData}>
                  <defs>
                    <linearGradient id="colorRetention" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(value) => `${value}%`} />
                  <Area type="monotone" dataKey="rate" stroke="#22c55e" fillOpacity={1} fill="url(#colorRetention)" name="Retention Rate" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#e05841]" />
                Weekly Engagement Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={engagementData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="scans" fill="#e05841" name="Bottle Scans" />
                  <Bar dataKey="ratings" fill="#3b82f6" name="Ratings" />
                  <Bar dataKey="posts" fill="#22c55e" name="Club Posts" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
