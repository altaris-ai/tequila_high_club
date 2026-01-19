import { useState, useRef, useEffect, useCallback } from "react";
import { Volume2, VolumeX, Maximize2, RotateCcw } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";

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
  postId?: number;
}

export default function MediaCarousel({ media, className = "", onMediaClick, postId }: MediaCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, dragFree: false });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [hasVideoEnded, setHasVideoEnded] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentMedia = media[currentIndex];

  useEffect(() => {
    if (!emblaApi) return;

    const onSelect = () => {
      setCurrentIndex(emblaApi.selectedScrollSnap());
    };

    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsVideoVisible(entry.isIntersecting);
        
        if (videoRef.current) {
          if (entry.isIntersecting) {
            if (!hasVideoEnded) {
              videoRef.current.play();
            }
          } else {
            videoRef.current.pause();
          }
        }
      },
      { threshold: 0.5 }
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

  const handleVideoEnd = useCallback(() => {
    setHasVideoEnded(true);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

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

  useEffect(() => {
    setHasVideoEnded(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, [currentIndex]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.addEventListener('ended', handleVideoEnd);
      
      return () => {
        videoRef.current?.removeEventListener('ended', handleVideoEnd);
      };
    }
  }, [isMuted, currentIndex, handleVideoEnd]);

  const scrollTo = useCallback((index: number) => {
    if (emblaApi) emblaApi.scrollTo(index);
  }, [emblaApi]);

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
      <div className="overflow-hidden rounded-lg" ref={emblaRef}>
        <div className="flex">
          {media.map((item, index) => (
            <div 
              key={item.id} 
              className="flex-[0_0_100%] min-w-0"
              onClick={handleMediaClick}
            >
              <div className="relative aspect-[4/5] bg-gray-100 dark:bg-gray-800 cursor-pointer">
                {item.mediaType === 'video' ? (
                  <>
                    <video
                      ref={index === currentIndex ? videoRef : null}
                      src={item.mediaUrl || ''}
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
                        if (videoRef.current && isVideoVisible && !hasVideoEnded && index === currentIndex) {
                          videoRef.current.play().catch(() => {});
                        }
                      }}
                    />
                    
                    {index === currentIndex && (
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
                    )}

                    {hasVideoEnded && index === currentIndex && (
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
                    src={item.mediaUrl}
                    alt="Post media"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {media.length > 1 && (
        <div className="flex justify-center mt-2 space-x-1.5">
          {media.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              className={`w-2 h-2 rounded-full transition-all duration-200 ${
                index === currentIndex 
                  ? 'bg-brand-red w-4' 
                  : 'bg-gray-300 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
