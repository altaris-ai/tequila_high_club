import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, Users, Target, 
  AlertTriangle, Zap, Globe, MapPin
} from "lucide-react";

const ltvData = [
  { segment: 'Enthusiast', avgLtv: 0, users: 28500, churnRate: 45 },
  { segment: 'Premium', avgLtv: 89, users: 6200, churnRate: 18 },
  { segment: 'Aficionado', avgLtv: 290, users: 2800, churnRate: 12 },
  { segment: 'Collector', avgLtv: 890, users: 700, churnRate: 5 },
];

const cohortRetention = [
  { cohort: 'Jan 2025', m1: 100, m2: 68, m3: 52, m4: 44, m5: 38, m6: 35 },
  { cohort: 'Feb 2025', m1: 100, m2: 72, m3: 58, m4: 48, m5: 42, m6: null },
  { cohort: 'Mar 2025', m1: 100, m2: 75, m3: 62, m4: 54, m5: null, m6: null },
  { cohort: 'Apr 2025', m1: 100, m2: 71, m3: 59, m4: null, m5: null, m6: null },
  { cohort: 'May 2025', m1: 100, m2: 74, m3: null, m4: null, m5: null, m6: null },
  { cohort: 'Jun 2025', m1: 100, m2: null, m3: null, m4: null, m5: null, m6: null },
];

const conversionFunnel = [
  { stage: 'App Install', value: 100000, rate: 100 },
  { stage: 'Registration', value: 38200, rate: 38.2 },
  { stage: 'First Scan', value: 28650, rate: 75 },
  { stage: 'First Rating', value: 19100, rate: 66.7 },
  { stage: 'Premium Trial', value: 5730, rate: 30 },
  { stage: 'Paid Conversion', value: 3438, rate: 60 },
];

const churnPrediction = [
  { userId: 1234, username: '@likely_churner', riskScore: 92, lastActive: '14 days ago', reason: 'No activity, subscription expiring' },
  { userId: 5678, username: '@disengaged_user', riskScore: 78, lastActive: '7 days ago', reason: 'Declining engagement, no scans' },
  { userId: 9012, username: '@unhappy_premium', riskScore: 65, lastActive: '3 days ago', reason: 'Multiple support tickets' },
  { userId: 3456, username: '@casual_browser', riskScore: 58, lastActive: '5 days ago', reason: 'Low feature usage' },
];

const geoMetrics = [
  { region: 'California, USA', users: 8420, revenue: 142000, growth: 24 },
  { region: 'Texas, USA', users: 5230, revenue: 89000, growth: 18 },
  { region: 'Mexico City, MX', users: 4180, revenue: 52000, growth: 45 },
  { region: 'Florida, USA', users: 3890, revenue: 68000, growth: 15 },
  { region: 'New York, USA', users: 3540, revenue: 78000, growth: 12 },
  { region: 'Jalisco, MX', users: 2890, revenue: 34000, growth: 52 },
];

const revenueProjection = [
  { month: 'Feb', actual: null, projected: 335000 },
  { month: 'Mar', actual: null, projected: 368000 },
  { month: 'Apr', actual: null, projected: 405000 },
  { month: 'May', actual: null, projected: 445000 },
  { month: 'Jun', actual: null, projected: 490000 },
];

const historicalRevenue = [
  { month: 'Aug', actual: 127000, projected: null },
  { month: 'Sep', actual: 153000, projected: null },
  { month: 'Oct', actual: 186000, projected: null },
  { month: 'Nov', actual: 228000, projected: null },
  { month: 'Dec', actual: 273000, projected: null },
  { month: 'Jan', actual: 312000, projected: null },
];

