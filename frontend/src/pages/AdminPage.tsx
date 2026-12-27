import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { adminService } from "../services/admin.service";
import type {
  AdminComment,
  AdminOverview,
  Playlist,
  Tweet,
  User,
  Video,
} from "../types";
import { timeAgo, toWebpUrl } from "../utils/format";

type AdminTab = "users" | "videos" | "tweets" | "comments" | "playlists";

export function AdminPage() {
  const { user: currentAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>("users");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const loadOverview = async () => {
    const res = await adminService.getOverview();
    setOverview(res.data);
  };

  const loadTab = async (activeTab: AdminTab, q = "") => {
    setLoading(true);
    try {
      if (activeTab === "users") {
        const res = await adminService.getUsers(1, q);
        setUsers(res.data.docs || []);
      } else if (activeTab === "videos") {
        const res = await adminService.getVideos(1, q);
        setVideos(res.data.docs || []);
      } else if (activeTab === "tweets") {
        const res = await adminService.getTweets(1, q);
        setTweets(res.data.docs || []);
      } else if (activeTab === "comments") {
        const res = await adminService.getComments(1, q);
        setComments(res.data.docs || []);
      } else {
        const res = await adminService.getPlaylists(1);
        setPlaylists(res.data.docs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  useEffect(() => {
    void loadTab(tab, "");
  }, [tab]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void loadTab(tab, search.trim());
  };

  const handleRoleChange = async (
    userId: string,
    role: "user" | "moderator" | "admin"
  ) => {
    const res = await adminService.updateUserRole(userId, role);
    setUsers((prev) => prev.map((u) => (u._id === userId ? res.data : u)));
    setNotice(`Updated @${res.data.userName} role to ${role}.`);
  };

  const handleToggleBlock = async (userId: string) => {
    const res = await adminService.toggleBlockUser(userId);
    setUsers((prev) => prev.map((u) => (u._id === userId ? res.data : u)));
    setNotice(res.message);
    void loadOverview();
  };

  const handleDeleteUser = async (target: User) => {
    if (!window.confirm(`Delete @${target.userName} and all their content?`)) {
      return;
    }
    await adminService.deleteUser(target._id);
    setUsers((prev) => prev.filter((u) => u._id !== target._id));
    setNotice(`Deleted user @${target.userName}.`);
    void loadOverview();
  };

  const handleToggleVideoPublish = async (videoId: string) => {
    const res = await adminService.toggleVideoPublish(videoId);
    setVideos((prev) => prev.map((v) => (v._id === videoId ? res.data : v)));
    setNotice("Video visibility updated.");
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!window.confirm("Delete this video permanently?")) return;
    await adminService.deleteVideo(videoId);
    setVideos((prev) => prev.filter((v) => v._id !== videoId));
    setNotice("Video deleted.");
    void loadOverview();
  };

  const handleDeleteTweet = async (tweetId: string) => {
    await adminService.deleteTweet(tweetId);
    setTweets((prev) => prev.filter((t) => t._id !== tweetId));
    setNotice("Post deleted.");
    void loadOverview();
  };

  const handleDeleteComment = async (commentId: string) => {
    await adminService.deleteComment(commentId);
    setComments((prev) => prev.filter((c) => c._id !== commentId));
    setNotice("Comment deleted.");
    void loadOverview();
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    await adminService.deletePlaylist(playlistId);
    setPlaylists((prev) => prev.filter((p) => p._id !== playlistId));
    setNotice("Playlist deleted.");
    void loadOverview();
  };

  const handleCleanupOrphans = async () => {
    const res = await adminService.cleanupOrphans();
    setNotice(res.message);
    void loadOverview();
    void loadTab(tab, search.trim());
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Control Panel</h1>
            <p className="text-xs text-zinc-400">
              Manage all users, roles, videos, posts, comments, and playlists.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCleanupOrphans}
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-rose-500 hover:bg-zinc-700"
        >
          Clean Orphaned Videos &amp; Data
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-800 bg-emerald-950/50 px-4 py-2.5 text-sm text-emerald-300">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Users", value: overview.counts.totalUsers },
            { label: "Blocked", value: overview.counts.blockedUsers },
            { label: "Videos", value: overview.counts.totalVideos },
            { label: "Posts / Tweets", value: overview.counts.totalTweets },
            { label: "Comments", value: overview.counts.totalComments },
            { label: "Playlists", value: overview.counts.totalPlaylists },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
            >
              <p className="text-xs text-zinc-400">{stat.label}</p>
              <p className="mt-1 text-2xl font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "users", label: "Users" },
              { key: "videos", label: "Videos" },
              { key: "tweets", label: "Posts / Tweets" },
              { key: "comments", label: "Comments" },
              { key: "playlists", label: "Playlists" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setSearch("");
                setTab(item.key);
              }}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                tab === item.key
                  ? "bg-rose-600 text-white"
                  : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab !== "playlists" && (
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${tab}...`}
                className="rounded-lg border border-zinc-700 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-400 focus:border-rose-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-zinc-800 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-700"
            >
              Filter
            </button>
          </form>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-zinc-900"
            />
          ))}
        </div>
      ) : (
        <>
          {tab === "users" && (
            <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {users.map((u) => {
                    const isSelf = u._id === currentAdmin?._id;
                    return (
                      <tr key={u._id} className="hover:bg-zinc-900/70">
                        <td className="px-4 py-3">
                          <Link
                            to={`/c/${u.userName}`}
                            className="flex items-center gap-3"
                          >
                            <img
                              src={toWebpUrl(u.avatar)}
                              alt={u.fullname}
                              loading="lazy"
                              className="h-9 w-9 rounded-full object-cover"
                            />
                            <div>
                              <p className="font-semibold text-white">
                                {u.fullname}
                              </p>
                              <p className="text-xs text-zinc-400">
                                @{u.userName}
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-zinc-300">{u.email}</td>
                        <td className="px-4 py-3">
                          <select
                            disabled={isSelf}
                            value={u.role || "user"}
                            onChange={(e) =>
                              handleRoleChange(
                                u._id,
                                e.target.value as "user" | "moderator" | "admin"
                              )
                            }
                            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-white disabled:opacity-50"
                          >
                            <option value="user">user</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              u.isBlocked
                                ? "bg-red-950 text-red-300"
                                : "bg-emerald-950 text-emerald-300"
                            }`}
                          >
                            {u.isBlocked ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {!isSelf && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleBlock(u._id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700"
                              >
                                {u.isBlocked ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                    Unblock
                                  </>
                                ) : (
                                  <>
                                    <Ban className="h-3.5 w-3.5 text-amber-400" />
                                    Block
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-950 px-2.5 py-1 text-xs text-red-300 hover:bg-red-900"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === "videos" && (
            <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Video</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Views</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {videos.map((v) => (
                    <tr key={v._id} className="hover:bg-zinc-900/70">
                      <td className="px-4 py-3">
                        <Link
                          to={`/watch/${v._id}`}
                          className="flex items-center gap-3"
                        >
                          <img
                            src={toWebpUrl(v.thumbnail)}
                            alt={v.title}
                            loading="lazy"
                            className="h-11 w-20 shrink-0 rounded object-cover"
                          />
                          <span className="font-medium text-white hover:text-rose-400">
                            {v.title}
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {v.owner?.userName ? `@${v.owner.userName}` : "Unknown"}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">{v.views}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleVideoPublish(v._id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                            v.isPublish
                              ? "bg-emerald-950 text-emerald-300"
                              : "bg-zinc-800 text-zinc-300"
                          }`}
                        >
                          {v.isPublish ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Public
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Hidden
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteVideo(v._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-950 px-2.5 py-1 text-xs text-red-300 hover:bg-red-900"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "tweets" && (
            <div className="space-y-3">
              {tweets.length === 0 ? (
                <p className="text-sm text-zinc-400">No posts found.</p>
              ) : (
                tweets.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4"
                  >
                    <div>
                      <p className="text-xs text-zinc-400">
                        <span className="font-semibold text-white">
                          @{t.owner?.userName || "unknown"}
                        </span>{" "}
                        • {timeAgo(t.createdAt)}
                      </p>
                      <p className="mt-1.5 text-sm text-zinc-200">{t.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTweet(t._id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-950 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "comments" && (
            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="text-sm text-zinc-400">No comments found.</p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c._id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4"
                  >
                    <div>
                      <p className="text-xs text-zinc-400">
                        <span className="font-semibold text-white">
                          @{c.owner?.userName || "unknown"}
                        </span>{" "}
                        on{" "}
                        <span className="text-zinc-300">
                          {c.video?.title || "deleted video"}
                        </span>{" "}
                        • {timeAgo(c.createdAt)}
                      </p>
                      <p className="mt-1.5 text-sm text-zinc-200">{c.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(c._id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-950 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "playlists" && (
            <div className="space-y-3">
              {playlists.length === 0 ? (
                <p className="text-sm text-zinc-400">No playlists found.</p>
              ) : (
                playlists.map((pl) => (
                  <div
                    key={pl._id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4"
                  >
                    <div>
                      <Link
                        to={`/playlist/${pl._id}`}
                        className="font-semibold text-white hover:text-rose-400"
                      >
                        {pl.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Owner:{" "}
                        {typeof pl.owner === "object"
                          ? `@${pl.owner.userName}`
                          : "Unknown"}{" "}
                        • {pl.videos?.length || 0} videos
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePlaylist(pl._id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-950 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
