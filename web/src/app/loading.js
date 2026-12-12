import { AnimeGridSkeleton } from '@/components/AnimeGrid';

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-56 rounded-[14px] bg-[#1B1530] animate-pulse" />
      <AnimeGridSkeleton count={18} />
    </div>
  );
}
