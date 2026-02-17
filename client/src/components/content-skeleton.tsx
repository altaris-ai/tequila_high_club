interface ContentSkeletonProps {
  type?: 'card' | 'list' | 'grid';
  count?: number;
}

export default function ContentSkeleton({ type = 'card', count = 3 }: ContentSkeletonProps) {
  if (type === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-4 p-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-xl h-40 mb-2" />
            <div className="h-3 bg-gray-200 rounded w-3/4 mb-1" />
            <div className="h-2.5 bg-gray-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }
  if (type === 'list') {
    return (
      <div className="space-y-3 p-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="animate-pulse flex items-center gap-3 p-3 bg-white rounded-lg">
            <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0" />
            <div className="flex-1">
              <div className="h-3.5 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-2.5 bg-gray-200 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-4 p-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse bg-white rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full" />
            <div className="flex-1">
              <div className="h-3.5 bg-gray-200 rounded w-1/3 mb-2" />
              <div className="h-2.5 bg-gray-200 rounded w-1/4" />
            </div>
          </div>
          <div className="h-3 bg-gray-200 rounded w-full mb-2" />
          <div className="h-3 bg-gray-200 rounded w-4/5" />
        </div>
      ))}
    </div>
  );
}