export function BusinessIntelligence() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Target className="w-6 h-6 text-[#e05841]" />
          Business Intelligence
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg. Customer LTV</p>
                <p className="text-2xl font-bold">$127</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4 mr-1" />
              +12% vs last quarter
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Monthly Churn Rate</p>
                <p className="text-2xl font-bold">4.2%</p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <Users className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm text-green-600">
              <TrendingDown className="w-4 h-4 mr-1" />
              -0.8% vs last month
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Trial Conversion</p>
                <p className="text-2xl font-bold">60%</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4 mr-1" />
              +5% vs last month
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">At-Risk Users</p>
                <p className="text-2xl font-bold">847</p>
              </div>
              <div className="p-3 bg-red-100 rounded-full">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
            <p className="mt-2 text-sm text-gray-500">Predicted to churn in 30 days</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="ltv" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="ltv">Customer LTV</TabsTrigger>
          <TabsTrigger value="funnel">Conversion Funnel</TabsTrigger>
          <TabsTrigger value="churn">Churn Prediction</TabsTrigger>
          <TabsTrigger value="geo">Geographic</TabsTrigger>
        </TabsList>

        <TabsContent value="ltv" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>LTV by Subscription Tier</CardTitle>
                <CardDescription>Average lifetime value per segment</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Segment</TableHead>
                      <TableHead>Avg LTV</TableHead>
                      <TableHead>Users</TableHead>
                      <TableHead>Churn</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ltvData.map((segment) => (
                      <TableRow key={segment.segment}>
                        <TableCell className="font-medium">{segment.segment}</TableCell>
                        <TableCell className="text-green-600 font-bold">
                          ${segment.avgLtv}
                        </TableCell>
                        <TableCell>{segment.users.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge className={
                            segment.churnRate < 10 ? 'bg-green-100 text-green-700' :
                            segment.churnRate < 20 ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }>
                            {segment.churnRate}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue Projection</CardTitle>
                <CardDescription>Historical and projected monthly revenue</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={[...historicalRevenue, ...revenueProjection]}>
                    <defs>
                      <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorProjected" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => `$${(v/1000)}k`} />
                    <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                    <Area type="monotone" dataKey="actual" stroke="#22c55e" fill="url(#colorActual)" name="Actual" />
                    <Area type="monotone" dataKey="projected" stroke="#8b5cf6" strokeDasharray="5 5" fill="url(#colorProjected)" name="Projected" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Cohort Retention Analysis</CardTitle>
              <CardDescription>Monthly retention by signup cohort</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cohort</TableHead>
                    <TableHead>Month 1</TableHead>
                    <TableHead>Month 2</TableHead>
                    <TableHead>Month 3</TableHead>
                    <TableHead>Month 4</TableHead>
                    <TableHead>Month 5</TableHead>
                    <TableHead>Month 6</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cohortRetention.map((cohort) => (
                    <TableRow key={cohort.cohort}>
                      <TableCell className="font-medium">{cohort.cohort}</TableCell>
                      {[cohort.m1, cohort.m2, cohort.m3, cohort.m4, cohort.m5, cohort.m6].map((val, i) => (
                        <TableCell key={i}>
                          {val !== null ? (
                            <span className={
                              val >= 50 ? 'text-green-600 font-medium' :
                              val >= 30 ? 'text-yellow-600' :
                              'text-red-600'
                            }>
                              {val}%
                            </span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="funnel" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Conversion Funnel</CardTitle>
              <CardDescription>From app install to paid subscription</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {conversionFunnel.map((stage, index) => (
                  <div key={stage.stage} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{stage.stage}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-gray-500">{stage.value.toLocaleString()} users</span>
                        {index > 0 && (
                          <Badge className="bg-blue-100 text-blue-700">
                            {stage.rate}% conversion
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Progress value={stage.value / 1000} className="h-3" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="churn" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                Churn Risk Prediction
              </CardTitle>
              <CardDescription>Users predicted to churn within 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Risk Score</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Primary Reason</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {churnPrediction.map((user) => (
                    <TableRow key={user.userId}>
                      <TableCell className="font-medium">{user.username}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={user.riskScore} className="w-20 h-2" />
                          <span className={
                            user.riskScore >= 80 ? 'text-red-600 font-bold' :
                            user.riskScore >= 60 ? 'text-orange-600' :
                            'text-yellow-600'
                          }>
                            {user.riskScore}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-500">{user.lastActive}</TableCell>
                      <TableCell className="text-gray-600 text-sm">{user.reason}</TableCell>
                      <TableCell>
                        <Badge className="bg-[#e05841] text-white cursor-pointer hover:bg-[#c94a36]">
                          Reach Out
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="geo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#e05841]" />
                Geographic Performance
              </CardTitle>
              <CardDescription>User distribution and revenue by region</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Region</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Growth</TableHead>
                    <TableHead>Revenue/User</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {geoMetrics.map((region) => (
                    <TableRow key={region.region}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">{region.region}</span>
                        </div>
                      </TableCell>
                      <TableCell>{region.users.toLocaleString()}</TableCell>
                      <TableCell className="text-green-600 font-medium">
                        ${region.revenue.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center text-green-600">
                          <TrendingUp className="w-4 h-4 mr-1" />
                          +{region.growth}%
                        </div>
                      </TableCell>
                      <TableCell>
                        ${(region.revenue / region.users).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
