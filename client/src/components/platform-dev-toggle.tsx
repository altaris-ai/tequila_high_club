import { usePlatform } from '@/lib/platform';
import { Monitor, Smartphone } from 'lucide-react';

export function PlatformDevToggle() {
  const { platform, setPlatform, isDevMode } = usePlatform();
  
  if (!isDevMode) return null;
  
  return (
    <div className="fixed top-20 right-2 z-[100] bg-white rounded-lg shadow-lg border-2 border-gray-200 p-1 flex gap-1">
      <button
        onClick={() => setPlatform('web')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
          platform === 'web' 
            ? 'bg-blue-500 text-white' 
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        }`}
        title="Desktop/Web View - Limited features"
      >
        <Monitor className="w-3.5 h-3.5" />
        Web
      </button>
      <button
        onClick={() => setPlatform('app')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
          platform === 'app' 
            ? 'bg-brand-red text-white' 
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        }`}
        title="Native App View - Full features"
      >
        <Smartphone className="w-3.5 h-3.5" />
        App
      </button>
    </div>
  );
}
