import { ReactNode, useRef, useState, useEffect, useCallback } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

interface ElasticScrollProps {
  children: ReactNode;
  className?: string;
  maxOverscroll?: number;
}

export default function ElasticScroll({ 
  children, 
  className = '',
  maxOverscroll = 100 
}: ElasticScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [overscrollY, setOverscrollY] = useState(0);
  const springY = useSpring(0, { stiffness: 400, damping: 30 });

  useEffect(() => {
    springY.set(overscrollY);
  }, [overscrollY, springY]);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const maxScroll = scrollHeight - clientHeight;

    if (scrollTop < 0) {
      setOverscrollY(Math.min(-scrollTop * 0.5, maxOverscroll));
    } else if (scrollTop > maxScroll) {
      setOverscrollY(-Math.min((scrollTop - maxScroll) * 0.5, maxOverscroll));
    } else {
      setOverscrollY(0);
    }
  }, [maxOverscroll]);

  const handleTouchEnd = useCallback(() => {
    setOverscrollY(0);
  }, []);

  return (
    <motion.div
      ref={containerRef}
      className={`overflow-auto overscroll-none ${className}`}
      style={{ 
        y: springY,
        WebkitOverflowScrolling: 'touch'
      }}
      onScroll={handleScroll}
      onTouchEnd={handleTouchEnd}
    >
      {children}
    </motion.div>
  );
}

interface RubberBandScrollProps {
  children: ReactNode;
  className?: string;
}

export function RubberBandScroll({ children, className = '' }: RubberBandScrollProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const startY = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const springY = useSpring(0, { stiffness: 500, damping: 40 });

  useEffect(() => {
    springY.set(pullDistance * 0.3);
  }, [pullDistance, springY]);

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const container = containerRef.current;
    if (!container) return;

    const currentY = e.touches[0].clientY;
    const diff = currentY - startY.current;

    if (container.scrollTop === 0 && diff > 0) {
      setPullDistance(Math.min(diff, 150));
    } else if (container.scrollTop >= container.scrollHeight - container.clientHeight && diff < 0) {
      setPullDistance(Math.max(diff, -150));
    }
  };

  const handleTouchEnd = () => {
    setPullDistance(0);
  };

  return (
    <motion.div
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ 
        y: springY,
        WebkitOverflowScrolling: 'touch'
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {children}
    </motion.div>
  );
}
