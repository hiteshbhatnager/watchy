import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageSquare, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { tweetService } from "../services/tweet.service";
import { likeService } from "../services/like.service";
import { TweetListSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import type { Tweet } from "../types";
import { timeAgo, toWebpUrl } from "../utils/format";

export function TweetsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPrevPage, setHasPrevPage] = useState(false);
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    tweetService
      .getAllTweets(page, 15)
      .then((res) => {
        if (!active) return;
        setTweets(res.data.docs || []);
        setHasNextPage(Boolean(res.data.hasNextPage));
        setHasPrevPage(Boolean(res.data.hasPrevPage));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    if (!content.trim()) return;
    const res = await tweetService.createTweet(content.trim());
    setTweets((prev) => [res.data, ...prev]);
    setContent("");
  };

  // Optimistic Tweet Like
  const handleLike = async (tweetId: string) => {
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

  const handleSaveEdit = async (tweetId: string) => {
    if (!editText.trim()) return;
    const res = await tweetService.updateTweet(tweetId, editText.trim());
    setTweets((prev) =>
      prev.map((t) =>
        t._id === tweetId ? { ...t, content: res.data.content } : t
      )
    );
    setEditingId(null);
    setEditText("");
  };

  const handleDelete = async (tweetId: string) => {
    await tweetService.deleteTweet(tweetId);
    setTweets((prev) => prev.filter((t) => t._id !== tweetId));
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">Community Tweets</h1>

      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
      >
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={
            user ? "What's on your mind?" : "Sign in to post a tweet..."
          }
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm focus:border-rose-500 focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!content.trim()}
            className="rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-rose-500 disabled:opacity-40"
          >
            Post Tweet
          </button>
        </div>
      </form>

      {loading ? (
        <TweetListSkeleton count={4} />
      ) : tweets.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No tweets yet"
          description="Be the first creator to post a community update."
        />
      ) : (
        <div className="space-y-4">
          {tweets.map((tweet) => (
            <article
              key={tweet._id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
            >
              <div className="flex items-center gap-3">
                <Link to={`/c/${tweet.owner?.userName}`}>
                  <img
                    src={toWebpUrl(tweet.owner?.avatar)}
                    alt={tweet.owner?.fullname}
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-9 rounded-full object-cover"
                  />
                </Link>
                <div>
                  <Link
                    to={`/c/${tweet.owner?.userName}`}
                    className="text-sm font-semibold hover:underline"
                  >
                    {tweet.owner?.fullname}
                  </Link>
                  <p className="text-xs text-zinc-400">
                    @{tweet.owner?.userName} • {timeAgo(tweet.createdAt)}
                  </p>
                </div>
              </div>

              {editingId === tweet._id ? (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(tweet._id)}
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
                <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-200">
                  {tweet.content}
                </p>
              )}

              <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
                <button
                  type="button"
                  onClick={() => handleLike(tweet._id)}
                  className={`flex items-center gap-1.5 transition-transform active:scale-95 ${
                    tweet.isLiked ? "text-rose-400" : "hover:text-white"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>{tweet.likesCount || 0}</span>
                </button>

                {user?._id === tweet.owner?._id && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(tweet._id);
                        setEditText(tweet.content);
                      }}
                      className="flex items-center gap-1 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tweet._id)}
                      className="flex items-center gap-1 text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {(hasPrevPage || hasNextPage) && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={!hasPrevPage}
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.max(1, p - 1));
            }}
            className="rounded-lg border border-zinc-700 px-4 py-1.5 text-sm disabled:opacity-40"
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
            className="rounded-lg border border-zinc-700 px-4 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
