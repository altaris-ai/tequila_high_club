import { useState, useRef, useEffect } from "react";
import { useParams, Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { Play, Pause, SkipBack, SkipForward, ChevronLeft, Maximize, Volume2 } from "lucide-react";
import tequilaTerroir from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";

export default function MasterclassPlayer() {
  const { id } = useParams();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Mock masterclass data based on ID
  const masterclassData: { [key: string]: any } = {
    "1": {
      id: 1,
      title: "Tequila Tasting Fundamentals",
      instructor: "Carlos Mendoza",
      description: "Learn the essential techniques for tasting and evaluating tequila like a professional. Master the art of identifying aromas, flavors, and quality indicators.",
      chapters: [
        { title: "Introduction", time: 0 },
        { title: "The Five S's of Tasting", time: 300 },
        { title: "Aroma Identification", time: 900 },
        { title: "Flavor Profiles", time: 1500 },
        { title: "Quality Assessment", time: 2100 }
      ],
      duration: "45 min",
      totalDuration: 2700,
      transcript: "Welcome to Tequila Tasting Fundamentals. In this masterclass, we'll explore the professional techniques used by master tequila tasters..."
    },
    "2": {
      id: 2,
      title: "From Agave to Bottle",
      instructor: "Maria Rodriguez",
      description: "Discover the complete journey of tequila production, from agave cultivation to the final bottled product. Understand how each step affects the final taste.",
      chapters: [
        { title: "Agave Cultivation", time: 0 },
        { title: "Harvesting & Preparation", time: 600 },
        { title: "Cooking Process", time: 1200 },
        { title: "Fermentation", time: 1800 },
        { title: "Distillation", time: 2400 },
        { title: "Aging & Bottling", time: 3000 }
      ],
      duration: "60 min",
      totalDuration: 3600,
      transcript: "The journey from agave to bottle is a fascinating process that takes years to complete..."
    },
    "3": {
      id: 3,
      title: "Advanced Tequila Pairing",
      instructor: "Chef Isabella",
      description: "Elevate your tequila experience by mastering the art of food pairing. Learn which flavors complement different tequila expressions.",
      chapters: [
        { title: "Pairing Principles", time: 0 },
        { title: "Blanco Pairings", time: 900 },
        { title: "Reposado Pairings", time: 1800 },
        { title: "Añejo Pairings", time: 2700 },
        { title: "Dessert Pairings", time: 3600 },
        { title: "Creating Tasting Menus", time: 4500 }
      ],
      duration: "90 min",
      totalDuration: 5400,
      transcript: "Food and tequila pairing is an art that can transform your dining experience..."
    },
    "4": {
      id: 4,
      title: "Understanding Terroir",
      instructor: "Miguel Santos",
      description: "Explore how geography, climate, and soil affect the flavor of tequila. Learn about the different regions and their unique characteristics.",
      chapters: [
        { title: "What is Terroir?", time: 0 },
        { title: "Highland vs Lowland", time: 750 },
        { title: "Soil Composition", time: 1500 },
        { title: "Climate Impact", time: 2250 },
        { title: "Regional Characteristics", time: 3000 },
        { title: "Tasting Regional Differences", time: 3750 }
      ],
      duration: "75 min",
      totalDuration: 4500,
      transcript: "Terroir in tequila is as important as it is in wine. The concept encompasses all environmental factors..."
    }
  };

  const masterclass = masterclassData[id || "1"] || masterclassData["1"];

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

  const seekToChapter = (time: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = time;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <MobileLayout hideHeader hideBottomNav>
      <div className="min-h-screen bg-black flex flex-col">
        {/* Video Player Section */}
        <div className="relative aspect-video bg-black">
          {/* Use poster image as placeholder since we don't have actual video */}
          <video
            ref={videoRef}
            className="w-full h-full"
            poster={tequilaTerroir}
            playsInline
            onClick={togglePlayPause}
          >
            {/* In production, you would have actual video sources here */}
            <source src="/placeholder-video.mp4" type="video/mp4" />
          </video>

          {/* Video Controls Overlay */}
          <div className="absolute inset-0 flex flex-col justify-between p-4">
            {/* Top Controls */}
            <div className="flex items-center justify-between">
              <Link href="/my-masterclasses">
                <button className="p-2 rounded-full bg-black/50 text-white">
                  <ChevronLeft className="w-6 h-6" />
                </button>
              </Link>
              <button className="p-2 rounded-full bg-black/50 text-white">
                <Maximize className="w-5 h-5" />
              </button>
            </div>

            {/* Center Play/Pause */}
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

            {/* Bottom Controls */}
            <div className="space-y-2">
              {/* Progress Bar */}
              <div className="flex items-center space-x-2 text-white text-sm">
                <span>{formatTime(currentTime)}</span>
                <div className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-red transition-all duration-300"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
                <span>{formatTime(masterclass.totalDuration)}</span>
              </div>

              {/* Control Buttons */}
              <div className="flex items-center justify-between">
                <button
                  onClick={() => skipTime(-10)}
                  className="p-2 text-white"
                >
                  <SkipBack className="w-5 h-5" />
                </button>
                <button
                  onClick={togglePlayPause}
                  className="p-3 rounded-full bg-white/20 text-white"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6" />
                  ) : (
                    <Play className="w-6 h-6 ml-0.5" />
                  )}
                </button>
                <button
                  onClick={() => skipTime(10)}
                  className="p-2 text-white"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
                <button className="p-2 text-white">
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="flex-1 bg-white overflow-y-auto">
          <div className="p-4">
            <h1 className="text-xl font-bold text-gray-900 mb-2">{masterclass.title}</h1>
            <p className="text-gray-600 mb-4">with {masterclass.instructor}</p>
            
            <p className="text-gray-700 mb-6">{masterclass.description}</p>

            {/* Chapter List */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Chapters</h2>
              <div className="space-y-2">
                {masterclass.chapters.map((chapter: any, index: number) => (
                  <button
                    key={index}
                    onClick={() => seekToChapter(chapter.time)}
                    className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        currentTime >= chapter.time && currentTime < (masterclass.chapters[index + 1]?.time || masterclass.totalDuration)
                          ? 'bg-brand-red text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {index + 1}
                      </div>
                      <span className="text-gray-900">{chapter.title}</span>
                    </div>
                    <span className="text-gray-500 text-sm">{formatTime(chapter.time)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Transcript Preview */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Transcript</h2>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-700 leading-relaxed">{masterclass.transcript}</p>
              </div>
            </div>

            {/* Continue Learning */}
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