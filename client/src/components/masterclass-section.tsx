import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState } from "react";
import { Lock, Download } from "lucide-react";
import type { Masterclass } from "@shared/schema";
import tequilaTerroir from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";
import { usePlatform } from "@/lib/platform";
import { DownloadAppModal } from "@/components/download-app-modal";
import { useAppUser } from "@/hooks/use-app-user";

interface MasterclassProgress {
  masterclass_id: number;
  progress: number;
  completed: boolean;
}

export default function MasterclassSection() {
  const { data: masterclasses, isLoading } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });
  const { userId } = useAppUser();
  const { data: progressData } = useQuery<MasterclassProgress[]>({
    queryKey: ["/api/masterclasses/progress"],
    enabled: !!userId,
  });
  const { isWeb, isApp } = usePlatform();
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const getProgress = (id: number) => progressData?.find(p => p.masterclass_id === id);

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="flex items-center justify-between px-4 mb-4">
          <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div>
        </div>
        <div className="flex space-x-4 px-4 overflow-x-auto scrollbar-hide">
          {[1, 2].map((i) => (
            <div key={i} className="flex-shrink-0 w-64 bg-white rounded-xl shadow-sm border border-gray-100 animate-pulse">
              <div className="w-full h-32 bg-gray-200 rounded-t-xl"></div>
              <div className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-1"></div>
                <div className="h-3 bg-gray-200 rounded mb-2 w-24"></div>
                <div className="flex items-center justify-between">
                  <div className="h-3 bg-gray-200 rounded w-12"></div>
                  <div className="h-5 bg-gray-200 rounded-full w-16"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const handleMasterclassClick = (masterclass: Masterclass) => {
    if (isWeb && masterclass.tier !== 'free') {
      setShowDownloadModal(true);
    }
  };

  return (
    <>
      <section className="mb-6">
        <div className="section-header px-4">
          <h2 className="section-title">Masterclasses</h2>
          {isApp ? (
            <Link href="/my-masterclasses">
              <span className="section-link">See All</span>
            </Link>
          ) : (
            <button 
              className="section-link"
              onClick={() => setShowDownloadModal(true)}
            >
              See All
            </button>
          )}
        </div>
        
        <div className="flex gap-3 px-4 overflow-x-auto scrollbar-hide pb-2">
          {masterclasses?.map((masterclass) => {
            const isPremium = masterclass.tier !== 'free';
            const isLockedOnWeb = isWeb && isPremium;
            
            const cardContent = (
              <div className="flex-shrink-0 w-[260px] premium-card-interactive overflow-hidden">
                <div className="relative">
                  <img 
                    src={masterclass.imageUrl || tequilaTerroir} 
                    alt={`${masterclass.title} instructor`}
                    className={`w-full h-36 object-cover ${isLockedOnWeb ? 'filter brightness-75' : ''}`}
                  />
                  {isLockedOnWeb && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <div className="glass-strong rounded-full px-3 py-1.5 flex items-center gap-1.5">
                        <Download className="w-4 h-4 text-brand-red" />
                        <span className="text-xs font-semibold text-foreground">Get App</span>
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground text-sm mb-1 line-clamp-1">{masterclass.title}</h3>
                  <p className="text-muted-foreground text-xs mb-3">with {masterclass.instructor}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{masterclass.duration}</span>
                    <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${
                      masterclass.tier === 'free' 
                        ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400' 
                        : 'bg-brand-red/10 text-brand-red'
                    }`}>
                      {masterclass.tier === 'free' ? 'Free' : 'Premium'}
                    </span>
                  </div>
                  {(() => {
                    const prog = getProgress(masterclass.id);
                    if (!prog || prog.progress === 0) return null;
                    return (
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="text-muted-foreground">{prog.completed ? 'Completed' : `${prog.progress}% complete`}</span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${prog.completed ? 'bg-green-500' : 'bg-brand-red'}`}
                            style={{ width: `${prog.progress}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            );

            if (isLockedOnWeb) {
              return (
                <div key={masterclass.id} onClick={() => handleMasterclassClick(masterclass)}>
                  {cardContent}
                </div>
              );
            }

            return (
              <Link key={masterclass.id} href={isApp ? "/my-masterclasses" : `/masterclass/${masterclass.id}`}>
                {cardContent}
              </Link>
            );
          })}
        </div>
      </section>
      
      <DownloadAppModal 
        open={showDownloadModal} 
        onClose={() => setShowDownloadModal(false)}
        feature="Premium Masterclasses"
      />
    </>
  );
}
