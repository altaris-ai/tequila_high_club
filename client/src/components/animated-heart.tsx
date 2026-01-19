import { motion, AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";

interface AnimatedHeartProps {
  show: boolean;
  onComplete?: () => void;
}

export default function AnimatedHeart({ show, onComplete }: AnimatedHeartProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-50"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 15,
            duration: 0.4,
          }}
          onAnimationComplete={onComplete}
        >
          <Heart 
            className="w-20 h-20 text-brand-red fill-brand-red drop-shadow-lg" 
            strokeWidth={1.5}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
