import Skeleton from "react-loading-skeleton";

export function ReaderSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Skeleton height={86} borderRadius={16} />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={420} borderRadius={12} />
      ))}
    </div>
  );
}
