import { useState, useRef, useEffect } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import MobileLayout from "@/components/mobile-layout";
import { Play, Pause, SkipBack, SkipForward, ChevronLeft, Maximize, Volume2, Lock, BookOpen } from "lucide-react";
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

  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const { data: masterclass, isLoading, isError } = useQuery<Masterclass>({
    queryKey: ["/api/masterclasses", id],
    queryFn: async () => {
      const res = await fetch(`/api/masterclasses/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: !!id,
  });

  const { data: userProfile } = useQuery<any>({
    queryKey: ["/api/user/profile"],
    enabled: !!masterclass,
  });

  const tierLevels: Record<string, number> = { free: 0, blanco: 1, reposado: 2, anejo: 3, extra_anejo: 4 };
  const userTierLevel = tierLevels[userProfile?.subscriptionTier || 'free'] || 0;
  const requiredTierLevel = tierLevels[masterclass?.tier || 'free'] || 0;
  const hasAccess = userTierLevel >= requiredTierLevel || masterclass?.tier === 'free';

  const quizQuestion = {
    question: `What key concept was covered in ${masterclass?.title || 'this masterclass'}?`,
    options: [
      "The importance of terroir in flavor development",
      "How to mix cocktails at home",
      "The history of beer brewing",
      "Fast food preparation techniques"
    ],
    correctAnswer: 0
  };

  useEffect(() => {
    if (masterclass) {
      document.title = `${masterclass.title} | Tequila High Club Masterclass`;
    }
  }, [masterclass]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => setCurrentTime(video.currentTime);
    const updateDuration = () => setDuration(video.duration);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateDuration);

    return () => {
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateDuration);
    };
  }, []);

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

  return (
    <MobileLayout hideHeader hideBottomNav>
      <div className="min-h-screen bg-black flex flex-col">
        <div className="relative aspect-video bg-black">
          {!hasAccess && masterclass && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-20 flex items-center justify-center">
              <div className="text-center p-6 bg-white rounded-2xl max-w-xs mx-4">
                <Lock className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold mb-2">Premium Content</h3>
                <p className="text-sm text-gray-600 mb-4">
                  This masterclass requires a {masterclass.tier} tier membership or higher.
                </p>
                <Link href="/membership">
                  <a className="inline-block bg-[#e05841] text-white px-6 py-2 rounded-full font-medium">
                    Upgrade Now
                  </a>
                </Link>
              </div>
            </div>
          )}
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
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Chapters</h2>
              <div className="space-y-2">
                {[
                  { title: "Introduction", time: "0:00", duration: "5 min" },
                  { title: "Key Concepts", time: "5:00", duration: "10 min" },
                  { title: "Deep Dive", time: "15:00", duration: "15 min" },
                  { title: "Practical Application", time: "30:00", duration: "10 min" },
                  { title: "Summary & Quiz", time: "40:00", duration: "5 min" },
                ].map((chapter, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      const video = videoRef.current;
                      if (video) {
                        const [mins] = chapter.time.split(':').map(Number);
                        video.currentTime = mins * 60;
                      }
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                      i === 0 ? 'bg-brand-red/10 border border-brand-red/20' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      i === 0 ? 'bg-brand-red text-white' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">{chapter.title}</div>
                      <div className="text-xs text-gray-500">{chapter.time} • {chapter.duration}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl mt-4">
              <h3 className="font-bold text-sm mb-3">Chapter Quiz</h3>
              <p className="text-sm text-gray-700 mb-3">{quizQuestion.question}</p>
              <div className="space-y-2">
                {quizQuestion.options.map((option, i) => (
                  <button
                    key={i}
                    onClick={() => { setQuizAnswer(i); setQuizSubmitted(false); }}
                    className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${
                      quizAnswer === i 
                        ? quizSubmitted 
                          ? i === quizQuestion.correctAnswer ? 'bg-green-100 border-green-500 border' : 'bg-red-100 border-red-500 border'
                          : 'bg-amber-100 border-amber-500 border'
                        : 'bg-white border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {quizAnswer !== null && !quizSubmitted && (
                <button
                  onClick={() => setQuizSubmitted(true)}
                  className="mt-3 bg-[#e05841] text-white px-4 py-2 rounded-full text-sm font-medium"
                >
                  Submit Answer
                </button>
              )}
              {quizSubmitted && (
                <p className={`mt-3 text-sm font-medium ${quizAnswer === quizQuestion.correctAnswer ? 'text-green-600' : 'text-red-600'}`}>
                  {quizAnswer === quizQuestion.correctAnswer ? '✓ Correct! Well done.' : `✗ Incorrect. The correct answer is: ${quizQuestion.options[quizQuestion.correctAnswer]}`}
                </p>
              )}
            </div>

            {quizSubmitted && quizAnswer === quizQuestion.correctAnswer && (
              <div className="p-4 bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl mt-4 text-center">
                <div className="text-3xl mb-2">🏆</div>
                <h3 className="font-bold text-lg">Certificate of Completion</h3>
                <p className="text-sm text-gray-600 mt-1">You have completed: {masterclass?.title}</p>
                <p className="text-xs text-gray-500 mt-1">Issued on {new Date().toLocaleDateString()}</p>
                <button
                  onClick={() => {
                    const cert = `TEQUILA HIGH CLUB - Certificate of Completion\n\nThis certifies completion of:\n${masterclass?.title}\n\nInstructor: ${masterclass?.instructor}\nDate: ${new Date().toLocaleDateString()}\n\nCongratulations!`;
                    const blob = new Blob([cert], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `certificate-${masterclass?.title?.replace(/\s+/g, '-')}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="mt-3 bg-amber-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-amber-700"
                >
                  Download Certificate
                </button>
              </div>
            )}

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
