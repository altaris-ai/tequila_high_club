import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { usePlatform } from '@/lib/platform';
import { useAuth } from '@/hooks/use-auth';

interface RouteGuardProps {
  children: React.ReactNode;
}

const AUTH_REQUIRED_ROUTES = [
  '/profile', '/collection', '/wishlist', '/my-masterclasses',
  '/settings', '/messages', '/send-shot', '/my-shots',
  '/taste-profile', '/notifications', '/my-orders',
  '/advertiser-dashboard', '/advertiser/',
  '/venue-dashboard', '/seller-dashboard', '/affiliate',
  '/admin', '/analytics',
];

function isAuthRequiredRoute(path: string): boolean {
  return AUTH_REQUIRED_ROUTES.some(route => path === route || path.startsWith(route));
}

function SignInPrompt() {
  const { login } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
          <span className="text-4xl">🥃</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Sign in required</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-8">
          Create a free account to access your profile, collections, and the full Tequila High Club experience.
        </p>
        <button
          onClick={login}
          className="w-full bg-[#e05841] text-white py-3 rounded-full font-semibold text-base hover:bg-[#c04a36] transition-colors shadow-lg shadow-red-500/20 mb-3"
        >
          Sign In with Replit
        </button>
        <button
          onClick={() => setLocation('/')}
          className="w-full text-gray-500 dark:text-gray-400 py-2 text-sm hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
        >
          Continue browsing
        </button>
      </div>
    </div>
  );
}

export function RouteGuard({ children }: RouteGuardProps) {
  const [location] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading && !isAuthenticated && isAuthRequiredRoute(location)) {
    return <SignInPrompt />;
  }

  return <>{children}</>;
}
