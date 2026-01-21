import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Star, Trophy, Award, Zap } from "lucide-react";
import { hapticSuccess } from "@/lib/haptics";

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'level_up' | 'achievement' | 'challenge' | 'unlock';
  title: string;
  description: string;
  icon?: string;
  xpAwarded?: number;
  newLevel?: number;
}

const Confetti = () => {
  const colors = ['#e1573f', '#fbbf24', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
  const confettiPieces = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 2 + Math.random() * 2,
    color: colors[Math.floor(Math.random() * colors.length)],
    size: 6 + Math.random() * 8,
    rotation: Math.random() * 360,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {confettiPieces.map((piece) => (
        <motion.div
          key={piece.id}
          className="absolute"
          initial={{ 
            x: `${piece.x}vw`, 
            y: -20, 
            rotate: 0,
            opacity: 1 
          }}
          animate={{ 
            y: '110vh', 
            rotate: piece.rotation + 720,
            opacity: [1, 1, 0]
          }}
          transition={{ 
            duration: piece.duration, 
            delay: piece.delay,
            ease: 'easeIn'
          }}
          style={{
            width: piece.size,
            height: piece.size,
            backgroundColor: piece.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  );
};

export default function CelebrationModal({
  isOpen,
  onClose,
  type,
  title,
  description,
  icon,
  xpAwarded,
  newLevel,
}: CelebrationModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      hapticSuccess();
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const getTypeIcon = () => {
    switch (type) {
      case 'level_up':
        return <Star className="w-10 h-10 text-yellow-400" />;
      case 'achievement':
        return <Trophy className="w-10 h-10 text-amber-400" />;
      case 'challenge':
        return <Award className="w-10 h-10 text-purple-400" />;
      case 'unlock':
        return <Zap className="w-10 h-10 text-blue-400" />;
      default:
        return <Star className="w-10 h-10 text-yellow-400" />;
    }
  };

  const getGradient = () => {
    switch (type) {
      case 'level_up':
        return 'from-yellow-500 via-orange-500 to-red-500';
      case 'achievement':
        return 'from-amber-400 via-yellow-500 to-orange-500';
      case 'challenge':
        return 'from-purple-500 via-pink-500 to-red-500';
      case 'unlock':
        return 'from-blue-500 via-purple-500 to-pink-500';
      default:
        return 'from-brand-red to-orange-500';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {showConfetti && <Confetti />}
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: 50 }}
              transition={{ type: 'spring', damping: 15, stiffness: 300 }}
              className="bg-white dark:bg-gray-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${getGradient()} opacity-10`} />
              
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="relative z-10 text-center">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', delay: 0.2, damping: 10 }}
                  className={`w-24 h-24 mx-auto mb-4 bg-gradient-to-br ${getGradient()} rounded-full flex items-center justify-center shadow-lg`}
                >
                  {icon ? (
                    <span className="text-5xl">{icon}</span>
                  ) : (
                    getTypeIcon()
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {title}
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    {description}
                  </p>
                </motion.div>

                {(xpAwarded || newLevel) && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="flex justify-center gap-4 mb-4"
                  >
                    {xpAwarded && (
                      <div className="bg-green-100 dark:bg-green-900/30 px-4 py-2 rounded-full">
                        <span className="text-green-600 dark:text-green-400 font-bold">
                          +{xpAwarded} XP
                        </span>
                      </div>
                    )}
                    {newLevel && (
                      <div className="bg-purple-100 dark:bg-purple-900/30 px-4 py-2 rounded-full">
                        <span className="text-purple-600 dark:text-purple-400 font-bold">
                          Level {newLevel}
                        </span>
                      </div>
                    )}
                  </motion.div>
                )}

                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  onClick={onClose}
                  className={`w-full py-3 rounded-full font-semibold text-white bg-gradient-to-r ${getGradient()} shadow-lg`}
                >
                  Awesome!
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
