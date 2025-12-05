import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Maximize2, RotateCcw } from "lucide-react";

interface MediaItem {
  id: number;
  mediaUrl: string;
  mediaType: string;
  aspectRatio: string;
  orderIndex: number | null;
}

interface MediaCarouselProps {
  media: MediaItem[];
  className?: string;
  onMediaClick?: (mediaItem: MediaItem) => void;
  postId?: number; // For unique video identification
}

export default function MediaCarousel({ media, className = "", onMediaClick, postId }: MediaCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [hasVideoEnded, setHasVideoEnded] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentMedia = media[currentIndex];

  // Intersection Observer to detect when video is visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsVideoVisible(entry.isIntersecting);
        
        if (videoRef.current) {
          if (entry.isIntersecting) {
            // Video is visible - only play if it hasn't ended
            if (!hasVideoEnded) {
              videoRef.current.play();
            }
          } else {
            // Video is not visible - pause it
            videoRef.current.pause();
          }
        }
      },
      { threshold: 0.5 } // Trigger when 50% of video is visible
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
    };
  }, [hasVideoEnded]);

  // Handle video ending
  const handleVideoEnd = useCallback(() => {
    setHasVideoEnded(true);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

  // Handle watch again button
  const handleWatchAgain = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setHasVideoEnded(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      if (isVideoVisible) {
        videoRef.current.play();
      }
    }
  }, [isVideoVisible]);

  // Reset video state when switching media
  useEffect(() => {
    setHasVideoEnded(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, [currentIndex]);

  // Set up video properties
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.addEventListener('ended', handleVideoEnd);
      
      return () => {
        videoRef.current?.removeEventListener('ended', handleVideoEnd);
      };
    }
  }, [isMuted, currentIndex, handleVideoEnd]);

  const nextMedia = () => {
    setCurrentIndex((prev) => (prev + 1) % media.length);
  };

  const prevMedia = () => {
    setCurrentIndex((prev) => (prev - 1 + media.length) % media.length);
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };

  const handleMediaClick = () => {
    if (onMediaClick && currentMedia) {
      onMediaClick(currentMedia);
    }
  };

  if (!media || media.length === 0) return null;

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Media Container - Always 4:5 aspect ratio in feed */}
      <div 
        className="relative aspect-[4/5] rounded-lg overflow-hidden bg-gray-100 cursor-pointer"
        onClick={handleMediaClick}
      >
        {currentMedia.mediaType === 'video' ? (
          <>
            <video
              ref={videoRef}
              src={currentMedia.mediaUrl || ''}
              className="w-full h-full object-cover"
              muted={isMuted}
              playsInline
              preload="metadata"
              onError={(e) => {
                e.stopPropagation();
                e.preventDefault();
                console.log('Video unavailable');
              }}
              onLoadedData={() => {
                if (videoRef.current && isVideoVisible && !hasVideoEnded) {
                  videoRef.current.play().catch(() => {});
                }
              }}
            />
            
            {/* Video Controls */}
            <div className="absolute top-3 right-3 flex space-x-2">
              <button
                onClick={toggleMute}
                className="bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={handleMediaClick}
                className="bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Watch Again Button */}
            {hasVideoEnded && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                <button
                  onClick={handleWatchAgain}
                  className="bg-brand-red text-white px-6 py-3 rounded-full font-medium flex items-center space-x-2 hover:bg-opacity-90 transition-opacity"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>WATCH AGAIN</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <img
            src={currentMedia.mediaUrl}
            alt="Post media"
            className="w-full h-full object-cover"
          />
        )}

        {/* Navigation arrows for multiple media */}
        {media.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                prevMedia();
              }}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextMedia();
              }}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Media indicators */}
      {media.length > 1 && (
        <div className="flex justify-center mt-2 space-x-1">
          {media.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex ? 'bg-brand-red' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}