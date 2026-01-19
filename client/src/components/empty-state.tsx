import { Link } from "wouter";
import { motion } from "framer-motion";
import { Camera, Users, BookOpen, Star, Gift } from "lucide-react";
import { hapticFeedback } from "@/lib/haptics";

type EmptyStateType = 'posts' | 'collection' | 'masterclasses' | 'messages' | 'community';

interface EmptyStateProps {
  type: EmptyStateType;
  username?: string;
}

const emptyStateContent: Record<EmptyStateType, {
  icon: typeof Camera;
  title: string;
  description: string;
  cta: string;
  ctaLink: string;
  gradient: string;
}> = {
  posts: {
    icon: Camera,
    title: "No posts yet",
    description: "Start sharing your tequila journey with the community!",
    cta: "Create Your First Post",
    ctaLink: "/community",
    gradient: "from-amber-500 to-orange-500",
  },
  collection: {
    icon: Star,
    title: "Your collection is empty",
    description: "Scan bottles to add them to your personal collection",
    cta: "Scan Your First Bottle",
    ctaLink: "/scan",
    gradient: "from-brand-red to-orange-500",
  },
  masterclasses: {
    icon: BookOpen,
    title: "Start learning",
    description: "Explore our masterclasses and become a tequila expert",
    cta: "Browse Masterclasses",
    ctaLink: "/my-masterclasses",
    gradient: "from-purple-500 to-pink-500",
  },
  messages: {
    icon: Gift,
    title: "No messages yet",
    description: "Connect with fellow enthusiasts or send someone a shot!",
    cta: "Send a Shot",
    ctaLink: "/send-shot",
    gradient: "from-amber-500 to-yellow-500",
  },
  community: {
    icon: Users,
    title: "Be the first to post",
    description: "Share your tequila experiences with 10,000+ enthusiasts",
    cta: "Create a Post",
    ctaLink: "/community",
    gradient: "from-brand-red to-amber-500",
  },
};

export default function EmptyState({ type, username }: EmptyStateProps) {
  const content = emptyStateContent[type];
  const Icon = content.icon;

  return (
    <motion.div 
      className="flex flex-col items-center justify-center py-12 px-6 text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div 
        className={`w-20 h-20 rounded-full bg-gradient-to-br ${content.gradient} flex items-center justify-center mb-6 shadow-lg`}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
      >
        <Icon className="w-10 h-10 text-white" />
      </motion.div>
      
      <motion.h3 
        className="text-xl font-bold text-gray-900 mb-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        {content.title}
      </motion.h3>
      
      <motion.p 
        className="text-gray-500 mb-6 max-w-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        {content.description}
      </motion.p>
      
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Link href={content.ctaLink}>
          <motion.button 
            className={`bg-gradient-to-r ${content.gradient} text-white font-semibold px-6 py-3 rounded-full shadow-lg hover:shadow-xl transition-shadow`}
            whileTap={{ scale: 0.95 }}
            onClick={() => hapticFeedback('medium')}
          >
            {content.cta}
          </motion.button>
        </Link>
      </motion.div>
      
      <motion.p 
        className="text-xs text-gray-400 mt-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        Join 10,000+ tequila enthusiasts
      </motion.p>
    </motion.div>
  );
}
