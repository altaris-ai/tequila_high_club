import { LucideIcon, Package } from "lucide-react";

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
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 max-w-xs mb-4">{description}</p>
      {action && (
        action.href ? (
          <a href={action.href} className="bg-[#e05841] text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#c04a36] transition-colors">
            {action.label}
          </a>
        ) : (
          <button onClick={action.onClick} className="bg-[#e05841] text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#c04a36] transition-colors">
            {action.label}
          </button>
        )
      )}
    </div>
  );
}
