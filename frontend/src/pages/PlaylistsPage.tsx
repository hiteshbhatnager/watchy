import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ListVideo, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { playlistService } from "../services/playlist.service";
import { EmptyState } from "../components/EmptyState";
import type { Playlist } from "../types";

export function PlaylistsPage() {
  const { user } = useAuth();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    playlistService
      .getUserPlaylists(user._id)
      .then((res) => setPlaylists(res.data || []))
      .finally(() => setLoading(false));
  }, [user]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await playlistService.createPlaylist({
      name: name.trim(),
      description: description.trim(),
    });
    setPlaylists((prev) => [res.data, ...prev]);
    setName("");
    setDescription("");
  };

  const handleDelete = async (playlistId: string) => {
    await playlistService.deletePlaylist(playlistId);
    setPlaylists((prev) => prev.filter((p) => p._id !== playlistId));
  };

  return (
    <section className="space-y-6">
      <h1 className="text-xl font-semibold">Your Playlists</h1>

      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
      >
        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-xs text-zinc-400">Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Watch later, Favorites..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs text-zinc-400">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-500"
        >
          Create Playlist
        </button>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl bg-zinc-800/80"
            />
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <EmptyState
          icon={<ListVideo className="h-6 w-6" />}
          title="No playlists yet"
          description="Create your first playlist above to organize favorite videos."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => (
            <div
              key={pl._id}
              className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-zinc-700"
            >
              <Link to={`/playlist/${pl._id}`} className="block">
                <h3 className="text-base font-semibold hover:text-rose-400">
                  {pl.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                  {pl.description || "No description"}
                </p>
              </Link>
              <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
                <span>{pl.videos?.length || 0} videos</span>
                <button
                  type="button"
                  onClick={() => handleDelete(pl._id)}
                  className="flex items-center gap-1 text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
