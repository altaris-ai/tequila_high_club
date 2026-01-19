import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Users, Trophy, ChevronRight, X } from "lucide-react";

interface OnboardingCarouselProps {
  onComplete: () => void;
  onSkip: () => void;
}

const slides = [
  {
    icon: Camera,
    title: "Scan Bottles",
    description: "Use AI-powered scanning to identify any tequila or mezcal bottle instantly. Build your personal collection.",
    gradient: "from-brand-red to-orange-500",
    bgPattern: "🥃",
  },
  {
    icon: Users,
    title: "Join the Community",
    description: "Connect with fellow enthusiasts. Share reviews, send shots to friends, and discover hidden gems.",
    gradient: "from-amber-500 to-yellow-500",
    bgPattern: "🌵",
  },
  {
    icon: Trophy,
    title: "Track Your Journey",
    description: "Earn XP, unlock badges, and level up as you explore the world of premium agave spirits.",
    gradient: "from-purple-500 to-pink-500",
    bgPattern: "⭐",
  },
];

export default function OnboardingCarousel({ onComplete, onSkip }: OnboardingCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const slide = slides[currentSlide];
  const Icon = slide.icon;
  const isLastSlide = currentSlide === slides.length - 1;

  return (
    <motion.div 
      className="fixed inset-0 z-50 bg-white flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button 
        onClick={onSkip}
        className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 z-10"
        aria-label="Skip onboarding"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="flex-1 flex flex-col items-center justify-center px-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5 text-8xl flex items-center justify-center select-none pointer-events-none">
          {slide.bgPattern.repeat(20)}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            className="flex flex-col items-center text-center z-10"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
          >
            <motion.div 
              className={`w-28 h-28 rounded-full bg-gradient-to-br ${slide.gradient} flex items-center justify-center mb-8 shadow-2xl`}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
            >
              <Icon className="w-14 h-14 text-white" />
            </motion.div>

            <motion.h2 
              className="text-3xl font-bold text-gray-900 mb-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              {slide.title}
            </motion.h2>

            <motion.p 
              className="text-gray-600 text-lg max-w-sm leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {slide.description}
            </motion.p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="px-8 pb-12">
        <div className="flex justify-center space-x-2 mb-8">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                index === currentSlide 
                  ? 'bg-brand-red w-8' 
                  : 'bg-gray-300 hover:bg-gray-400'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        <motion.button
          onClick={nextSlide}
          className={`w-full py-4 rounded-full font-semibold text-lg flex items-center justify-center space-x-2 bg-gradient-to-r ${slide.gradient} text-white shadow-lg`}
          whileTap={{ scale: 0.98 }}
          whileHover={{ scale: 1.02 }}
        >
          <span>{isLastSlide ? "Get Started" : "Continue"}</span>
          <ChevronRight className="w-5 h-5" />
        </motion.button>

        <button 
          onClick={onSkip}
          className="w-full py-3 mt-3 text-gray-500 font-medium hover:text-gray-700"
        >
          Skip for now
        </button>
      </div>
    </motion.div>
  );
}
