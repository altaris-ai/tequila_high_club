import { ReactNode, useRef, useState } from 'react';
import { motion, PanInfo, AnimatePresence } from 'framer-motion';
import { hapticFeedback } from '@/lib/haptics';
import { X } from 'lucide-react';

interface SwipeableModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  showHandle?: boolean;
}

export default function SwipeableModal({
  isOpen,
  onClose,
  children,
  title,
  showHandle = true,
}: SwipeableModalProps) {
  const [dragY, setDragY] = useState(0);
  const constraintsRef = useRef(null);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) {
      hapticFeedback('light');
      onClose();
    }
    setDragY(0);
  };

  const handleDrag = (_: any, info: PanInfo) => {
    setDragY(Math.max(0, info.offset.y));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={constraintsRef}
            className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl max-h-[90vh] overflow-hidden"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDrag={handleDrag}
            onDragEnd={handleDragEnd}
            style={{ y: dragY }}
          >
            {showHandle && (
              <div className="flex justify-center pt-3 pb-2">
                <div className="w-10 h-1 bg-gray-300 rounded-full" />
              </div>
            )}
            
            {title && (
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
                <motion.button
                  onClick={() => {
                    hapticFeedback('light');
                    onClose();
                  }}
                  className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-5 h-5 text-gray-500" />
                </motion.button>
              </div>
            )}
            
            <div className="overflow-auto max-h-[80vh]">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function ActionSheet({ isOpen, onClose, actions }: {
  isOpen: boolean;
  onClose: () => void;
  actions: { label: string; icon?: ReactNode; onClick: () => void; destructive?: boolean }[];
}) {
  return (
    <SwipeableModal isOpen={isOpen} onClose={onClose} showHandle={true}>
      <div className="p-4 space-y-2">
        {actions.map((action, index) => (
          <motion.button
            key={index}
            onClick={() => {
              hapticFeedback('medium');
              action.onClick();
              onClose();
            }}
            className={`w-full flex items-center space-x-3 p-4 rounded-xl transition-colors ${
              action.destructive 
                ? 'text-red-600 hover:bg-red-50' 
                : 'text-gray-900 hover:bg-gray-100'
            }`}
            whileTap={{ scale: 0.98 }}
          >
            {action.icon}
            <span className="font-medium">{action.label}</span>
          </motion.button>
        ))}
        <motion.button
          onClick={() => {
            hapticFeedback('light');
            onClose();
          }}
          className="w-full p-4 text-center text-gray-500 font-medium rounded-xl hover:bg-gray-100 transition-colors mt-2"
          whileTap={{ scale: 0.98 }}
        >
          Cancel
        </motion.button>
      </div>
    </SwipeableModal>
  );
}
