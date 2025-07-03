import MobileLayout from "@/components/mobile-layout";
import { Play, Clock, CheckCircle, Lock } from "lucide-react";
import { Link } from "wouter";

export default function MyMasterclasses() {
  // Mock user's masterclass progress
  const userMasterclasses = [
    {
      id: 1,
      title: "Tequila Tasting Fundamentals",
      instructor: "Carlos Mendoza",
      duration: "45 min",
      progress: 75,
      status: "in-progress",
      imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      tier: "premium"
    },
    {
      id: 2,
      title: "From Agave to Bottle",
      instructor: "Maria Rodriguez",
      duration: "60 min",
      progress: 100,
      status: "completed",
      imageUrl: "https://pixabay.com/get/gbb9a1e5c8ab6b2cb59d5f105c4424532b050214e8646c52c92360f9b803e918b919a935c680d4b9949a7cdc4a9cb1af561a052a1fbfd616a7c7f7d90d781c6ce_1280.jpg",
      tier: "free"
    }
  ];

  const availableMasterclasses = [
    {
      id: 3,
      title: "Advanced Tequila Pairing",
      instructor: "Chef Isabella",
      duration: "90 min",
      imageUrl: "https://images.unsplash.com/photo-1551024601-bec78aea704b?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      tier: "pro"
    },
    {
      id: 4,
      title: "Understanding Terroir",
      instructor: "Miguel Santos",
      duration: "75 min",
      imageUrl: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      tier: "premium"
    }
  ];

  const getStatusIcon = (status: string, progress: number) => {
    if (status === "completed") return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (progress > 0) return <Play className="w-5 h-5 brand-red" />;
    return <Clock className="w-5 h-5 text-gray-400" />;
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900 mb-4">My Masterclasses</h1>
          
          {/* Progress Stats */}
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

        {/* Current Masterclasses */}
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
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      masterclass.tier === 'free' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {masterclass.tier === 'free' ? 'Free' : 'Premium'}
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
                  
                  <button className="w-full mt-3 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg py-2 font-medium transition-colors">
                    {masterclass.status === "completed" ? "Rewatch" : "Continue"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Available Masterclasses */}
        <section className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Discover More</h2>
            <Link href="/subscription">
              <button className="brand-red font-semibold text-sm">View All</button>
            </Link>
          </div>
          
          <div className="space-y-4">
            {availableMasterclasses.map((masterclass) => (
              <div key={masterclass.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="relative">
                  <img 
                    src={masterclass.imageUrl}
                    alt={masterclass.title}
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    {masterclass.tier === "pro" ? (
                      <Lock className="w-5 h-5 text-white" />
                    ) : (
                      <Play className="w-5 h-5 text-white" />
                    )}
                  </div>
                </div>
                
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{masterclass.title}</h3>
                      <p className="text-gray-600 text-sm">with {masterclass.instructor}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      masterclass.tier === 'pro' 
                        ? 'bg-purple-100 text-purple-800' 
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {masterclass.tier === 'pro' ? 'Pro' : 'Premium'}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-gray-500 text-sm">{masterclass.duration}</span>
                  </div>
                  
                  <button className={`w-full rounded-lg py-2 font-medium transition-colors ${
                    masterclass.tier === "pro" 
                      ? "bg-gray-100 text-gray-500 cursor-not-allowed" 
                      : "bg-brand-red hover:bg-brand-red-dark text-white"
                  }`}>
                    {masterclass.tier === "pro" ? "Upgrade to Pro" : "Start Learning"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}