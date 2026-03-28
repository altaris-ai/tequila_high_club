import { motion } from "framer-motion";

interface ShimmerSkeletonProps {
  className?: string;
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
}

function ShimmerSkeleton({ className = "", rounded = "md" }: ShimmerSkeletonProps) {
  const roundedClass = {
    none: '',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  }[rounded];

  return (
    <div className={`relative overflow-hidden bg-gray-200 ${roundedClass} ${className}`}>
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent"
        animate={{ translateX: ["100%", "-100%"] }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    </div>
  );
}

export function PostSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden p-4">
      <div className="flex items-center space-x-3 mb-4">
        <ShimmerSkeleton className="w-10 h-10" rounded="full" />
        <div className="flex-1">
          <ShimmerSkeleton className="h-4 w-24 mb-2" />
          <ShimmerSkeleton className="h-3 w-16" />
        </div>
      </div>
      <ShimmerSkeleton className="h-48 w-full mb-4" rounded="lg" />
      <ShimmerSkeleton className="h-4 w-full mb-2" />
      <ShimmerSkeleton className="h-4 w-3/4" />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-32 bg-gradient-to-r from-gray-200 to-gray-300" />
      <div className="px-4 -mt-12">
        <ShimmerSkeleton className="w-24 h-24 border-4 border-white" rounded="full" />
      </div>
      <div className="px-4 mt-4 space-y-3">
        <ShimmerSkeleton className="h-6 w-32" />
        <ShimmerSkeleton className="h-4 w-48" />
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <ShimmerSkeleton className="h-40 w-full" rounded="none" />
      <div className="p-4">
        <ShimmerSkeleton className="h-5 w-3/4 mb-2" />
        <ShimmerSkeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

export { ShimmerSkeleton };
export default ShimmerSkeleton;
