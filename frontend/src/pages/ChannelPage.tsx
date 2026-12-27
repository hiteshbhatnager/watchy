import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ListVideo, MessageSquare, ThumbsUp, Video as VideoIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/auth.service";
import { videoService } from "../services/video.service";
import { playlistService } from "../services/playlist.service";
import { tweetService } from "../services/tweet.service";
import { subscriptionService } from "../services/subscription.service";
import { likeService } from "../services/like.service";
import { VideoCard } from "../components/VideoCard";
import { VideoGridSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import type { ChannelProfile, Playlist, Tweet, Video } from "../types";
import { timeAgo, toWebpUrl } from "../utils/format";

export function ChannelPage() {
  const { userName } = useParams<{ userName: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [channel, setChannel] = useState<ChannelProfile | null>(null);
  const [tab, setTab] = useState<"videos" | "playlists" | "tweets">("videos");
  const [videos, setVideos] = useState<Video[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [tweetInput, setTweetInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userName) return;
    let active = true;

    authService
      .getChannelProfile(userName)
      .then(async (res) => {
        if (!active) return;
        const prof = res.data;
        setChannel(prof);

        const [vidRes, plRes, twRes] = await Promise.all([
          videoService.getAllVideos({ userId: prof._id, limit: 30 }),
          playlistService.getUserPlaylists(prof._id),
          tweetService.getUserTweets(prof._id),
        ]);
        if (!active) return;
        setVideos(vidRes.data.docs || []);
        setPlaylists(plRes.data || []);
        setTweets(twRes.data || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load channel");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userName]);

  // Optimistic Subscribe
  const handleToggleSubscribe = async () => {
    if (!user) return navigate("/login");
    if (!channel) return;
    const prevSub = channel.isSubscribed;
    const prevCount = channel.subscriberCount;

    setChannel((prev) =>
      prev
        ? {
            ...prev,
            isSubscribed: !prevSub,
            subscriberCount: Math.max(0, prevCount + (prevSub ? -1 : 1)),
          }
        : prev
    );

    try {
      await subscriptionService.toggleSubscription(channel._id);
    } catch {
      setChannel((prev) =>
        prev
          ? { ...prev, isSubscribed: prevSub, subscriberCount: prevCount }
          : prev
      );
    }
  };

  const handlePostTweet = async (e: FormEvent) => {
    e.preventDefault();
    if (!tweetInput.trim()) return;
    const res = await tweetService.createTweet(tweetInput.trim());
    setTweets((prev) => [res.data, ...prev]);
    setTweetInput("");
  };

  // Optimistic Tweet Like
  const handleLikeTweet = async (tweetId: string) => {
    if (!user) return navigate("/login");
    const target = tweets.find((t) => t._id === tweetId);
    if (!target) return;
    const prevLiked = Boolean(target.isLiked);
    const prevCount = target.likesCount || 0;

    setTweets((prev) =>
      prev.map((t) =>
        t._id === tweetId
          ? {
              ...t,
              isLiked: !prevLiked,
              likesCount: Math.max(0, prevCount + (prevLiked ? -1 : 1)),
            }
          : t
      )
    );

    try {
      await likeService.toggleTweetLike(tweetId);
    } catch {
      setTweets((prev) =>
        prev.map((t) =>
          t._id === tweetId
            ? { ...t, isLiked: prevLiked, likesCount: prevCount }
            : t
        )
      );
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 w-full animate-pulse rounded-2xl bg-zinc-800/80" />
        <VideoGridSkeleton count={4} />
      </div>
    );
  }

  if (error || !channel) {
    return <p className="text-sm text-red-400">{error || "Channel not found"}</p>;
  }

  const isOwner = user?._id === channel._id;

  return (
    <section className="space-y-6">
      {channel.coverImage ? (
        <img
          src={toWebpUrl(channel.coverImage)}
          alt={channel.fullname}
          loading="lazy"
          decoding="async"
          className="h-44 w-full rounded-2xl object-cover sm:h-56"
        />
      ) : (
        <div className="h-36 w-full rounded-2xl bg-gradient-to-r from-zinc-800 to-zinc-900" />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={toWebpUrl(channel.avatar)}
            alt={channel.fullname}
            loading="lazy"
            decoding="async"
            className="h-20 w-20 rounded-full border-2 border-zinc-800 object-cover"
          />
          <div>
            <h1 className="text-2xl font-bold">{channel.fullname}</h1>
            <p className="text-sm text-zinc-400">
              @{channel.userName} • {channel.subscriberCount} subscribers •{" "}
              {channel.channelSubscribedToCount} subscribed
            </p>
          </div>
        </div>

        {isOwner ? (
          <Link
            to="/dashboard"
            className="rounded-full bg-zinc-800 px-5 py-2 text-sm font-medium hover:bg-zinc-700"
          >
            Manage Channel
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleToggleSubscribe}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-transform active:scale-95 ${
              channel.isSubscribed
                ? "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                : "bg-white text-black hover:bg-zinc-200"
            }`}
          >
            {channel.isSubscribed ? "Subscribed" : "Subscribe"}
          </button>
        )}
      </div>

      <div className="flex gap-6 border-b border-zinc-800">
        {(["videos", "playlists", "tweets"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`border-b-2 pb-2.5 text-sm font-medium capitalize transition-colors ${
              tab === key
                ? "border-white text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {key}
          </button>
        ))}
      </div>

      {tab === "videos" && (
        videos.length === 0 ? (
          <EmptyState
            icon={<VideoIcon className="h-6 w-6" />}
            title="No videos yet"
            description="This channel hasn't published any videos yet."
            actionLabel={isOwner ? "Upload Video" : undefined}
            actionTo={isOwner ? "/upload" : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((v) => (
              <VideoCard key={v._id} video={v} />
            ))}
          </div>
        )
      )}

      {tab === "playlists" && (
        playlists.length === 0 ? (
          <EmptyState
            icon={<ListVideo className="h-6 w-6" />}
            title="No playlists yet"
            description="Playlists created by this channel will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {playlists.map((pl) => (
              <Link
                key={pl._id}
                to={`/playlist/${pl._id}`}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-zinc-600"
              >
                <h3 className="font-semibold">{pl.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                  {pl.description || "No description"}
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  {pl.videos?.length || 0} videos
                </p>
              </Link>
            ))}
          </div>
        )
      )}

      {tab === "tweets" && (
        <div className="max-w-2xl space-y-4">
          {isOwner && (
            <form onSubmit={handlePostTweet} className="flex gap-2">
              <input
                type="text"
                value={tweetInput}
                onChange={(e) => setTweetInput(e.target.value)}
                placeholder="Share a community update..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white"
              >
                Post
              </button>
            </form>
          )}
          {tweets.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" />}
              title="No community posts"
              description="Updates from this channel will show up here."
            />
          ) : (
            tweets.map((tweet) => (
              <div
                key={tweet._id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-200">
                    {tweet.owner?.fullname || channel.fullname}
                  </span>
                  <span>• {timeAgo(tweet.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-zinc-200">{tweet.content}</p>
                <button
                  type="button"
                  onClick={() => handleLikeTweet(tweet._id)}
                  className={`mt-3 flex items-center gap-1.5 text-xs transition-transform active:scale-95 ${
                    tweet.isLiked ? "text-rose-400" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>{tweet.likesCount || 0}</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
