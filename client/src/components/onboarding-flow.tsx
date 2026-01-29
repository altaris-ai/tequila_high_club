import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Camera, Users, Trophy, BookOpen, Gift, Calendar, Star, Sparkles, 
  ChevronRight, ChevronLeft, X, Wine, Search, MapPin, MessageCircle,
  Lock, Zap, Award, Heart
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface OnboardingFlowProps {
  onComplete: () => void;
  onSkip: () => void;
}

const slides = [
  {
    id: "welcome",
    icon: "🥃",
    title: "Welcome to Tequila High Club",
    description: "Your journey to tequila mastery begins here. Discover premium spirits, learn from experts, and join a passionate community.",
    gradient: "from-red-500 to-orange-500",
    bgEmoji: "🌵"
  },
  {
    id: "profile",
    icon: Star,
    title: "Create Your Profile",
    description: "Set up your profile to personalize your experience. Track your tastings, save favorites, and connect with fellow enthusiasts.",
    gradient: "from-amber-500 to-yellow-500",
    bgEmoji: "⭐",
    features: [
      "Username & avatar",
      "Tasting preferences",
      "Flavor profiles"
    ]
  },
  {
    id: "discover",
    icon: Search,
    title: "Discover Tequilas & Brands",
    description: "Explore our database of 2,500+ brands and 9,000+ tequilas. Search by type, distillery, price, or NOM number.",
    gradient: "from-blue-500 to-cyan-500",
    bgEmoji: "🔍",
    features: [
      "2,500+ verified brands",
      "Filter by type & price",
      "NOM lookup & distillery info"
    ]
  },
  {
    id: "distilleries",
    icon: MapPin,
    title: "Explore Distilleries",
    description: "Learn about the 150+ distilleries across Mexico. Discover production methods, history, and signature expressions.",
    gradient: "from-green-500 to-emerald-500",
    bgEmoji: "🏭",
    features: [
      "Interactive distillery map",
      "Production methods",
      "NOM details & history"
    ]
  },
  {
    id: "masterclass",
    icon: BookOpen,
    title: "Learn & Grow",
    description: "Access exclusive masterclasses from world-renowned distillers and tequila experts. From basics to advanced tasting techniques.",
    gradient: "from-purple-500 to-pink-500",
    bgEmoji: "📚",
    features: [
      "Expert-led video courses",
      "Tasting techniques",
      "History & production"
    ]
  },
  {
    id: "scan",
    icon: Camera,
    title: "Scan Any Bottle",
    description: "Point your camera at any tequila bottle. Our AI instantly identifies the brand, type, ratings, and tasting notes.",
    gradient: "from-red-500 to-rose-500",
    bgEmoji: "📸",
    features: [
      "AI-powered recognition",
      "Instant bottle details",
      "Add to your collection"
    ]
  },
  {
    id: "club",
    icon: Users,
    title: "Join the Club",
    description: "Share stories, post reviews, follow fellow enthusiasts, and discover what others are drinking. Real-time messaging included.",
    gradient: "from-indigo-500 to-violet-500",
    bgEmoji: "👥",
    features: [
      "Instagram-style stories",
      "Post photos & reviews",
      "Direct messaging"
    ]
  },
  {
    id: "shots",
    icon: Gift,
    title: "Send a Shot",
    description: "The ultimate gesture of appreciation. Send tequila shots to friends at our partner venues. They'll receive a QR code voucher.",
    gradient: "from-pink-500 to-rose-500",
    bgEmoji: "🎁",
    features: [
      "500+ partner venues",
      "QR code redemption",
      "Track your gifts"
    ]
  },
  {
    id: "events",
    icon: Calendar,
    title: "Exclusive Events",
    description: "RSVP to tastings, masterclasses, launch parties, and private events. Get VIP access as you level up.",
    gradient: "from-orange-500 to-amber-500",
    bgEmoji: "🎉",
    features: [
      "Local tasting events",
      "Brand launch parties",
      "Private VIP experiences"
    ]
  },
  {
    id: "xp-rewards",
    icon: Trophy,
    title: "Earn XP Rewards",
    description: "Every action earns XP. Unlock 13 tiers of rewards including free bottles, merch, event access, and even distillery tours!",
    gradient: "from-yellow-500 to-amber-600",
    bgEmoji: "🏆",
    features: [
      { name: "250 XP", reward: "Unlock Club Chat", icon: MessageCircle },
      { name: "2,500 XP", reward: "THC Branded Glass", icon: Wine },
      { name: "10,000 XP", reward: "Free Tequila Bottle", icon: Gift },
      { name: "25,000 XP", reward: "Distillery Tour", icon: MapPin }
    ],
    isRewards: true
  },
  {
    id: "locked-features",
    icon: Lock,
    title: "Unlock Features with XP",
    description: "Some features are locked until you earn enough XP. This creates an exclusive community of engaged enthusiasts.",
    gradient: "from-gray-600 to-gray-800",
    bgEmoji: "🔒",
    lockedFeatures: [
      { xp: "50 XP", feature: "Basic Masterclasses", unlocked: true },
      { xp: "250 XP", feature: "Club Chat & Messaging", unlocked: false },
      { xp: "1,000 XP", feature: "Local Tasting Events", unlocked: false },
      { xp: "7,500 XP", feature: "Private VIP Events", unlocked: false }
    ],
    isLocked: true
  },
  {
    id: "get-started",
    icon: Zap,
    title: "Ready to Begin?",
    description: "Your first 50 XP is just a few taps away. Rate a tequila, scan a bottle, or post your first story. Welcome to the club!",
    gradient: "from-red-500 to-orange-500",
    bgEmoji: "🚀",
    quickActions: [
      { action: "Scan your first bottle", xp: "+30 XP" },
      { action: "Rate a tequila", xp: "+25 XP" },
      { action: "Complete your profile", xp: "+20 XP" }
    ],
    isFinal: true
  }
];

