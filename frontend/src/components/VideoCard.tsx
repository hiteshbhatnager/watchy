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
    <article className="group flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3 transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-900">
      <Link
        to={`/watch/${video._id}`}
        className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-950"
      >
        <img
          src={toWebpUrl(video.thumbnail)}
          alt={video.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute bottom-2 right-2 rounded-md bg-black/85 px-1.5 py-0.5 text-xs font-semibold text-white">
          {formatDuration(video.duration)}
        </span>
      </Link>

      <div className="flex gap-3 px-0.5">
        {video.owner?.userName ? (
          <Link to={`/c/${video.owner.userName}`} className="shrink-0">
            <img
              src={toWebpUrl(video.owner.avatar)}
              alt={video.owner.fullname}
              loading="lazy"
              decoding="async"
              className="h-9 w-9 rounded-full border border-zinc-700 object-cover"
            />
          </Link>
        ) : (
          <div className="h-9 w-9 shrink-0 rounded-full border border-zinc-700 bg-zinc-800" />
        )}

        <div className="min-w-0 flex-1">
          <Link
            to={`/watch/${video._id}`}
            className="line-clamp-2 text-sm font-semibold leading-snug text-white transition-colors group-hover:text-rose-400"
          >
            {video.title}
          </Link>
          {video.owner ? (
            <Link
              to={`/c/${video.owner.userName}`}
              className="mt-1 block truncate text-xs font-medium text-zinc-300 hover:text-white"
            >
              {video.owner.fullname}
            </Link>
          ) : (
            <span className="mt-1 block truncate text-xs font-medium text-zinc-400">
              Reelix Creator
            </span>
          )}
          <p className="mt-0.5 text-xs text-zinc-400">
            {formatViews(video.views)} views • {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </article>
  );
}
