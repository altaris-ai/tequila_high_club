import MobileLayout from "@/components/mobile-layout";
import { useQuery } from "@tanstack/react-query";
import { useAppUser } from "@/hooks/use-app-user";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { ArrowLeft, Wine, Flame, Leaf, Sun, Sparkles, Star, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

interface TasteProfile {
  id: number;
  userId: number;
  agaveForward: number;
  oak: number;
  vanilla: number;
  citrus: number;
  pepper: number;
  caramel: number;
  chocolate: number;
  earthy: number;
  floral: number;
  herbal: number;
  preferredTypes: string[];
  totalRatings: number;
  totalScans: number;
}

const flavorProfiles = [
  { key: 'agaveForward', label: 'Agave Forward', icon: Leaf, color: 'bg-green-500' },
  { key: 'oak', label: 'Oak & Wood', icon: Flame, color: 'bg-amber-700' },
  { key: 'vanilla', label: 'Vanilla', icon: Sparkles, color: 'bg-yellow-200' },
  { key: 'citrus', label: 'Citrus', icon: Sun, color: 'bg-orange-400' },
  { key: 'pepper', label: 'Pepper & Spice', icon: Flame, color: 'bg-red-500' },
  { key: 'caramel', label: 'Caramel', icon: Wine, color: 'bg-amber-500' },
  { key: 'chocolate', label: 'Chocolate', icon: Wine, color: 'bg-amber-900' },
  { key: 'earthy', label: 'Earthy & Mineral', icon: Leaf, color: 'bg-stone-600' },
  { key: 'floral', label: 'Floral', icon: Sparkles, color: 'bg-pink-400' },
  { key: 'herbal', label: 'Herbal', icon: Leaf, color: 'bg-emerald-500' },
];

function FlavorBar({ label, value, icon: Icon, color }: { label: string; value: number; icon: any; color: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className={`w-8 h-8 rounded-full ${color} flex items-center justify-center`}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1">
        <div className="flex justify-between mb-1">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span className="text-sm text-muted-foreground">{value}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <motion.div 
            className={`h-full ${color}`}
            initial={{ width: 0 }}
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.8, delay: 0.1 }}
          />
        </div>
      </div>
    </div>
  );
}

export default function TasteProfile() {
  const { userId } = useAppUser();
  
  const { data: profile, isLoading, isError, refetch } = useQuery<TasteProfile>({
    queryKey: [`/api/taste-profile/${userId}`],
    enabled: !!userId,
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="detail" count={1} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  const hasProfile = profile && profile.totalRatings > 0;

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
            <h1 className="text-lg font-semibold">My Taste Profile</h1>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-[#e1573f] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !hasProfile ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                <Wine className="w-10 h-10 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-bold mb-2">Build Your Taste Profile</h2>
              <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                Rate tequilas and scan bottles to discover your flavor preferences. The more you interact, the better your personalized recommendations!
              </p>
              <Link href="/scan">
                <button className="px-6 py-3 bg-[#e1573f] text-white rounded-full font-medium">
                  Start Scanning
                </button>
              </Link>
            </div>
          ) : (
            <>
              <div className="bg-gradient-to-r from-[#e1573f]/10 to-[#e1573f]/5 rounded-2xl p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-[#e1573f]/20 flex items-center justify-center">
                    <Star className="w-8 h-8 text-[#e1573f]" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Your Tequila DNA</h2>
                    <p className="text-sm text-muted-foreground">
                      Based on {profile.totalRatings} ratings & {profile.totalScans} scans
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-2xl p-4 shadow-sm">
                <h3 className="text-lg font-semibold mb-4">Flavor Preferences</h3>
                {flavorProfiles.map((flavor) => (
                  <FlavorBar
                    key={flavor.key}
                    label={flavor.label}
                    value={profile[flavor.key as keyof TasteProfile] as number || 50}
                    icon={flavor.icon}
                    color={flavor.color}
                  />
                ))}
              </div>

              {profile.preferredTypes && profile.preferredTypes.length > 0 && (
                <div className="bg-card rounded-2xl p-4 shadow-sm">
                  <h3 className="text-lg font-semibold mb-3">Preferred Types</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.preferredTypes.map((type) => (
                      <span 
                        key={type}
                        className="px-4 py-2 bg-[#e1573f]/10 text-[#e1573f] rounded-full text-sm font-medium"
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <Link href="/">
                <div className="bg-card rounded-2xl p-4 shadow-sm flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Tequilas You'll Love</h3>
                    <p className="text-sm text-muted-foreground">Personalized recommendations</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </Link>
            </>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
