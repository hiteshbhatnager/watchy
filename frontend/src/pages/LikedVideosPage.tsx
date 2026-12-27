import { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { VideoCard } from "../components/VideoCard";
import { VideoGridSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import { likeService } from "../services/like.service";
import type { Video } from "../types";

export function LikedVideosPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    likeService
      .getLikedVideos()
      .then((res) => setVideos(res.data || []))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load liked videos")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold">Liked Videos</h1>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {loading ? (
        <VideoGridSkeleton count={8} />
      ) : videos.length === 0 ? (
        <EmptyState
          icon={<ThumbsUp className="h-6 w-6" />}
          title="No liked videos"
          description="Like videos while watching to save them to this list."
          actionLabel="Explore Videos"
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
