import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Video as VideoIcon } from "lucide-react";
import { VideoCard } from "../components/VideoCard";
import { VideoGridSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import { videoService } from "../services/video.service";
import type { Video } from "../types";

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [sortBy, setSortBy] = useState<"createdAt" | "views">("createdAt");
  const [page, setPage] = useState(1);
  const [videos, setVideos] = useState<Video[]>([]);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPrevPage, setHasPrevPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    videoService
      .getAllVideos({ page, limit: 12, query, sortBy, sortType: "desc" })
      .then((res) => {
        if (!active) return;
        setVideos(res.data.docs || []);
        setHasNextPage(Boolean(res.data.hasNextPage));
        setHasPrevPage(Boolean(res.data.hasPrevPage));
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load videos");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, query, sortBy]);

  const handleSortChange = (nextSort: "createdAt" | "views") => {
    setLoading(true);
    setPage(1);
    setSortBy(nextSort);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">
            {query ? `Search results for "${query}"` : "Recommended"}
          </h1>
          {query && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage(1);
                setSearchParams({});
              }}
              className="mt-1 text-xs text-rose-400 hover:underline"
            >
              Clear search
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSortChange("createdAt")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              sortBy === "createdAt"
                ? "bg-zinc-100 text-zinc-900"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            Newest
          </button>
          <button
            type="button"
            onClick={() => handleSortChange("views")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              sortBy === "views"
                ? "bg-zinc-100 text-zinc-900"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            Most Viewed
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <VideoGridSkeleton count={8} />
      ) : videos.length === 0 ? (
        <EmptyState
          icon={<VideoIcon className="h-6 w-6" />}
          title={query ? "No matching videos" : "No videos uploaded yet"}
          description={
            query
              ? `We couldn't find any videos matching "${query}".`
              : "Upload the first video to kickstart your Reelix feed."
          }
          actionLabel={query ? undefined : "Upload Video"}
          actionTo={query ? undefined : "/upload"}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      )}

      {(hasPrevPage || hasNextPage) && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={!hasPrevPage}
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.max(1, p - 1));
            }}
            className="rounded-lg border border-zinc-700 px-4 py-1.5 text-sm transition-colors hover:bg-zinc-800 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-zinc-400">Page {page}</span>
          <button
            type="button"
            disabled={!hasNextPage}
            onClick={() => {
              setLoading(true);
              setPage((p) => p + 1);
            }}
            className="rounded-lg border border-zinc-700 px-4 py-1.5 text-sm transition-colors hover:bg-zinc-800 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
