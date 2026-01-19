import { ReactNode, useState, useRef, createContext, useContext } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';

interface SharedElementContextType {
  activeElement: string | null;
  setActiveElement: (id: string | null) => void;
  registerElement: (id: string, rect: DOMRect) => void;
  getElementRect: (id: string) => DOMRect | undefined;
}

const SharedElementContext = createContext<SharedElementContextType | null>(null);

export function SharedElementProvider({ children }: { children: ReactNode }) {
  const [activeElement, setActiveElement] = useState<string | null>(null);
  const elementsRef = useRef<Map<string, DOMRect>>(new Map());

  const registerElement = (id: string, rect: DOMRect) => {
    elementsRef.current.set(id, rect);
  };

  const getElementRect = (id: string) => {
    return elementsRef.current.get(id);
  };

  return (
    <SharedElementContext.Provider value={{ activeElement, setActiveElement, registerElement, getElementRect }}>
      <LayoutGroup>
        {children}
      </LayoutGroup>
    </SharedElementContext.Provider>
  );
}

export function useSharedElement() {
  const context = useContext(SharedElementContext);
  if (!context) {
    throw new Error('useSharedElement must be used within SharedElementProvider');
  }
  return context;
}

interface ImageZoomProps {
  src: string;
  alt: string;
  className?: string;
  layoutId: string;
}

export function ZoomableImage({ src, alt, className = '', layoutId }: ImageZoomProps) {
  const [isZoomed, setIsZoomed] = useState(false);

  return (
    <>
      <motion.img
        src={src}
        alt={alt}
        className={`cursor-pointer ${className}`}
        layoutId={layoutId}
        onClick={() => setIsZoomed(true)}
        whileTap={{ scale: 0.98 }}
      />
      
      <AnimatePresence>
        {isZoomed && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/90 z-50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsZoomed(false)}
            />
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setIsZoomed(false)}
            >
              <motion.img
                src={src}
                alt={alt}
                className="max-w-full max-h-full object-contain rounded-lg"
                layoutId={layoutId}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

interface MorphingCardProps {
  children: ReactNode;
  expandedContent: ReactNode;
  layoutId: string;
  className?: string;
}

export function MorphingCard({ children, expandedContent, layoutId, className = '' }: MorphingCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <motion.div
        layoutId={`card-${layoutId}`}
        className={`cursor-pointer ${className}`}
        onClick={() => setIsExpanded(true)}
        whileTap={{ scale: 0.98 }}
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {isExpanded && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpanded(false)}
            />
            <motion.div
              layoutId={`card-${layoutId}`}
              className="fixed inset-4 md:inset-10 z-50 bg-white rounded-2xl overflow-auto"
              onClick={() => setIsExpanded(false)}
            >
              {expandedContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
