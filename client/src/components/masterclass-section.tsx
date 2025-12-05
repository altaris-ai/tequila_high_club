import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState } from "react";
import { Lock, Download } from "lucide-react";
import type { Masterclass } from "@shared/schema";
import tequilaTerroir from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";
import { usePlatform } from "@/lib/platform";
import { DownloadAppModal } from "@/components/download-app-modal";

export default function MasterclassSection() {
  const { data: masterclasses, isLoading } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });
  const { isWeb, isApp } = usePlatform();
  const [showDownloadModal, setShowDownloadModal] = useState(false);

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
        <div className="flex items-center justify-between px-4 mb-4">
          <h2 className="text-lg font-bold text-gray-900">Masterclasses</h2>
          {isApp ? (
            <Link href="/my-masterclasses">
              <button className="brand-red font-semibold text-sm">See All</button>
            </Link>
          ) : (
            <button 
              className="brand-red font-semibold text-sm"
              onClick={() => setShowDownloadModal(true)}
            >
              See All
            </button>
          )}
        </div>
        
        <div className="flex space-x-4 px-4 overflow-x-auto scrollbar-hide">
          {masterclasses?.map((masterclass) => {
            const isPremium = masterclass.tier !== 'free';
            const isLockedOnWeb = isWeb && isPremium;
            
            const cardContent = (
              <div className="flex-shrink-0 w-64 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer relative">
                <div className="relative">
                  <img 
                    src={masterclass.imageUrl || tequilaTerroir} 
                    alt={`${masterclass.title} instructor`}
                    className={`w-full h-32 object-cover rounded-t-xl ${isLockedOnWeb ? 'filter brightness-75' : ''}`}
                  />
                  {isLockedOnWeb && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-t-xl">
                      <div className="bg-white/90 rounded-full px-3 py-1.5 flex items-center gap-1.5">
                        <Download className="w-4 h-4 text-brand-red" />
                        <span className="text-xs font-semibold text-gray-900">Get App</span>
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-900 text-sm mb-1">{masterclass.title}</h3>
                  <p className="text-gray-600 text-xs mb-2">with {masterclass.instructor}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">{masterclass.duration}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      masterclass.tier === 'free' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {masterclass.tier === 'free' ? 'Free' : 'Premium'}
                    </span>
                  </div>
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
