import { AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

interface PageErrorProps {
  message?: string;
  onRetry?: () => void;
}

export default function PageError({ message = "Something went wrong", onRetry }: PageErrorProps) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-4">
        <AlertTriangle className="w-8 h-8 text-red-400" />
      </div>
      <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1.5">Oops!</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed mb-5">{message}</p>
      {onRetry && (
        <motion.button 
          onClick={onRetry} 
          className="bg-[#e05841] text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#c04a36] transition-colors shadow-sm"
          whileTap={{ scale: 0.95 }}
        >
          Try Again
        </motion.button>
      )}
    </motion.div>
  );
}
