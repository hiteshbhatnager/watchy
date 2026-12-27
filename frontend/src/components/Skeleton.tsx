export function VideoCardSkeleton() {
  return (
    <div className="space-y-2.5">
      <div className="aspect-video w-full animate-pulse rounded-xl bg-zinc-800/80" />
      <div className="flex gap-3">
        <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-zinc-800/80" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-4/5 animate-pulse rounded bg-zinc-800/80" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-800/80" />
        </div>
      </div>
    </div>
  );
}

export function VideoGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <VideoCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function WatchPageSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="aspect-video w-full animate-pulse rounded-xl bg-zinc-800/80" />
        <div className="h-6 w-2/3 animate-pulse rounded bg-zinc-800/80" />
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-zinc-800/80" />
            <div className="space-y-1.5">
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-800/80" />
              <div className="h-3 w-20 animate-pulse rounded bg-zinc-800/80" />
            </div>
          </div>
          <div className="h-9 w-36 animate-pulse rounded-full bg-zinc-800/80" />
        </div>
        <div className="h-24 w-full animate-pulse rounded-xl bg-zinc-800/60" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <div className="h-24 w-40 shrink-0 animate-pulse rounded-lg bg-zinc-800/80" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-full animate-pulse rounded bg-zinc-800/80" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800/80" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TweetListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-full bg-zinc-800/80" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-28 animate-pulse rounded bg-zinc-800/80" />
              <div className="h-3 w-20 animate-pulse rounded bg-zinc-800/80" />
            </div>
          </div>
          <div className="h-4 w-5/6 animate-pulse rounded bg-zinc-800/80" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-800/80" />
        </div>
      ))}
    </div>
  );
}
