import type { Video } from "../types";

export function VideoCard({ video }: { video: Video }) {
  return (
    <article className="rounded border p-3">
      <img
        src={video.thumbnail}
        alt={video.title}
        className="aspect-video w-full rounded object-cover"
      />
      <h3 className="mt-2 font-medium">{video.title}</h3>
      <p className="text-sm text-gray-500">
        {video.owner?.fullname} • {video.views} views
      </p>
    </article>
  );
}
