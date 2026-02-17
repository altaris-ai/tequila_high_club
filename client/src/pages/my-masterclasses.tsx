import MobileLayout from "@/components/mobile-layout";
import { Play, Clock, CheckCircle, Lock, Sparkles, Crown } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { useAppUser } from "@/hooks/use-app-user";
import tequilaTerroir from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";

interface Masterclass {
  id: number;
  title: string;
  instructor: string;
  duration: string;
  description: string | null;
  imageUrl: string | null;
  tier: string;
  category: string | null;
  isNew: boolean;
}

interface MasterclassProgress {
  id?: number;
  masterclassId: number;
  progress: number;
  completedAt: string | null;
}

export default function MyMasterclasses() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<'my' | 'library'>('library');
  const { user } = useAppUser();

  const { data: allMasterclasses = [], isLoading, isError, refetch } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });

  const { data: allProgress = [] } = useQuery<MasterclassProgress[]>({
    queryKey: ["/api/masterclasses/progress/all"],
    queryFn: async () => {
      const res = await fetch("/api/masterclasses/progress/all", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!user,
  });

  const getProgress = (masterclassId: number) => {
    const p = allProgress.find((p: any) => p.masterclassId === masterclassId);
    return p ? p.progress : 0;
  };

  const isCompleted = (masterclassId: number) => {
    const p = allProgress.find((p: any) => p.masterclassId === masterclassId);
    return p?.completedAt != null;
  };

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={4} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'free': return 'bg-green-100 text-green-800';
      case 'premium': return 'bg-amber-100 text-amber-800';
      case 'pro': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'free': return null;
      case 'premium': return <Sparkles className="w-3 h-3" />;
      case 'pro': return <Crown className="w-3 h-3" />;
      default: return null;
    }
  };

  const newReleases = allMasterclasses.filter(m => m.isNew);
  const regularClasses = allMasterclasses.filter(m => !m.isNew);

  const renderMasterclassCard = (masterclass: Masterclass, showNew = false) => (
    <div key={masterclass.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="relative">
        <img 
          src={masterclass.imageUrl || tequilaTerroir}
          alt={masterclass.title}
          className="w-full h-32 object-cover"
        />
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <Play className="w-8 h-8 text-white" />
        </div>
        {showNew && masterclass.isNew && (
          <div className="absolute top-2 left-2 bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded">
            NEW
          </div>
        )}
      </div>
      
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">{masterclass.title}</h3>
            <p className="text-gray-600 text-sm">with {masterclass.instructor}</p>
          </div>
          <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${getTierColor(masterclass.tier)}`}>
            {getTierIcon(masterclass.tier)}
            {masterclass.tier === 'free' ? 'Free' : masterclass.tier.charAt(0).toUpperCase() + masterclass.tier.slice(1)}
          </span>
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <span className="text-gray-500 text-sm">{masterclass.duration}</span>
          {masterclass.category && (
            <span className="text-xs text-gray-500 capitalize">{masterclass.category}</span>
          )}
        </div>

        {user && getProgress(masterclass.id) > 0 && (
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500">
                {isCompleted(masterclass.id) ? (
                  <span className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="w-3 h-3" /> Completed
                  </span>
                ) : (
                  `${getProgress(masterclass.id)}% complete`
                )}
              </span>
            </div>
            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${isCompleted(masterclass.id) ? 'bg-green-500' : 'bg-brand-red'}`}
                style={{ width: `${getProgress(masterclass.id)}%` }}
              />
            </div>
          </div>
        )}
        
        <button 
          onClick={() => setLocation(`/masterclass/${masterclass.id}`)}
          className="w-full bg-brand-red hover:bg-brand-red-dark text-white rounded-lg py-2 font-medium transition-colors"
        >
          {isCompleted(masterclass.id) ? 'Watch Again' : getProgress(masterclass.id) > 0 ? 'Continue' : 'Start Learning'}
        </button>
      </div>
    </div>
  );

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        <section className="bg-white sticky top-0 z-10 shadow-sm">
          <div className="px-4 pt-6 pb-2">
            <h1 className="text-xl font-bold text-gray-900">Masterclasses</h1>
          </div>
          
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('my')}
              className={`flex-1 py-3 px-4 text-sm font-medium transition-colors relative ${
                activeTab === 'my' ? 'text-brand-red' : 'text-gray-500'
              }`}
            >
              MY MASTERCLASS
              {activeTab === 'my' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`flex-1 py-3 px-4 text-sm font-medium transition-colors relative ${
                activeTab === 'library' ? 'text-brand-red' : 'text-gray-500'
              }`}
            >
              MASTERCLASS LIBRARY
              {activeTab === 'library' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red" />
              )}
            </button>
          </div>
        </section>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
          </div>
        ) : activeTab === 'my' ? (
          <>
            <section className="bg-white px-4 py-4 border-b border-gray-100">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{allMasterclasses.length}</div>
                  <div className="text-xs text-gray-500">Available</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{allMasterclasses.filter(m => m.tier === 'free').length}</div>
                  <div className="text-xs text-gray-500">Free</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{allMasterclasses.filter(m => m.tier !== 'free').length}</div>
                  <div className="text-xs text-gray-500">Premium</div>
                </div>
              </div>
            </section>

            <section className="px-4 py-4">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Start Learning</h2>
              <div className="space-y-4">
                {allMasterclasses.map((masterclass) => renderMasterclassCard(masterclass))}
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="bg-gradient-to-r from-brand-red to-red-600 px-4 py-6 text-white">
              <h2 className="text-lg font-bold mb-2">Unlock Premium Content</h2>
              <p className="text-sm opacity-90 mb-4">Access exclusive masterclasses with a premium membership</p>
              <Link href="/membership">
                <button className="bg-white text-brand-red px-4 py-2 rounded-lg font-medium text-sm">
                  View Plans
                </button>
              </Link>
            </section>

            {newReleases.length > 0 && (
              <section className="px-4 py-4">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-yellow-500" />
                  New Releases
                </h2>
                <div className="space-y-4">
                  {newReleases.map((masterclass) => renderMasterclassCard(masterclass, true))}
                </div>
              </section>
            )}

            <section className="px-4 py-4">
              <h2 className="text-lg font-bold text-gray-900 mb-4">All Masterclasses</h2>
              <div className="space-y-4">
                {regularClasses.map((masterclass) => renderMasterclassCard(masterclass))}
              </div>
            </section>
          </>
        )}
      </main>
    </MobileLayout>
  );
}
