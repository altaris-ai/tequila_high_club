import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface BlurHeaderProps {
  children: ReactNode;
  className?: string;
  intensity?: 'light' | 'medium' | 'heavy';
}

export function BlurHeader({ children, className = '', intensity = 'medium' }: BlurHeaderProps) {
  const blurAmount = {
    light: 'backdrop-blur-sm',
    medium: 'backdrop-blur-md',
    heavy: 'backdrop-blur-xl',
  };

  return (
    <header 
      className={`sticky top-0 z-30 ${blurAmount[intensity]} bg-white/80 border-b border-gray-200/50 ${className}`}
      style={{ WebkitBackdropFilter: 'blur(12px)' }}
    >
      {children}
    </header>
  );
}

interface BlurOverlayProps {
  children: ReactNode;
  className?: string;
  isVisible: boolean;
  onClose?: () => void;
}

export function BlurOverlay({ children, className = '', isVisible, onClose }: BlurOverlayProps) {
  if (!isVisible) return null;

  return (
    <motion.div
      className="fixed inset-0 z-50"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div 
        className="absolute inset-0 backdrop-blur-md bg-black/30"
        style={{ WebkitBackdropFilter: 'blur(8px)' }}
        onClick={onClose}
      />
      <div className={`relative z-10 ${className}`}>
        {children}
      </div>
    </motion.div>
  );
}

interface GlassCardProps {
  children: ReactNode;
  className?: string;
}

export function GlassCard({ children, className = '' }: GlassCardProps) {
  return (
    <div 
      className={`backdrop-blur-lg bg-white/70 border border-white/20 shadow-lg rounded-2xl ${className}`}
      style={{ WebkitBackdropFilter: 'blur(20px)' }}
    >
      {children}
    </div>
  );
}

interface FrostedTabBarProps {
  children: ReactNode;
  className?: string;
}

export function FrostedTabBar({ children, className = '' }: FrostedTabBarProps) {
  return (
    <nav 
      className={`fixed bottom-0 left-0 right-0 backdrop-blur-xl bg-white/80 border-t border-gray-200/50 safe-area-bottom ${className}`}
      style={{ WebkitBackdropFilter: 'blur(20px)' }}
    >
      {children}
    </nav>
  );
}
