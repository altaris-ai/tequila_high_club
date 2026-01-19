import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, ChevronLeft, Camera, Wine, Users, Award, BookOpen } from 'lucide-react';
import { hapticFeedback } from '@/lib/haptics';

interface TourStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  highlight?: string;
}

const tourSteps: TourStep[] = [
  {
    id: 'scan',
    title: 'Scan Any Bottle',
    description: 'Point your camera at any tequila bottle and our AI instantly identifies it, showing ratings, tasting notes, and where to buy.',
    icon: <Camera className="w-12 h-12" />,
    highlight: 'scan',
  },
  {
    id: 'collection',
    title: 'Build Your Collection',
    description: 'Track every tequila you taste, rate them, and build your personal tequila journey. See your taste profile evolve over time.',
    icon: <Wine className="w-12 h-12" />,
    highlight: 'collection',
  },
  {
    id: 'learn',
    title: 'Master Your Knowledge',
    description: 'Access exclusive masterclasses from industry experts. Learn about production, tasting techniques, and the rich history of tequila.',
    icon: <BookOpen className="w-12 h-12" />,
    highlight: 'learn',
  },
  {
    id: 'community',
    title: 'Join the Community',
    description: 'Connect with fellow enthusiasts, share reviews, discover hidden gems, and send virtual shots to friends around the world.',
    icon: <Users className="w-12 h-12" />,
    highlight: 'community',
  },
  {
    id: 'rewards',
    title: 'Earn Rewards',
    description: 'Complete challenges, unlock badges, maintain your tasting streak, and climb the leaderboard. The more you explore, the more you earn!',
    icon: <Award className="w-12 h-12" />,
    highlight: 'rewards',
  },
];

interface FeatureTourProps {
  isOpen: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export function FeatureTour({ isOpen, onComplete, onSkip }: FeatureTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
    }
  }, [isOpen]);

  const nextStep = () => {
    hapticFeedback('light');
    if (currentStep < tourSteps.length - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const prevStep = () => {
    hapticFeedback('light');
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const step = tourSteps[currentStep];
  const isLastStep = currentStep === tourSteps.length - 1;

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction < 0 ? 300 : -300,
      opacity: 0,
    }),
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-gradient-to-br from-amber-900 via-brand-red to-amber-800 z-50 flex flex-col"
        >
          <div className="flex items-center justify-between px-4 py-4 safe-area-top">
            <div className="flex space-x-1">
              {tourSteps.map((_, index) => (
                <div
                  key={index}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    index === currentStep
                      ? 'w-8 bg-white'
                      : index < currentStep
                      ? 'w-4 bg-white/60'
                      : 'w-4 bg-white/30'
                  }`}
                />
              ))}
            </div>
            <motion.button
              onClick={() => {
                hapticFeedback('light');
                onSkip();
              }}
              className="text-white/70 text-sm font-medium px-3 py-1"
              whileTap={{ scale: 0.95 }}
            >
              Skip
            </motion.button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center px-8 overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="flex flex-col items-center text-center"
              >
                <motion.div
                  className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center mb-8 text-white"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {step.icon}
                </motion.div>

                <motion.h2
                  className="text-2xl font-bold text-white mb-4"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  {step.title}
                </motion.h2>

                <motion.p
                  className="text-white/80 text-lg leading-relaxed max-w-sm"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  {step.description}
                </motion.p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="px-6 pb-8 safe-area-bottom">
            <div className="flex items-center justify-between">
              <motion.button
                onClick={prevStep}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-opacity ${
                  currentStep === 0 ? 'opacity-0 pointer-events-none' : 'bg-white/20'
                }`}
                whileTap={{ scale: 0.9 }}
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </motion.button>

              <motion.button
                onClick={nextStep}
                className="flex-1 mx-4 bg-white text-brand-red font-bold py-4 rounded-full"
                whileTap={{ scale: 0.95 }}
              >
                {isLastStep ? "Let's Go!" : 'Next'}
              </motion.button>

              <motion.button
                onClick={nextStep}
                className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center"
                whileTap={{ scale: 0.9 }}
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
