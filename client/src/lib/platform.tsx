import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type PlatformType = 'web' | 'app';

interface PlatformContextType {
  platform: PlatformType;
  isApp: boolean;
  isWeb: boolean;
  setPlatform: (platform: PlatformType) => void;
  isDevMode: boolean;
}

const PlatformContext = createContext<PlatformContextType | null>(null);

const WEB_ONLY_ROUTES = ['/', '/discover', '/masterclasses', '/club-news', '/about', '/contact', '/podcast'];
const APP_ONLY_ROUTES = ['/scan', '/club', '/messages', '/send-shot', '/my-shots', '/collections', '/profile', '/settings', '/achievements', '/nom'];

export function getWebAllowedRoutes() {
  return WEB_ONLY_ROUTES;
}

export function getAppOnlyRoutes() {
  return APP_ONLY_ROUTES;
}

export function isRouteAllowedOnWeb(path: string): boolean {
  if (WEB_ONLY_ROUTES.includes(path)) return true;
  if (path.startsWith('/discover/')) return true;
  if (path.startsWith('/masterclasses/')) return true;
  if (path.startsWith('/tequila/')) return true;
  if (path.startsWith('/brand/')) return true;
  if (path.startsWith('/club-news/')) return true;
  if (path.startsWith('/shot-voucher/')) return true;
  if (path === '/my-shots') return true;
  if (path === '/profile') return true;
  return false;
}

function detectPlatform(): PlatformType {
  if (typeof window === 'undefined') return 'web';
  
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const isIOSStandalone = (window.navigator as any).standalone === true;
  const hasNativeMarker = window.localStorage.getItem('__native_app__') === 'true';
  const urlParams = new URLSearchParams(window.location.search);
  const forceApp = urlParams.get('platform') === 'app';
  const forceWeb = urlParams.get('platform') === 'web';
  
  if (forceWeb) {
    return 'web';
  }
  
  if (forceApp || hasNativeMarker || isStandalone || isIOSStandalone) {
    return 'app';
  }
  
  // Default to web for browser users - website is open, app requires auth
  return 'web';
}

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [platform, setPlatformState] = useState<PlatformType>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('__dev_platform_override__');
      if (saved === 'web' || saved === 'app') return saved;
    }
    return detectPlatform();
  });
  
  const isDevMode = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || 
     window.location.hostname.includes('replit') ||
     window.location.hostname.includes('.dev'));

  const setPlatform = (newPlatform: PlatformType) => {
    setPlatformState(newPlatform);
    if (typeof window !== 'undefined') {
      localStorage.setItem('__dev_platform_override__', newPlatform);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('__dev_platform_override__')) {
      setPlatformState(detectPlatform());
    }
  }, []);

  return (
    <PlatformContext.Provider value={{
      platform,
      isApp: platform === 'app',
      isWeb: platform === 'web',
      setPlatform,
      isDevMode
    }}>
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return context;
}
