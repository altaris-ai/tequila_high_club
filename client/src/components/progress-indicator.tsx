import { motion } from 'framer-motion';

interface CircularProgressProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function CircularProgress({ 
  progress, 
  size = 40, 
  strokeWidth = 4,
  className = ''
}: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          style={{
            strokeDasharray: circumference,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-semibold text-gray-700">{Math.round(progress)}%</span>
      </div>
    </div>
  );
}

interface LinearProgressProps {
  progress: number;
  className?: string;
  showLabel?: boolean;
  color?: 'amber' | 'green' | 'blue' | 'red';
}

export function LinearProgress({ 
  progress, 
  className = '',
  showLabel = false,
  color = 'amber'
}: LinearProgressProps) {
  const colorClasses = {
    amber: 'bg-amber-500',
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    red: 'bg-red-500',
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          className={`h-full ${colorClasses[color]} rounded-full`}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
      {showLabel && (
        <div className="mt-1 text-xs text-gray-500 text-right">{Math.round(progress)}%</div>
      )}
    </div>
  );
}

interface UploadProgressProps {
  isUploading: boolean;
  progress: number;
  fileName?: string;
}

export function UploadProgress({ isUploading, progress, fileName }: UploadProgressProps) {
  if (!isUploading) return null;

  return (
    <motion.div
      className="fixed bottom-24 left-4 right-4 bg-white rounded-xl shadow-lg p-4 z-50"
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
    >
      <div className="flex items-center space-x-3">
        <CircularProgress progress={progress} size={36} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">
            {fileName || 'Uploading...'}
          </p>
          <p className="text-xs text-gray-500">
            {progress < 100 ? 'Please wait...' : 'Complete!'}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export function ScanningProgress({ isScanning }: { isScanning: boolean }) {
  if (!isScanning) return null;

  return (
    <motion.div
      className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <motion.p
        className="mt-4 text-white font-medium"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        Analyzing bottle...
      </motion.p>
    </motion.div>
  );
}
