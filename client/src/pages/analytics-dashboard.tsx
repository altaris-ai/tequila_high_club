import MobileLayout from "@/components/mobile-layout";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { ArrowLeft, BarChart3, Users, Scan, Star, TrendingUp, Activity, Wine } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

interface AnalyticsDashboard {
  totalScans: number;
  totalRatings: number;
  totalUsers: number;
  activeUsers24h: number;
  topTequilasByScans: { tequilaId: number; name: string; scanCount: number }[];
  topBrandsByEngagement: { brandId: number; name: string; engagementCount: number }[];
  recentEvents: { id: number; eventType: string; createdAt: string }[];
}

function StatCard({ icon: Icon, label, value, trend }: { icon: any; label: string; value: string | number; trend?: string }) {
  return (
    <motion.div 
      className="bg-card rounded-xl p-4 shadow-sm"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-[#e1573f]/10 flex items-center justify-center">
          <Icon className="w-5 h-5 text-[#e1573f]" />
        </div>
        {trend && (
          <span className="ml-auto text-xs font-medium text-green-500 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            {trend}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </motion.div>
  );
}

function LeaderboardItem({ rank, name, count, href }: { rank: number; name: string; count: number; href: string }) {
  return (
    <Link href={href}>
      <div className="flex items-center gap-3 py-3 border-b border-border last:border-0 hover:bg-muted/50 -mx-2 px-2 rounded-lg transition-colors">
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
          rank === 1 ? 'bg-yellow-400 text-yellow-900' :
          rank === 2 ? 'bg-gray-300 text-gray-700' :
          rank === 3 ? 'bg-amber-600 text-amber-100' :
          'bg-muted text-muted-foreground'
        }`}>
          {rank}
        </div>
        <span className="flex-1 font-medium truncate">{name}</span>
        <span className="text-sm text-muted-foreground">{count.toLocaleString()}</span>
      </div>
    </Link>
  );
}

export default function AnalyticsDashboard() {
  const { data: analytics, isLoading, isError, refetch } = useQuery<AnalyticsDashboard>({
    queryKey: ['/api/analytics/dashboard'],
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={4} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  return (
    <MobileLayout>
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
          <div className="flex items-center gap-3 p-4">
            <Link href="/profile">
              <button className="p-2 -ml-2 rounded-full hover:bg-muted">
                <ArrowLeft className="w-5 h-5" />
              </button>
            </Link>
            <h1 className="text-lg font-semibold">Analytics Dashboard</h1>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-[#e1573f] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : analytics ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <StatCard 
                  icon={Scan} 
                  label="Total Scans" 
                  value={analytics.totalScans.toLocaleString()} 
                  trend="+12%"
                />
                <StatCard 
                  icon={Star} 
                  label="Total Ratings" 
                  value={analytics.totalRatings.toLocaleString()}
                  trend="+8%"
                />
                <StatCard 
                  icon={Users} 
                  label="Total Users" 
                  value={analytics.totalUsers.toLocaleString()}
                  trend="+23%"
                />
                <StatCard 
                  icon={Activity} 
                  label="Active (24h)" 
                  value={analytics.activeUsers24h.toLocaleString()}
                />
              </div>

              {analytics.topTequilasByScans.length > 0 && (
                <div className="bg-card rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <Wine className="w-5 h-5 text-[#e1573f]" />
                    <h3 className="text-lg font-semibold">Top Scanned Tequilas</h3>
                  </div>
                  {analytics.topTequilasByScans.slice(0, 5).map((item, index) => (
                    <LeaderboardItem
                      key={item.tequilaId}
                      rank={index + 1}
                      name={item.name}
                      count={item.scanCount}
                      href={`/tequila/${item.tequilaId}`}
                    />
                  ))}
                </div>
              )}

              {analytics.topBrandsByEngagement.length > 0 && (
                <div className="bg-card rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="w-5 h-5 text-[#e1573f]" />
                    <h3 className="text-lg font-semibold">Top Brands by Engagement</h3>
                  </div>
                  {analytics.topBrandsByEngagement.slice(0, 5).map((item, index) => (
                    <LeaderboardItem
                      key={item.brandId}
                      rank={index + 1}
                      name={item.name}
                      count={item.engagementCount}
                      href={`/brand/${item.brandId}`}
                    />
                  ))}
                </div>
              )}

              {analytics.recentEvents.length > 0 && (
                <div className="bg-card rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="w-5 h-5 text-[#e1573f]" />
                    <h3 className="text-lg font-semibold">Recent Activity</h3>
                  </div>
                  <div className="space-y-2">
                    {analytics.recentEvents.slice(0, 10).map((event) => (
                      <div key={event.id} className="flex items-center gap-3 py-2 text-sm">
                        <div className={`w-2 h-2 rounded-full ${
                          event.eventType === 'scan' ? 'bg-blue-500' :
                          event.eventType === 'rating' ? 'bg-yellow-500' :
                          'bg-green-500'
                        }`} />
                        <span className="capitalize">{event.eventType}</span>
                        <span className="text-muted-foreground ml-auto">
                          {new Date(event.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analytics.topTequilasByScans.length === 0 && analytics.topBrandsByEngagement.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                    <BarChart3 className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h2 className="text-xl font-bold mb-2">No Data Yet</h2>
                  <p className="text-muted-foreground mb-6">
                    Start scanning and rating tequilas to see analytics!
                  </p>
                  <Link href="/scan">
                    <button className="px-6 py-3 bg-[#e1573f] text-white rounded-full font-medium">
                      Start Scanning
                    </button>
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Unable to load analytics</p>
            </div>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
