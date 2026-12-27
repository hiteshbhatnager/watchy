import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ListVideo, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { playlistService } from "../services/playlist.service";
import { EmptyState } from "../components/EmptyState";
import type { Playlist } from "../types";
import { formatDuration, formatViews, toWebpUrl } from "../utils/format";

export function PlaylistDetailPage() {
  const { playlistId } = useParams<{ playlistId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!playlistId) return;
    playlistService
      .getPlaylistById(playlistId)
      .then((res) => {
        setPlaylist(res.data);
        setName(res.data.name);
        setDescription(res.data.description || "");
      })
      .finally(() => setLoading(false));
  }, [playlistId]);

  const ownerId =
    typeof playlist?.owner === "string"
      ? playlist.owner
      : playlist?.owner?._id;
  const isOwner = Boolean(user && ownerId && user._id === ownerId);

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!playlistId) return;
    const res = await playlistService.updatePlaylist(playlistId, {
      name,
      description,
    });
    setPlaylist((prev) =>
      prev ? { ...prev, name: res.data.name, description: res.data.description } : prev
    );
    setEditing(false);
  };

  const handleRemoveVideo = async (videoId: string) => {
    if (!playlistId) return;
    await playlistService.removeVideoFromPlaylist(videoId, playlistId);
    setPlaylist((prev) =>
      prev
        ? { ...prev, videos: prev.videos.filter((v) => v._id !== videoId) }
        : prev
    );
  };

  const handleDeletePlaylist = async () => {
    if (!playlistId) return;
    await playlistService.deletePlaylist(playlistId);
    navigate("/playlists");
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 w-full animate-pulse rounded-2xl bg-zinc-800/80" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-zinc-800/60" />
      </div>
    );
  }
  if (!playlist) return <p className="text-sm text-red-400">Playlist not found.</p>;

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        {editing ? (
          <form onSubmit={handleUpdate} className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-rose-600 px-4 py-1.5 text-sm text-white"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg bg-zinc-800 px-4 py-1.5 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{playlist.name}</h1>
              <p className="mt-1 text-sm text-zinc-400">
                {playlist.description || "No description"}
              </p>
              <p className="mt-2 text-xs text-zinc-500">
                {playlist.videos.length} videos
              </p>
            </div>
            {isOwner && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs hover:bg-zinc-700"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDeletePlaylist}
                  className="rounded-lg bg-red-950 px-3 py-1.5 text-xs text-red-300 hover:bg-red-900"
                >
                  Delete Playlist
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {playlist.videos.length === 0 ? (
        <EmptyState
          icon={<ListVideo className="h-6 w-6" />}
          title="Playlist is empty"
          description="Use the Save button on any video to add it to this playlist."
          actionLabel="Explore Videos"
          actionTo="/"
        />
      ) : (
        <div className="space-y-3">
          {playlist.videos.map((video) => (
            <div
              key={video._id}
              className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3"
            >
              <Link to={`/watch/${video._id}`} className="flex min-w-0 flex-1 gap-3">
                <div className="relative h-20 w-36 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                  <img
                    src={toWebpUrl(video.thumbnail)}
                    alt={video.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[11px]">
                    {formatDuration(video.duration)}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-medium">{video.title}</h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {video.owner?.fullname || "Unknown Channel"} •{" "}
                    {formatViews(video.views)} views
                  </p>
                </div>
              </Link>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => handleRemoveVideo(video._id)}
                  className="rounded-lg p-2 text-red-400 hover:bg-zinc-800"
                  title="Remove from playlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
