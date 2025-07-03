import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Maximize2 } from "lucide-react";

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
}

export default function MediaCarousel({ media, className = "", onMediaClick }: MediaCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentMedia = media[currentIndex];

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, currentIndex]);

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
    <div className={`relative ${className}`}>
      {/* Media Container - Always 4:5 aspect ratio in feed */}
      <div 
        className="relative aspect-[4/5] rounded-lg overflow-hidden bg-gray-100 cursor-pointer"
        onClick={handleMediaClick}
      >
        {currentMedia.mediaType === 'video' ? (
          <>
            <video
              ref={videoRef}
              src={currentMedia.mediaUrl}
              className="w-full h-full object-cover"
              muted={isMuted}
              loop
              autoPlay
              playsInline
              onError={(e) => {
                console.error('Video load error:', e);
                // Hide video controls if video fails to load
                if (videoRef.current) {
                  videoRef.current.style.display = 'none';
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