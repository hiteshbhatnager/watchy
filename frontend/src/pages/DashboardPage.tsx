import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, Pencil, Trash2, Video as VideoIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { dashboardService } from "../services/dashboard.service";
import { videoService } from "../services/video.service";
import { authService } from "../services/auth.service";
import { PasswordInput } from "../components/PasswordInput";
import { EmptyState } from "../components/EmptyState";
import type { ChannelStats, Video } from "../types";
import { formatViews, toWebpUrl } from "../utils/format";

export function DashboardPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<ChannelStats | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editThumb, setEditThumb] = useState<File | null>(null);

  const [fullname, setFullname] = useState(user?.fullname || "");
  const [email, setEmail] = useState(user?.email || "");
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confPass, setConfPass] = useState("");
  const [deletePass, setDeletePass] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    Promise.all([
      dashboardService.getChannelStats(),
      dashboardService.getChannelVideos(),
    ])
      .then(([statsRes, vidRes]) => {
        setStats(statsRes.data);
        setVideos(vidRes.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleTogglePublish = async (videoId: string) => {
    const res = await videoService.togglePublishStatus(videoId);
    setVideos((prev) =>
      prev.map((v) => (v._id === videoId ? res.data : v))
    );
  };

  const handleDeleteVideo = async (videoId: string) => {
    await videoService.deleteVideo(videoId);
    setVideos((prev) => prev.filter((v) => v._id !== videoId));
  };

  const handleSaveVideoEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingVideo) return;
    const fd = new FormData();
    fd.append("title", editTitle);
    fd.append("description", editDesc);
    if (editThumb) fd.append("thumbnail", editThumb);
    const res = await videoService.updateVideo(editingVideo._id, fd);
    setVideos((prev) =>
      prev.map((v) => (v._id === editingVideo._id ? res.data : v))
    );
    setEditingVideo(null);
    setEditThumb(null);
  };

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await authService.updateProfile({ fullname, email });
      setUser(res.data);
      setStatusMsg("Profile details updated.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update profile");
    }
  };

  const handleAvatarChange = async (file: File | null) => {
    if (!file) return;
    setErrorMsg("");
    const fd = new FormData();
    fd.append("avatar", file);
    const res = await authService.updateAvatar(fd);
    setUser(res.data);
    setStatusMsg("Avatar updated.");
  };

  const handleCoverChange = async (file: File | null) => {
    if (!file) return;
    setErrorMsg("");
    const fd = new FormData();
    fd.append("coverImage", file);
    const res = await authService.updateCover(fd);
    setUser(res.data);
    setStatusMsg("Cover image updated.");
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    try {
      await authService.changePassword({ oldPass, newPass, confPass });
      setOldPass("");
      setNewPass("");
      setConfPass("");
      setStatusMsg("Password changed successfully.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to change password");
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!deletePass) return;
    if (
      !window.confirm(
        "Are you sure? This will permanently delete your account, all uploaded videos, comments, tweets, playlists, and Cloudinary media."
      )
    ) {
      return;
    }

    setErrorMsg("");
    setDeletingAccount(true);
    try {
      await authService.deleteAccount(deletePass);
      setUser(null);
      navigate("/", { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete account"
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Creator Studio</h1>
        <Link
          to="/upload"
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
        >
          + Upload Video
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-zinc-800/80"
            />
          ))}
        </div>
      ) : (
        stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "Total Views", value: formatViews(stats.totalViews) },
              { label: "Subscribers", value: stats.totalSubscribers },
              { label: "Total Videos", value: stats.totalVideos },
              { label: "Total Likes", value: stats.totalLikes },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <p className="text-xs text-zinc-400">{card.label}</p>
                <p className="mt-1 text-2xl font-bold">{card.value}</p>
              </div>
            ))}
          </div>
        )
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Your Videos</h2>
        {loading ? (
          <div className="h-40 w-full animate-pulse rounded-xl bg-zinc-800/60" />
        ) : videos.length === 0 ? (
          <EmptyState
            icon={<VideoIcon className="h-6 w-6" />}
            title="No videos uploaded yet"
            description="Upload your first video to start growing your channel."
            actionLabel="Upload Video"
            actionTo="/upload"
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Video</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {videos.map((v) => (
                  <tr key={v._id} className="hover:bg-zinc-900/40">
                    <td className="px-4 py-3">
                      <Link
                        to={`/watch/${v._id}`}
                        className="flex items-center gap-3"
                      >
                        <img
                          src={toWebpUrl(v.thumbnail)}
                          alt={v.title}
                          loading="lazy"
                          decoding="async"
                          className="h-12 w-20 shrink-0 rounded object-cover"
                        />
                        <span className="font-medium hover:underline">
                          {v.title}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(v._id)}
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          v.isPublish
                            ? "bg-emerald-950 text-emerald-300"
                            : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {v.isPublish ? "Published" : "Private"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{v.views}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVideo(v);
                          setEditTitle(v.title);
                          setEditDesc(v.description || v.discription || "");
                        }}
                        className="mr-3 inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(v._id)}
                        className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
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
      </div>

      {editingVideo && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSaveVideoEdit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-700 bg-zinc-900 p-6"
          >
            <h3 className="text-lg font-semibold">Edit Video</h3>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                New Thumbnail (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setEditThumb(e.target.files?.[0] || null)}
                className="w-full text-xs text-zinc-300"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingVideo(null)}
                className="rounded-lg bg-zinc-800 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4 border-t border-zinc-800 pt-6">
        <h2 className="text-lg font-semibold">Account Settings</h2>
        {statusMsg && (
          <p className="rounded-lg bg-emerald-950/60 px-3 py-2 text-xs text-emerald-300">
            {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p className="rounded-lg bg-red-950/60 px-3 py-2 text-xs text-red-300">
            {errorMsg}
          </p>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleUpdateProfile}
            className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <h3 className="font-medium">Profile Details</h3>
            <input
              type="text"
              required
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-900"
            >
              Update Profile
            </button>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Update Avatar
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleAvatarChange(e.target.files?.[0] || null)}
                  className="w-full text-xs text-zinc-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Update Cover
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCoverChange(e.target.files?.[0] || null)}
                  className="w-full text-xs text-zinc-400"
                />
              </div>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <h3 className="font-medium">Change Password</h3>
            <PasswordInput
              required
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              placeholder="Current password"
            />
            <PasswordInput
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New password"
            />
            <PasswordInput
              required
              minLength={6}
              value={confPass}
              onChange={(e) => setConfPass(e.target.value)}
              placeholder="Confirm new password"
            />
            <button
              type="submit"
              className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-900"
            >
              Update Password
            </button>
          </form>
        </div>

        <form
          onSubmit={handleDeleteAccount}
          className="rounded-xl border border-red-900/70 bg-red-950/20 p-5"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-950 text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <h3 className="font-semibold text-red-300">
                  Danger Zone — Delete Account
                </h3>
                <p className="mt-0.5 text-xs text-zinc-300">
                  Permanently delete your account, channel, all videos, thumbnails,
                  comments, tweets, and playlists from both the database and
                  Cloudinary. This action cannot be undone.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[240px] flex-1">
                  <PasswordInput
                    required
                    value={deletePass}
                    onChange={(e) => setDeletePass(e.target.value)}
                    placeholder="Enter your current password to confirm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={deletingAccount || !deletePass}
                  className="h-10 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-50"
                >
                  {deletingAccount ? "Deleting Account..." : "Delete My Account"}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
