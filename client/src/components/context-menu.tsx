import { ReactNode, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { hapticFeedback } from '@/lib/haptics';

interface ContextMenuItem {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

interface ContextMenuProps {
  children: ReactNode;
  items: ContextMenuItem[];
  disabled?: boolean;
}

export default function ContextMenu({ children, items, disabled = false }: ContextMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const longPressTimeout = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (disabled) return;
    
    const touch = e.touches[0];
    longPressTimeout.current = setTimeout(() => {
      hapticFeedback('heavy');
      setPosition({ x: touch.clientX, y: touch.clientY });
      setIsOpen(true);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (longPressTimeout.current) {
      clearTimeout(longPressTimeout.current);
      longPressTimeout.current = null;
    }
  };

  const handleTouchMove = () => {
    if (longPressTimeout.current) {
      clearTimeout(longPressTimeout.current);
      longPressTimeout.current = null;
    }
  };

  const handleItemClick = (item: ContextMenuItem) => {
    if (item.disabled) return;
    hapticFeedback('medium');
    item.onClick();
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const menuY = position.y > window.innerHeight / 2 ? position.y - 200 : position.y;
  const menuX = Math.min(Math.max(position.x - 100, 16), window.innerWidth - 216);

  return (
    <div 
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
      onContextMenu={(e) => {
        if (disabled) return;
        e.preventDefault();
        hapticFeedback('heavy');
        setPosition({ x: e.clientX, y: e.clientY });
        setIsOpen(true);
      }}
    >
      {children}

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 backdrop-blur-sm bg-black/20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              style={{ WebkitBackdropFilter: 'blur(4px)' }}
            />
            <motion.div
              className="fixed z-50 bg-white/95 backdrop-blur-xl rounded-xl shadow-2xl overflow-hidden min-w-[200px]"
              style={{ 
                left: menuX, 
                top: menuY,
                WebkitBackdropFilter: 'blur(20px)'
              }}
              initial={{ opacity: 0, scale: 0.8, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 400 }}
            >
              {items.map((item, index) => (
                <motion.button
                  key={index}
                  onClick={() => handleItemClick(item)}
                  disabled={item.disabled}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                    item.disabled 
                      ? 'text-gray-400 cursor-not-allowed'
                      : item.destructive 
                        ? 'text-red-600 hover:bg-red-50 active:bg-red-100' 
                        : 'text-gray-900 hover:bg-gray-100 active:bg-gray-200'
                  } ${index !== items.length - 1 ? 'border-b border-gray-100' : ''}`}
                  whileTap={item.disabled ? {} : { scale: 0.98 }}
                >
                  {item.icon && <span className="w-5 h-5">{item.icon}</span>}
                  <span className="font-medium">{item.label}</span>
                </motion.button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
