import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ThumbsUp, ListPlus, Pencil, Trash2, Check, MessageSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { videoService } from "../services/video.service";
import { commentService } from "../services/comment.service";
import { likeService } from "../services/like.service";
import { subscriptionService } from "../services/subscription.service";
import { playlistService } from "../services/playlist.service";
import { WatchPageSkeleton } from "../components/Skeleton";
import type { Comment, Playlist, Video } from "../types";
import { formatDuration, formatViews, timeAgo, toWebpUrl } from "../utils/format";

export function WatchPage() {
  const { videoId } = useParams<{ videoId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [video, setVideo] = useState<Video | null>(null);
  const [suggested, setSuggested] = useState<Video[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentPage, setCommentPage] = useState(1);
  const [hasMoreComments, setHasMoreComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!videoId) return;
    let active = true;

    Promise.all([
      videoService.getVideoById(videoId),
      commentService.getVideoComments(videoId, 1, 15),
      videoService.getAllVideos({ page: 1, limit: 10 }),
    ])
      .then(([vidRes, comRes, allRes]) => {
        if (!active) return;
        setVideo(vidRes.data);
        setComments(comRes.data.docs || []);
        setCommentPage(1);
        setHasMoreComments(Boolean(comRes.data.hasNextPage));
        setSuggested(
          (allRes.data.docs || []).filter((item) => item._id !== videoId)
        );
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load video");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [videoId]);

  const handleLoadMoreComments = async () => {
    if (!videoId || !hasMoreComments) return;
    const nextPage = commentPage + 1;
    const res = await commentService.getVideoComments(videoId, nextPage, 15);
    setComments((prev) => [...prev, ...(res.data.docs || [])]);
    setCommentPage(nextPage);
    setHasMoreComments(Boolean(res.data.hasNextPage));
  };

  // Optimistic Video Like
  const handleLikeVideo = async () => {
    if (!user) return navigate("/login");
    if (!video) return;
    const prevLiked = Boolean(video.isLiked);
    const prevCount = video.likesCount || 0;

    setVideo((prev) =>
      prev
        ? {
            ...prev,
            isLiked: !prevLiked,
            likesCount: Math.max(0, prevCount + (prevLiked ? -1 : 1)),
          }
        : prev
    );

    try {
      await likeService.toggleVideoLike(video._id);
    } catch {
      setVideo((prev) =>
        prev ? { ...prev, isLiked: prevLiked, likesCount: prevCount } : prev
      );
    }
  };

  // Optimistic Subscribe
  const handleSubscribe = async () => {
    if (!user) return navigate("/login");
    if (!video?.owner?._id) return;
    const prevSub = Boolean(video.isSubscribed);
    const prevCount = video.subscribersCount || 0;

    setVideo((prev) =>
      prev
        ? {
            ...prev,
            isSubscribed: !prevSub,
            subscribersCount: Math.max(0, prevCount + (prevSub ? -1 : 1)),
          }
        : prev
    );

    try {
      await subscriptionService.toggleSubscription(video.owner._id);
    } catch {
      setVideo((prev) =>
        prev
          ? { ...prev, isSubscribed: prevSub, subscribersCount: prevCount }
          : prev
      );
    }
  };

  const handleOpenPlaylists = async () => {
    if (!user) return navigate("/login");
    setShowPlaylistModal((prev) => !prev);
    const res = await playlistService.getUserPlaylists(user._id);
    setPlaylists(res.data || []);
  };

  const handleTogglePlaylistVideo = async (playlist: Playlist) => {
    if (!video) return;
    const hasVideo = playlist.videos.some(
      (v) => (typeof v === "string" ? v : v._id) === video._id
    );
    if (hasVideo) {
      await playlistService.removeVideoFromPlaylist(video._id, playlist._id);
    } else {
      await playlistService.addVideoToPlaylist(video._id, playlist._id);
    }
    if (user) {
      const res = await playlistService.getUserPlaylists(user._id);
      setPlaylists(res.data || []);
    }
  };

  const handleCreatePlaylistAndAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim() || !video || !user) return;
    const created = await playlistService.createPlaylist({
      name: newPlaylistName.trim(),
    });
    await playlistService.addVideoToPlaylist(video._id, created.data._id);
    setNewPlaylistName("");
    const res = await playlistService.getUserPlaylists(user._id);
    setPlaylists(res.data || []);
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    if (!videoId || !newComment.trim()) return;
    const res = await commentService.addComment(videoId, newComment.trim());
    setComments((prev) => [res.data, ...prev]);
    setNewComment("");
  };

  // Optimistic Comment Like
  const handleToggleCommentLike = async (commentId: string) => {
    if (!user) return navigate("/login");
    const target = comments.find((c) => c._id === commentId);
    if (!target) return;
    const prevLiked = Boolean(target.isLiked);
    const prevCount = target.likesCount || 0;

    setComments((prev) =>
      prev.map((c) =>
        c._id === commentId
          ? {
              ...c,
              isLiked: !prevLiked,
              likesCount: Math.max(0, prevCount + (prevLiked ? -1 : 1)),
            }
          : c
      )
    );

    try {
      await likeService.toggleCommentLike(commentId);
    } catch {
      setComments((prev) =>
        prev.map((c) =>
          c._id === commentId
            ? { ...c, isLiked: prevLiked, likesCount: prevCount }
            : c
        )
      );
    }
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    if (!editingText.trim()) return;
    const res = await commentService.editComment(commentId, editingText.trim());
    setComments((prev) =>
      prev.map((c) =>
        c._id === commentId ? { ...c, content: res.data.content } : c
      )
    );
    setEditingId(null);
    setEditingText("");
  };

  const handleDeleteComment = async (commentId: string) => {
    await commentService.deleteComment(commentId);
    setComments((prev) => prev.filter((c) => c._id !== commentId));
  };

  if (loading) {
    return <WatchPageSkeleton />;
  }

  if (error || !video) {
    return (
      <div className="rounded-xl border border-red-800 bg-red-950/40 p-6 text-sm text-red-300">
        {error || "Video not found."}
      </div>
    );
  }

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <video
          key={video._id}
          src={video.videoFile}
          poster={toWebpUrl(video.thumbnail)}
          controls
          autoPlay
          className="aspect-video w-full rounded-xl bg-black"
        />

        <h1 className="text-xl font-bold">{video.title}</h1>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            {video.owner?.userName ? (
              <Link to={`/c/${video.owner.userName}`}>
                <img
                  src={toWebpUrl(video.owner.avatar)}
                  alt={video.owner.fullname}
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-10 rounded-full object-cover"
                />
              </Link>
            ) : (
              <div className="h-10 w-10 rounded-full bg-zinc-800" />
            )}
            <div>
              {video.owner?.userName ? (
                <Link
                  to={`/c/${video.owner.userName}`}
                  className="font-semibold hover:text-zinc-200"
                >
                  {video.owner.fullname}
                </Link>
              ) : (
                <span className="font-semibold text-zinc-300">
                  Unknown Channel
                </span>
              )}
              <p className="text-xs text-zinc-400">
                {video.subscribersCount || 0} subscribers
              </p>
            </div>

            {video.owner?._id && user?._id !== video.owner._id && (
              <button
                type="button"
                onClick={handleSubscribe}
                className={`ml-3 rounded-full px-4 py-2 text-sm font-medium transition-transform active:scale-95 ${
                  video.isSubscribed
                    ? "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                    : "bg-white text-black hover:bg-zinc-200"
                }`}
              >
                {video.isSubscribed ? "Subscribed" : "Subscribe"}
              </button>
            )}
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={handleLikeVideo}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-95 ${
                video.isLiked
                  ? "bg-rose-600 text-white"
                  : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
            >
              <ThumbsUp className="h-4 w-4" />
              <span>{video.likesCount || 0}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPlaylists}
              className="flex items-center gap-2 rounded-full bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
            >
              <ListPlus className="h-4 w-4" />
              Save
            </button>

            {showPlaylistModal && (
              <div className="absolute right-0 top-12 z-20 w-64 rounded-xl border border-zinc-700 bg-zinc-900 p-3 shadow-2xl">
                <p className="mb-2 text-sm font-semibold">Save to playlist</p>
                <div className="max-h-44 space-y-1.5 overflow-y-auto">
                  {playlists.map((pl) => {
                    const checked = pl.videos.some(
                      (v) => (typeof v === "string" ? v : v._id) === video._id
                    );
                    return (
                      <button
                        key={pl._id}
                        type="button"
                        onClick={() => handleTogglePlaylistVideo(pl)}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm hover:bg-zinc-800"
                      >
                        <span className="truncate">{pl.name}</span>
                        {checked && <Check className="h-4 w-4 text-rose-400" />}
                      </button>
                    );
                  })}
                </div>
                <form
                  onSubmit={handleCreatePlaylistAndAdd}
                  className="mt-2 flex gap-1.5 border-t border-zinc-800 pt-2"
                >
                  <input
                    type="text"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="New playlist..."
                    className="w-full rounded bg-zinc-950 px-2 py-1 text-xs focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded bg-rose-600 px-2.5 py-1 text-xs font-medium text-white"
                  >
                    Add
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-zinc-900 p-4 text-sm">
          <p className="font-medium text-zinc-200">
            {formatViews(video.views)} views • {timeAgo(video.createdAt)}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-zinc-300">
            {video.description || video.discription}
          </p>
        </div>

        <div className="space-y-4 pt-2">
          <h2 className="text-lg font-semibold">
            {comments.length} Comments
          </h2>

          <form onSubmit={handleAddComment} className="flex gap-3">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={
                user ? "Add a comment..." : "Sign in to add a comment"
              }
              className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newComment.trim()}
              className="rounded-full bg-rose-600 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-40"
            >
              Comment
            </button>
          </form>

          {comments.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 text-sm text-zinc-400">
              <MessageSquare className="h-4 w-4" />
              No comments yet. Be the first to share your thoughts!
            </div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment._id} className="flex gap-3">
                  <img
                    src={toWebpUrl(comment.owner?.avatar)}
                    alt={comment.owner?.fullname}
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-zinc-200">
                        @{comment.owner?.userName}
                      </span>
                      <span className="text-zinc-400">
                        {timeAgo(comment.createdAt)}
                      </span>
                    </div>

                    {editingId === comment._id ? (
                      <div className="mt-1 flex gap-2">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveCommentEdit(comment._id)}
                          className="rounded bg-rose-600 px-3 py-1 text-xs text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded bg-zinc-800 px-3 py-1 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-sm text-zinc-200">{comment.content}</p>
                    )}

                    <div className="mt-1.5 flex items-center gap-4 text-xs text-zinc-400">
                      <button
                        type="button"
                        onClick={() => handleToggleCommentLike(comment._id)}
                        className={`flex items-center gap-1 transition-transform active:scale-95 hover:text-white ${
                          comment.isLiked ? "text-rose-400" : ""
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span>{comment.likesCount || 0}</span>
                      </button>

                      {user?._id === comment.owner?._id && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(comment._id);
                              setEditingText(comment.content);
                            }}
                            className="flex items-center gap-1 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment._id)}
                            className="flex items-center gap-1 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {hasMoreComments && (
                <button
                  type="button"
                  onClick={handleLoadMoreComments}
                  className="rounded-lg border border-zinc-700 px-4 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
                >
                  Load more comments
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Up Next
        </h2>
        {suggested.map((item) => (
          <Link
            key={item._id}
            to={`/watch/${item._id}`}
            onClick={() => setLoading(true)}
            className="flex gap-3 rounded-xl p-1.5 transition-colors hover:bg-zinc-900"
          >
            <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
              <img
                src={toWebpUrl(item.thumbnail)}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[11px]">
                {formatDuration(item.duration)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-medium text-zinc-100">
                {item.title}
              </p>
              <p className="mt-1 truncate text-xs text-zinc-400">
                {item.owner?.fullname || "Unknown Channel"}
              </p>
              <p className="text-xs text-zinc-400">
                {formatViews(item.views)} views
              </p>
            </div>
          </Link>
        ))}
      </aside>
    </section>
  );
}
