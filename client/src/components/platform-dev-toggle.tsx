import { usePlatform } from '@/lib/platform';
import { Monitor, Smartphone } from 'lucide-react';

export function PlatformDevToggle() {
  const { platform, setPlatform, isDevMode } = usePlatform();
  
  if (!isDevMode) return null;
  
  return (
    <div className="flex fixed bottom-20 right-2 md:bottom-4 z-[100] bg-white/90 backdrop-blur-sm rounded-full shadow-lg border border-gray-200 p-0.5 gap-0.5">
      <button
        onClick={() => setPlatform('web')}
        className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium transition-all ${
          platform === 'web' 
            ? 'bg-blue-500 text-white' 
            : 'text-gray-500 hover:bg-gray-100'
        }`}
        title="Desktop/Web View - Limited features"
      >
        <Monitor className="w-3 h-3" />
        Web
      </button>
      <button
        onClick={() => setPlatform('app')}
        className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium transition-all ${
          platform === 'app' 
            ? 'bg-brand-red text-white' 
            : 'text-gray-500 hover:bg-gray-100'
        }`}
        title="Native App View - Full features"
      >
        <Smartphone className="w-3 h-3" />
        App
      </button>
    </div>
  );
}
