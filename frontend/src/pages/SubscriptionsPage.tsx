import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { subscriptionService } from "../services/subscription.service";
import { VideoCard } from "../components/VideoCard";
import { VideoGridSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import type { Video, VideoOwner } from "../types";
import { toWebpUrl } from "../utils/format";

export function SubscriptionsPage() {
  const { user } = useAuth();
  const [channels, setChannels] = useState<VideoOwner[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      subscriptionService.getSubscribedChannels(user._id),
      subscriptionService.getSubscribedFeed(),
    ])
      .then(([chRes, vidRes]) => {
        setChannels(chRes.data || []);
        setVideos(vidRes.data || []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <section className="space-y-6">
      <h1 className="text-xl font-semibold">Subscriptions</h1>

      {loading ? (
        <VideoGridSkeleton count={8} />
      ) : (
        <>
          {channels.length > 0 && (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {channels.map((ch) => (
                <Link
                  key={ch._id}
                  to={`/c/${ch.userName}`}
                  className="flex shrink-0 flex-col items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 transition-colors hover:border-zinc-600"
                >
                  <img
                    src={toWebpUrl(ch.avatar)}
                    alt={ch.fullname}
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <span className="text-xs font-medium">{ch.fullname}</span>
                </Link>
              ))}
            </div>
          )}

          {videos.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No subscription videos yet"
              description="Subscribe to creators to see their latest uploads here."
              actionLabel="Discover Creators"
              actionTo="/"
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {videos.map((v) => (
                <VideoCard key={v._id} video={v} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
