import MobileLayout from "@/components/mobile-layout";
import { Play, Clock, CheckCircle, Lock, Trophy, Sparkles, Crown } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import tequilaTerroir from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";

export default function MyMasterclasses() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<'my' | 'library'>('my');
  
  // Mock user subscription tier (from user context)
  const userTier = 'premium'; // 'free', 'premium', or 'pro'
  
  // Mock user's masterclass progress
  const userMasterclasses = [
    {
      id: 1,
      title: "Tequila Tasting Fundamentals",
      instructor: "Carlos Mendoza",
      duration: "45 min",
      progress: 75,
      status: "in-progress",
      imageUrl: tequilaTerroir,
      tier: "premium"
    },
    {
      id: 2,
      title: "From Agave to Bottle",
      instructor: "Maria Rodriguez",
      duration: "60 min",
      progress: 100,
      status: "completed",
      imageUrl: tequilaTerroir,
      tier: "free"
    }
  ];

  // All masterclasses in the library
  const allMasterclasses = [
    // New releases
    {
      id: 5,
      title: "The Art of Mezcal vs Tequila",
      instructor: "Roberto Hernandez",
      duration: "55 min",
      imageUrl: tequilaTerroir,
      tier: "premium",
      category: "comparison",
      isNew: true,
      progress: 0
    },
    {
      id: 6,
      title: "Celebrity Tequila Brands Exposed",
      instructor: "Sofia Martinez",
      duration: "45 min",
      imageUrl: tequilaTerroir,
      tier: "pro",
      category: "industry",
      isNew: true,
      progress: 0
    },
    // Basics
    {
      id: 7,
      title: "Agave 101: From Plant to Spirit",
      instructor: "Dr. Luis Mendez",
      duration: "40 min",
      imageUrl: tequilaTerroir,
      tier: "free",
      category: "basics",
      progress: 0
    },
    {
      id: 8,
      title: "Reading Tequila Labels Like a Pro",
      instructor: "Ana Garcia",
      duration: "30 min",
      imageUrl: tequilaTerroir,
      tier: "free",
      category: "basics",
      progress: 0
    },
    // Premium content
    {
      id: 3,
      title: "Advanced Tequila Pairing",
      instructor: "Chef Isabella",
      duration: "90 min",
      imageUrl: tequilaTerroir,
      tier: "pro",
      category: "pairing",
      progress: 0
    },
    {
      id: 4,
      title: "Understanding Terroir",
      instructor: "Miguel Santos",
      duration: "75 min",
      imageUrl: tequilaTerroir,
      tier: "premium",
      category: "production",
      progress: 0
    },
    {
      id: 9,
      title: "Investment-Grade Tequilas",
      instructor: "Carlos Camarena",
      duration: "120 min",
      imageUrl: tequilaTerroir,
      tier: "pro",
      category: "collecting",
      progress: 0
    },
    {
      id: 10,
      title: "Distillery Tours: Behind the Scenes",
      instructor: "Various Masters",
      duration: "180 min",
      imageUrl: tequilaTerroir,
      tier: "pro",
      category: "tours",
      progress: 0
    }
  ];

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'free': return 'bg-green-100 text-green-800';
      case 'premium': return 'bg-amber-100 text-amber-800';
      case 'pro': return 'bg-purple-100 text-purple-800';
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

  const canAccessTier = (tier: string) => {
    if (tier === 'free') return true;
    if (tier === 'premium' && (userTier === 'premium' || userTier === 'pro')) return true;
    if (tier === 'pro' && userTier === 'pro') return true;
    return false;
  };

  const getStatusIcon = (status: string, progress: number) => {
    if (status === "completed") return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (progress > 0) return <Play className="w-5 h-5 brand-red" />;
    return <Clock className="w-5 h-5 text-gray-400" />;
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header with Tab Navigation */}
        <section className="bg-white sticky top-0 z-10 shadow-sm">
          <div className="px-4 pt-6 pb-2">
            <h1 className="text-xl font-bold text-gray-900">Masterclasses</h1>
          </div>
          
          {/* Tab Navigation */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('my')}
              className={`flex-1 py-3 px-4 text-sm font-medium transition-colors relative ${
                activeTab === 'my' 
                  ? 'text-brand-red' 
                  : 'text-gray-500'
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
                activeTab === 'library' 
                  ? 'text-brand-red' 
                  : 'text-gray-500'
              }`}
            >
              MASTERCLASS LIBRARY
              {activeTab === 'library' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red" />
              )}
            </button>
          </div>
        </section>

        {/* Tab Content */}
        {activeTab === 'my' ? (
          <>
            {/* My Progress Stats */}
            <section className="bg-white px-4 py-4 border-b border-gray-100">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{userMasterclasses.length}</div>
                  <div className="text-xs text-gray-500">Enrolled</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">1</div>
                  <div className="text-xs text-gray-500">Completed</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">105</div>
                  <div className="text-xs text-gray-500">Min Watched</div>
                </div>
              </div>
            </section>

            {/* My Masterclasses */}
            <section className="px-4 py-4">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Continue Learning</h2>
              
              <div className="space-y-4">
                {userMasterclasses.map((masterclass) => (
                  <div key={masterclass.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <div className="relative">
                      <img 
                        src={masterclass.imageUrl}
                        alt={masterclass.title}
                        className="w-full h-32 object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        {getStatusIcon(masterclass.status, masterclass.progress)}
                      </div>
                      {masterclass.progress > 0 && masterclass.progress < 100 && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black/50">
                          <div className="h-1 bg-gray-600">
                            <div 
                              className="h-full bg-brand-red"
                              style={{ width: `${masterclass.progress}%` }}
                            />
                          </div>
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
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 text-sm">{masterclass.duration}</span>
                        {masterclass.status === "completed" ? (
                          <span className="text-green-600 text-sm font-medium">Completed</span>
                        ) : (
                          <span className="brand-red text-sm font-medium">{masterclass.progress}% complete</span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => setLocation(`/masterclass/${masterclass.id}`)}
                        className="w-full mt-3 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg py-2 font-medium transition-colors"
                      >
                        {masterclass.status === "completed" ? "Rewatch" : "Continue"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* Library Header with Upgrade CTA */}
            <section className="bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-6 text-white">
              <h2 className="text-lg font-bold mb-2">Unlock Premium Content</h2>
              <p className="text-sm opacity-90 mb-4">Access {allMasterclasses.filter(m => !canAccessTier(m.tier)).length} locked masterclasses with an upgrade</p>
              <Link href="/subscription">
                <button className="bg-white text-purple-700 px-4 py-2 rounded-lg font-medium text-sm">
                  View Plans
                </button>
              </Link>
            </section>

            {/* New Releases */}
            <section className="px-4 py-4">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500" />
                New Releases
              </h2>
              
              <div className="space-y-4">
                {allMasterclasses.filter(m => m.isNew).map((masterclass) => {
                  const isLocked = !canAccessTier(masterclass.tier);
                  
                  return (
                    <div key={masterclass.id} className={`bg-white rounded-xl shadow-sm overflow-hidden ${isLocked ? 'opacity-90' : ''}`}>
                      <div className="relative">
                        <img 
                          src={masterclass.imageUrl}
                          alt={masterclass.title}
                          className={`w-full h-32 object-cover ${isLocked ? 'filter blur-sm' : ''}`}
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          {isLocked ? (
                            <Lock className="w-8 h-8 text-white" />
                          ) : (
                            <Play className="w-8 h-8 text-white" />
                          )}
                        </div>
                        {masterclass.isNew && (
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
                          {isLocked && (
                            <span className="text-xs text-purple-600 font-medium">Locked</span>
                          )}
                        </div>
                        
                        <button 
                          onClick={() => {
                            if (isLocked) {
                              setLocation('/subscription');
                            } else {
                              setLocation(`/masterclass/${masterclass.id}`);
                            }
                          }}
                          className={`w-full rounded-lg py-2 font-medium transition-colors ${
                            isLocked 
                              ? "bg-purple-100 text-purple-700" 
                              : "bg-brand-red hover:bg-brand-red-dark text-white"
                          }`}
                        >
                          {isLocked ? `Upgrade to ${masterclass.tier.charAt(0).toUpperCase() + masterclass.tier.slice(1)}` : "Start Learning"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* All Masterclasses by Category */}
            <section className="px-4 py-4">
              <h2 className="text-lg font-bold text-gray-900 mb-4">All Masterclasses</h2>
              
              <div className="space-y-4">
                {allMasterclasses.filter(m => !m.isNew).map((masterclass) => {
                  const isLocked = !canAccessTier(masterclass.tier);
                  
                  return (
                    <div key={masterclass.id} className={`bg-white rounded-xl shadow-sm overflow-hidden ${isLocked ? 'opacity-90' : ''}`}>
                      <div className="relative">
                        <img 
                          src={masterclass.imageUrl}
                          alt={masterclass.title}
                          className={`w-full h-32 object-cover ${isLocked ? 'filter blur-sm' : ''}`}
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          {isLocked ? (
                            <Lock className="w-8 h-8 text-white" />
                          ) : (
                            <Play className="w-8 h-8 text-white" />
                          )}
                        </div>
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
                          {isLocked && (
                            <span className="text-xs text-purple-600 font-medium">Locked</span>
                          )}
                        </div>
                        
                        <button 
                          onClick={() => {
                            if (isLocked) {
                              setLocation('/subscription');
                            } else {
                              setLocation(`/masterclass/${masterclass.id}`);
                            }
                          }}
                          className={`w-full rounded-lg py-2 font-medium transition-colors ${
                            isLocked 
                              ? "bg-purple-100 text-purple-700" 
                              : "bg-brand-red hover:bg-brand-red-dark text-white"
                          }`}
                        >
                          {isLocked ? `Upgrade to ${masterclass.tier.charAt(0).toUpperCase() + masterclass.tier.slice(1)}` : "Start Learning"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </MobileLayout>
  );
}