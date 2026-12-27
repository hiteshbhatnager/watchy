interface LogoProps {
  compact?: boolean;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: { icon: "h-7 w-7", text: "text-lg" },
  md: { icon: "h-8 w-8", text: "text-xl" },
  lg: { icon: "h-11 w-11", text: "text-2xl" },
};

export function Logo({ compact = false, size = "md" }: LogoProps) {
  const dims = sizeMap[size];

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${dims.icon} shrink-0 drop-shadow-[0_4px_12px_rgba(225,29,72,0.38)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="reelixBrandBg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2A5F" />
            <stop offset="55%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#FB7185" />
          </linearGradient>
          <linearGradient id="reelixBrandBeam" x1="16" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#reelixBrandBg)" />
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="15"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <path
          d="M12 18C20 10 38 8 52 16V30C38 24 22 26 12 34V18Z"
          fill="url(#reelixBrandBeam)"
        />
        <path
          d="M21 19.5C21 17.8 22.8 16.8 24.3 17.6L46.5 30.1C48 30.9 48 33.1 46.5 33.9L24.3 46.4C22.8 47.2 21 46.2 21 44.5V19.5Z"
          fill="#FFFFFF"
        />
        <path d="M21 28.5L34.5 32L21 35.5V28.5Z" fill="#E11D48" />
        <circle cx="15.5" cy="15.5" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
      </svg>

      {!compact && (
        <span className={`${dims.text} font-extrabold tracking-tight text-white`}>
          Reel
          <span className="bg-gradient-to-r from-rose-400 to-orange-400 bg-clip-text text-transparent">
            ix
          </span>
        </span>
      )}
    </span>
  );
}
