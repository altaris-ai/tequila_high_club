import { useRef } from "react";
import { MapPin, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface FeaturedItem {
  name: string;
  city: string;
  image: string;
}

interface FeaturedCarouselProps {
  items: FeaturedItem[];
  carouselIndex: number;
  onIndexChange: (index: number) => void;
}

export default function FeaturedCarousel({ items, carouselIndex, onIndexChange }: FeaturedCarouselProps) {
  const touchStartX = useRef(0);

  return (
    <div
      className="relative overflow-hidden"
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const diff = touchStartX.current - e.changedTouches[0].clientX;
        if (diff > 50 && carouselIndex < items.length - 1) onIndexChange(carouselIndex + 1);
        if (diff < -50 && carouselIndex > 0) onIndexChange(carouselIndex - 1);
      }}
    >
      <div className="flex transition-transform duration-300 ease-out" style={{ transform: `translateX(-${carouselIndex * 100}%)` }}>
        {items.map((item, i) => (
          <div key={i} className="w-full flex-shrink-0 relative h-48">
            <img loading="lazy" src={item.image} alt={item.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-[#e05841] text-white text-[10px] px-2 py-0.5">Featured</Badge>
              </div>
              <h3 className="text-white font-bold text-lg">{item.name}</h3>
              <p className="text-white/80 text-xs flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {item.city}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="absolute bottom-2 right-3 flex gap-1.5 z-10">
        {items.map((_, i) => (
          <button
            key={i}
            onClick={() => onIndexChange(i)}
            className={`w-2 h-2 rounded-full transition-all ${i === carouselIndex ? 'bg-white w-4' : 'bg-white/50'}`}
          />
        ))}
      </div>
      {carouselIndex > 0 && (
        <button
          onClick={() => onIndexChange(carouselIndex - 1)}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white z-10"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
      )}
      {carouselIndex < items.length - 1 && (
        <button
          onClick={() => onIndexChange(carouselIndex + 1)}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white z-10"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
