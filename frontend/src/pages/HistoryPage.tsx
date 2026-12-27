import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { VideoCard } from "../components/VideoCard";
import { VideoGridSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import { authService } from "../services/auth.service";
import type { Video } from "../types";

export function HistoryPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    authService
      .getWatchHistory()
      .then((res) => setVideos(res.data || []))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load history")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold">Watch History</h1>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {loading ? (
        <VideoGridSkeleton count={8} />
      ) : videos.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No watch history"
          description="Videos you watch will show up right here."
          actionLabel="Browse Videos"
          actionTo="/"
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      )}
    </section>
  );
}
