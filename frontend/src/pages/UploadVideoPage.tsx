import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { videoService } from "../services/video.service";

export function UploadVideoPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublish, setIsPublish] = useState(true);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      setError("Please choose a video file to upload.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("isPublish", String(isPublish));
      formData.append("video", videoFile);
      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      const res = await videoService.uploadVideo(formData);
      navigate(`/watch/${res.data._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload video");
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900 p-7 shadow-xl">
      <h1 className="text-2xl font-bold text-white">Upload Video</h1>
      <p className="mt-1 text-sm text-zinc-300">
        Publish a new video to your channel.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-zinc-300">Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video title"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-zinc-300">
            Description *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell viewers about your video..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-zinc-300">
              Video File *
            </label>
            <input
              type="file"
              accept="video/*"
              required
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-zinc-100 hover:file:bg-zinc-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-zinc-300">
              Thumbnail Image (optional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
              className="w-full text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-zinc-100 hover:file:bg-zinc-700"
            />
            <p className="mt-1 text-xs text-zinc-400">
              If skipped, the first frame of your video is used automatically.
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={isPublish}
            onChange={(e) => setIsPublish(e.target.checked)}
            className="h-4 w-4 rounded"
          />
          Publish video immediately
        </label>

        <button
          type="submit"
          disabled={uploading}
          className="rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
        >
          {uploading ? "Uploading to Cloudinary..." : "Upload Video"}
        </button>
      </form>
    </section>
  );
}
