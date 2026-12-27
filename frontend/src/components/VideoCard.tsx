import { Link } from "react-router-dom";
import type { Video } from "../types";
import {
  formatDuration,
  formatViews,
  timeAgo,
  toWebpUrl,
} from "../utils/format";

export function VideoCard({ video }: { video: Video }) {
  return (
    <article className="group flex flex-col gap-2.5">
      <Link
        to={`/watch/${video._id}`}
        className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-900"
      >
        <img
          src={toWebpUrl(video.thumbnail)}
          alt={video.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
          {formatDuration(video.duration)}
        </span>
      </Link>

      <div className="flex gap-3">
        {video.owner?.userName ? (
          <Link to={`/c/${video.owner.userName}`} className="shrink-0">
            <img
              src={toWebpUrl(video.owner.avatar)}
              alt={video.owner.fullname}
              loading="lazy"
              decoding="async"
              className="h-9 w-9 rounded-full object-cover"
            />
          </Link>
        ) : (
          <div className="h-9 w-9 shrink-0 rounded-full bg-zinc-800" />
        )}

        <div className="min-w-0 flex-1">
          <Link
            to={`/watch/${video._id}`}
            className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 hover:text-white"
          >
            {video.title}
          </Link>
          {video.owner && (
            <Link
              to={`/c/${video.owner.userName}`}
              className="mt-1 block truncate text-xs text-zinc-400 hover:text-zinc-200"
            >
              {video.owner.fullname}
            </Link>
          )}
          <p className="text-xs text-zinc-400">
            {formatViews(video.views)} views • {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </article>
  );
}
