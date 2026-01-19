import { ReactNode, useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface StickyHeaderProps {
  children: ReactNode;
  className?: string;
  hideOnScroll?: boolean;
}

export default function StickyHeader({ 
  children, 
  className = '',
  hideOnScroll = true
}: StickyHeaderProps) {
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    if (!hideOnScroll) return;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > lastScrollY.current;
      const scrolledPastThreshold = currentScrollY > 50;

      if (scrollingDown && scrolledPastThreshold) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hideOnScroll]);

  return (
    <motion.header
      className={`fixed top-0 left-0 right-0 z-30 bg-white shadow-sm ${className}`}
      initial={{ y: 0 }}
      animate={{ y: isVisible ? 0 : -100 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {children}
    </motion.header>
  );
}

interface CollapsibleHeaderProps {
  expandedContent: ReactNode;
  collapsedContent: ReactNode;
  scrollThreshold?: number;
  className?: string;
}

export function CollapsibleHeader({
  expandedContent,
  collapsedContent,
  scrollThreshold = 100,
  className = '',
}: CollapsibleHeaderProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { scrollY } = useScroll();

  useEffect(() => {
    return scrollY.on('change', (latest) => {
      setIsCollapsed(latest > scrollThreshold);
    });
  }, [scrollY, scrollThreshold]);

  return (
    <motion.header
      className={`sticky top-0 z-30 bg-white ${className}`}
      animate={{ height: isCollapsed ? 60 : 'auto' }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        animate={{ opacity: isCollapsed ? 0 : 1, display: isCollapsed ? 'none' : 'block' }}
      >
        {expandedContent}
      </motion.div>
      <motion.div
        animate={{ opacity: isCollapsed ? 1 : 0, display: isCollapsed ? 'flex' : 'none' }}
        className="h-[60px] items-center px-4"
      >
        {collapsedContent}
      </motion.div>
    </motion.header>
  );
}
