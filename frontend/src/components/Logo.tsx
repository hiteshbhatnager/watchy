export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className="h-8 w-8 shrink-0 drop-shadow-[0_2px_8px_rgba(239,68,68,0.35)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="watchyLogoGrad" x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF3355" />
            <stop offset="100%" stopColor="#C8102E" />
          </linearGradient>
        </defs>
        <rect x="4" y="8" width="56" height="48" rx="14" fill="url(#watchyLogoGrad)" />
        <path
          d="M26 22.5C26 21.1 27.5 20.2 28.7 20.9L44.2 30.4C45.4 31.1 45.4 32.9 44.2 33.6L28.7 43.1C27.5 43.8 26 42.9 26 41.5V22.5Z"
          fill="#FFFFFF"
        />
        <circle cx="17" cy="20" r="2.5" fill="#FFFFFF" fillOpacity="0.7" />
      </svg>
      {!compact && (
        <span className="text-lg font-extrabold tracking-tight text-white">
          Watch<span className="text-rose-500">y</span>
        </span>
      )}
    </span>
  );
}
