import { Skeleton } from "@/components/ui/skeleton";

interface ContentSkeletonProps {
  variant?: "card" | "list" | "detail" | "grid";
  count?: number;
}

function CardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <Skeleton className="h-40 w-full rounded-lg" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex gap-2">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3 border-b">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
      <div className="flex gap-3 mt-4">
        <Skeleton className="h-10 w-24 rounded-lg" />
        <Skeleton className="h-10 w-24 rounded-lg" />
      </div>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="rounded-lg overflow-hidden">
      <Skeleton className="h-32 w-full" />
      <div className="p-2 space-y-1">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

const variants = { card: CardSkeleton, list: ListSkeleton, detail: DetailSkeleton, grid: GridSkeleton };

export function ContentSkeleton({ variant = "card", count = 3 }: ContentSkeletonProps) {
  const Component = variants[variant];
  const gridClass = variant === "grid" ? "grid grid-cols-2 gap-3 p-4" : variant === "card" ? "grid gap-4 p-4" : "divide-y";
  
  return (
    <div className={gridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <Component key={i} />
      ))}
    </div>
  );
}
