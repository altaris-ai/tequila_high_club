import { LucideIcon, Package } from "lucide-react";
import { motion } from "framer-motion";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
}

export default function EmptyState({ icon: Icon = Package, title, description, action }: EmptyStateProps) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400 dark:text-gray-500" />
      </div>
      <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1.5">{title}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed mb-5">{description}</p>
      {action && (
        action.href ? (
          <a href={action.href} className="bg-[#e05841] text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#c04a36] transition-colors shadow-sm">
            {action.label}
          </a>
        ) : (
          <button onClick={action.onClick} className="bg-[#e05841] text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#c04a36] transition-colors shadow-sm">
            {action.label}
          </button>
        )
      )}
    </motion.div>
  );
}