export default function OnboardingFlow({ onComplete, onSkip }: OnboardingFlowProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const slide = slides[currentSlide];
  const isLastSlide = currentSlide === slides.length - 1;
  const isFirstSlide = currentSlide === 0;
  const progress = ((currentSlide + 1) / slides.length) * 100;

  return (
    <motion.div 
      className="fixed inset-0 z-50 bg-black flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Progress Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-white/10">
        <motion.div 
          className="h-full bg-gradient-to-r from-red-500 to-orange-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4">
        <div className="text-sm text-white/50">
          {currentSlide + 1} / {slides.length}
        </div>
        <button 
          onClick={onSkip}
          className="text-white/50 hover:text-white text-sm font-medium flex items-center gap-1"
        >
          Skip
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5 text-8xl flex flex-wrap items-center justify-center select-none pointer-events-none overflow-hidden">
          {Array(20).fill(slide.bgEmoji).map((emoji, i) => (
            <span key={i} className="m-4">{emoji}</span>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            className="flex flex-col items-center text-center z-10 max-w-lg w-full"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
          >
            {/* Icon */}
            <motion.div 
              className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${slide.gradient} flex items-center justify-center mb-6 shadow-2xl`}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
            >
              {typeof slide.icon === "string" ? (
                <span className="text-5xl">{slide.icon}</span>
              ) : (
                <slide.icon className="w-12 h-12 text-white" />
              )}
            </motion.div>

            {/* Title */}
            <motion.h2 
              className="text-2xl sm:text-3xl font-bold text-white mb-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              {slide.title}
            </motion.h2>

            {/* Description */}
            <motion.p 
              className="text-white/70 text-base sm:text-lg leading-relaxed mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {slide.description}
            </motion.p>

            {/* Features List */}
            {slide.features && !slide.isRewards && (
              <motion.div 
                className="w-full space-y-3 mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                {(slide.features as string[]).map((feature, i) => (
                  <div 
                    key={i}
                    className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3"
                  >
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${slide.gradient} flex items-center justify-center`}>
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-white/90 text-left">{feature}</span>
                  </div>
                ))}
              </motion.div>
            )}

            {/* XP Rewards List */}
            {slide.isRewards && slide.features && (
              <motion.div 
                className="w-full space-y-3 mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                {(slide.features as { name: string; reward: string; icon: any }[]).map((item, i) => (
                  <div 
                    key={i}
                    className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-amber-400 text-sm font-bold">{item.name}</div>
                      <div className="text-white/80 text-sm">{item.reward}</div>
                    </div>
                    <Award className="w-5 h-5 text-amber-400" />
                  </div>
                ))}
              </motion.div>
            )}

            {/* Locked Features List */}
            {slide.isLocked && slide.lockedFeatures && (
              <motion.div 
                className="w-full space-y-3 mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                {slide.lockedFeatures.map((item, i) => (
                  <div 
                    key={i}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
                      item.unlocked ? 'bg-green-500/20 border border-green-500/30' : 'bg-white/5'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      item.unlocked ? 'bg-green-500' : 'bg-gray-600'
                    }`}>
                      {item.unlocked ? (
                        <Zap className="w-5 h-5 text-white" />
                      ) : (
                        <Lock className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className={`text-sm font-bold ${item.unlocked ? 'text-green-400' : 'text-gray-400'}`}>
                        {item.xp}
                      </div>
                      <div className={`text-sm ${item.unlocked ? 'text-white' : 'text-white/60'}`}>
                        {item.feature}
                      </div>
                    </div>
                    {item.unlocked && (
                      <span className="text-xs text-green-400 font-medium">UNLOCKED</span>
                    )}
                  </div>
                ))}
              </motion.div>
            )}

            {/* Quick Actions */}
            {slide.isFinal && slide.quickActions && (
              <motion.div 
                className="w-full space-y-3 mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                {slide.quickActions.map((item, i) => (
                  <div 
                    key={i}
                    className="flex items-center gap-3 bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 rounded-xl px-4 py-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-white text-sm">{item.action}</div>
                    </div>
                    <span className="text-amber-400 font-bold text-sm">{item.xp}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="px-6 pb-8 pt-4">
        <div className="flex gap-3">
          {!isFirstSlide && (
            <Button
              variant="outline"
              size="lg"
              onClick={prevSlide}
              className="bg-transparent border-white/30 text-white hover:bg-white/10"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
          )}
          
          <Button
            size="lg"
            onClick={nextSlide}
            className={`flex-1 bg-gradient-to-r ${slide.gradient} text-white font-semibold py-6`}
          >
            {isLastSlide ? "Let's Go!" : "Continue"}
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>

        {/* Dot Indicators */}
        <div className="flex justify-center gap-1.5 mt-6">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === currentSlide 
                  ? 'bg-white w-6' 
                  : index < currentSlide
                  ? 'bg-white/50 w-1.5'
                  : 'bg-white/20 w-1.5'
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
