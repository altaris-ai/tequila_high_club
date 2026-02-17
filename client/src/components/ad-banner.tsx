import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

export function AdBanner() {
  const { data: ads } = useQuery<any[]>({
    queryKey: ['/api/ads/active'],
  });

  const [currentAd, setCurrentAd] = useState<any>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ads && ads.length > 0) {
      setCurrentAd(ads[Math.floor(Math.random() * ads.length)]);
    }
  }, [ads]);

  const impressionMutation = useMutation({
    mutationFn: (adId: number) =>
      fetch(`/api/ads/${adId}/impression`, { method: 'POST' }),
  });

  const clickMutation = useMutation({
    mutationFn: (adId: number) =>
      fetch(`/api/ads/${adId}/click`, { method: 'POST' }),
  });

  useEffect(() => {
    if (!currentAd || !bannerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          impressionMutation.mutate(currentAd.id);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(bannerRef.current);
    return () => observer.disconnect();
  }, [currentAd]);

  if (!currentAd) return null;

  return (
    <div ref={bannerRef} className="mx-4 my-3 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 relative">
      <div className="absolute top-1 right-1 text-[10px] text-gray-400 bg-white/80 dark:bg-black/60 px-1.5 py-0.5 rounded z-10">AD</div>
      <a
        href={currentAd.targetUrl || '#'}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => clickMutation.mutate(currentAd.id)}
      >
        {currentAd.imageUrl ? (
          <img src={currentAd.imageUrl} alt={currentAd.title || 'Advertisement'} className="w-full h-32 object-cover" />
        ) : (
          <div className="w-full h-32 bg-gradient-to-r from-amber-500 to-orange-500 flex items-center justify-center text-white font-bold text-lg px-4 text-center">
            {currentAd.title || 'Featured Partner'}
          </div>
        )}
        {(currentAd.title || currentAd.description) && (
          <div className="p-2 bg-white dark:bg-gray-800">
            <p className="font-semibold text-sm text-gray-900 dark:text-white">{currentAd.title}</p>
            {currentAd.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{currentAd.description}</p>}
          </div>
        )}
      </a>
    </div>
  );
}
