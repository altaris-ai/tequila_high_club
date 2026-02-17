import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import MobileLayout from "@/components/mobile-layout";
import { Play, Pause, SkipBack, SkipForward, ChevronLeft, Maximize, Volume2, Lock, BookOpen, Crown } from "lucide-react";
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

export default function MasterclassPlayer() {
  const { id } = useParams();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedProgress = useRef(0);
  const queryClient = useQueryClient();
  const { user } = useAppUser();

  const { data: masterclass, isLoading, isError } = useQuery<Masterclass>({
    queryKey: ["/api/masterclasses", id],
    queryFn: async () => {
      const res = await fetch(`/api/masterclasses/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: !!id,
  });

  const isTierLocked = masterclass?.tier && masterclass.tier !== 'free' && user?.subscriptionTier === 'free';

  const progressMutation = useMutation({
    mutationFn: async ({ progress, completed }: { progress: number; completed: boolean }) => {
      const res = await fetch(`/api/masterclasses/${id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ progress, completed }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/masterclasses/progress/all"] });
    },
  });

  const saveProgress = useCallback((currentSec: number, totalSec: number) => {
    if (!user || !id || totalSec <= 0) return;
    const pct = Math.round((currentSec / totalSec) * 100);
    if (Math.abs(pct - lastSavedProgress.current) >= 5 || pct >= 100) {
      lastSavedProgress.current = pct;
      progressMutation.mutate({ progress: Math.min(pct, 100), completed: pct >= 95 });
    }
  }, [user, id, progressMutation]);

  useEffect(() => {
    if (masterclass) {
      document.title = `${masterclass.title} | Tequila High Club Masterclass`;
    }
  }, [masterclass]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => {
      setCurrentTime(video.currentTime);
      if (video.duration > 0) {
        saveProgress(video.currentTime, video.duration);
      }
    };
    const updateDuration = () => setDuration(video.duration);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateDuration);

    return () => {
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateDuration);
    };
  }, [saveProgress]);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const skipTime = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.currentTime + seconds, video.duration));
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const parseDurationToSeconds = (dur: string) => {
    const match = dur.match(/(\d+)/);
    return match ? parseInt(match[1]) * 60 : 0;
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (isLoading) {
    return (
      <MobileLayout hideHeader hideBottomNav>
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
        </div>
      </MobileLayout>
    );
  }

  if (isError || !masterclass) {
    return (
      <MobileLayout hideHeader hideBottomNav>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center p-6">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Masterclass Not Found</h2>
            <p className="text-gray-600 mb-4">This masterclass may no longer be available.</p>
            <Link href="/my-masterclasses">
              <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                Browse Masterclasses
              </button>
            </Link>
          </div>
        </div>
      </MobileLayout>
    );
  }

  const totalDuration = parseDurationToSeconds(masterclass.duration);
  const isPremium = masterclass.tier !== "free";

  if (isTierLocked) {
    return (
      <MobileLayout hideHeader hideBottomNav>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <div className="relative">
            <img 
              src={masterclass.imageUrl || tequilaTerroir}
              alt={masterclass.title}
              className="w-full aspect-video object-cover"
            />
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <Lock className="w-16 h-16 text-white/80" />
            </div>
            <Link href="/my-masterclasses">
              <button className="absolute top-4 left-4 p-2 rounded-full bg-black/50 text-white">
                <ChevronLeft className="w-6 h-6" />
              </button>
            </Link>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <Crown className="w-12 h-12 text-amber-500 mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Premium Content</h2>
            <p className="text-gray-600 mb-2">{masterclass.title}</p>
            <p className="text-gray-500 text-sm mb-6">
              This masterclass requires a <span className="font-semibold capitalize">{masterclass.tier}</span> membership. 
              Upgrade your plan to access exclusive content from top instructors.
            </p>
            <Link href="/membership">
              <button className="bg-brand-red hover:bg-brand-red-dark text-white px-8 py-3 rounded-full font-semibold transition-colors">
                Upgrade Now
              </button>
            </Link>
            <Link href="/my-masterclasses">
              <button className="mt-3 text-gray-500 text-sm hover:text-gray-700">
                Browse Free Masterclasses
              </button>
            </Link>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout hideHeader hideBottomNav>
      <div className="min-h-screen bg-black flex flex-col">
        <div className="relative aspect-video bg-black">
          <video
            ref={videoRef}
            className="w-full h-full"
            poster={masterclass.imageUrl || tequilaTerroir}
            playsInline
            onClick={togglePlayPause}
          >
            <source src="/placeholder-video.mp4" type="video/mp4" />
          </video>

          <div className="absolute inset-0 flex flex-col justify-between p-4">
            <div className="flex items-center justify-between">
              <Link href="/my-masterclasses">
                <button className="p-2 rounded-full bg-black/50 text-white">
                  <ChevronLeft className="w-6 h-6" />
                </button>
              </Link>
              <div className="flex items-center gap-2">
                {isPremium && (
                  <span className="px-2 py-1 rounded-full bg-yellow-500/80 text-white text-xs font-medium flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    {masterclass.tier}
                  </span>
                )}
                <button className="p-2 rounded-full bg-black/50 text-white">
                  <Maximize className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <button
                onClick={togglePlayPause}
                className="p-4 rounded-full bg-black/50 text-white"
              >
                {isPlaying ? (
                  <Pause className="w-8 h-8" />
                ) : (
                  <Play className="w-8 h-8 ml-1" />
                )}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-white text-sm">
                <span>{formatTime(currentTime)}</span>
                <div className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-red transition-all duration-300"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
                <span>{formatTime(totalDuration)}</span>
              </div>

              <div className="flex items-center justify-between">
                <button onClick={() => skipTime(-10)} className="p-2 text-white">
                  <SkipBack className="w-5 h-5" />
                </button>
                <button onClick={togglePlayPause} className="p-3 rounded-full bg-white/20 text-white">
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
                <button onClick={() => skipTime(10)} className="p-2 text-white">
                  <SkipForward className="w-5 h-5" />
                </button>
                <button className="p-2 text-white">
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 bg-white overflow-y-auto">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              {masterclass.category && (
                <span className="px-2 py-0.5 bg-brand-red/10 text-brand-red text-xs font-medium rounded-full">{masterclass.category}</span>
              )}
              {masterclass.isNew && (
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded-full">New</span>
              )}
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">{masterclass.title}</h1>
            <p className="text-gray-600 mb-1">with {masterclass.instructor}</p>
            <p className="text-sm text-gray-500 mb-4">{masterclass.duration}</p>
            
            {masterclass.description && (
              <p className="text-gray-700 mb-6 leading-relaxed">{masterclass.description}</p>
            )}

            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">About This Masterclass</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-gray-900">{masterclass.duration}</div>
                  <div className="text-xs text-gray-500">Duration</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-gray-900 capitalize">{masterclass.tier}</div>
                  <div className="text-xs text-gray-500">Access Level</div>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Continue Your Journey</h2>
              <Link href="/my-masterclasses">
                <button className="w-full bg-brand-red hover:bg-brand-red-dark text-white rounded-lg py-3 font-medium transition-colors">
                  Back to My Masterclasses
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </MobileLayout>
  );
}
