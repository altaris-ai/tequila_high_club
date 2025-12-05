import { useState, useRef, useEffect } from "react";
import { X, Volume2, VolumeX, ChevronLeft, ChevronRight } from "lucide-react";

interface MediaItem {
  id: number;
  mediaUrl: string;
  mediaType: string;
  aspectRatio: string;
  orderIndex: number | null;
}

interface MediaFullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  media: MediaItem[];
  initialIndex?: number;
}

export default function MediaFullscreenModal({ 
  isOpen, 
  onClose, 
  media, 
  initialIndex = 0 
}: MediaFullscreenModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isMuted, setIsMuted] = useState(false); // Unmuted by default in fullscreen
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, currentIndex]);

  useEffect(() => {
    // Prevent body scroll when modal is open
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const currentMedia = media[currentIndex];

  const nextMedia = () => {
    setCurrentIndex((prev) => (prev + 1) % media.length);
  };

  const prevMedia = () => {
    setCurrentIndex((prev) => (prev - 1 + media.length) % media.length);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const getAspectRatioClass = (aspectRatio: string) => {
    switch (aspectRatio) {
      case '9:16': return 'aspect-[9/16] max-h-screen';
      case '16:9': return 'aspect-video max-w-full';
      case '4:5': return 'aspect-[4/5] max-h-screen';
      case '1:1': return 'aspect-square max-h-screen';
      default: return 'aspect-[9/16] max-h-screen';
    }
  };

  if (!isOpen || !currentMedia) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center">
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors z-10"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Media container */}
      <div className="relative flex items-center justify-center w-full h-full p-4">
        {currentMedia.mediaType === 'video' ? (
          <div className={`relative ${getAspectRatioClass(currentMedia.aspectRatio)}`}>
            <video
              ref={videoRef}
              src={currentMedia.mediaUrl || ''}
              className="w-full h-full object-contain"
              controls
              autoPlay
              loop
              muted={isMuted}
              playsInline
              preload="metadata"
              onError={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            />
            
            {/* Video sound toggle */}
            <button
              onClick={toggleMute}
              className="absolute top-4 left-4 bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-opacity"
            >
              {isMuted ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>
          </div>
        ) : (
          <img
            src={currentMedia.mediaUrl}
            alt="Fullscreen media"
            className={`${getAspectRatioClass(currentMedia.aspectRatio)} object-contain`}
          />
        )}

        {/* Navigation for multiple media */}
        {media.length > 1 && (
          <>
            <button
              onClick={prevMedia}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-opacity"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={nextMedia}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-opacity"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Media indicators */}
      {media.length > 1 && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {media.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex ? 'bg-white' : 'bg-white bg-opacity-50'
              }`}
            />
          ))}
        </div>
      )}

      {/* Media info */}
      <div className="absolute bottom-6 left-6 text-white">
        <div className="text-sm opacity-75">
          {currentIndex + 1} / {media.length}
        </div>
        <div className="text-xs opacity-50">
          {currentMedia.aspectRatio} • {currentMedia.mediaType}
        </div>
      </div>
    </div>
  );
}