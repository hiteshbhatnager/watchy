import { useEffect, useMemo, useRef, useState } from "react";
import {
  MediaPlayer,
  MediaProvider,
  Poster,
  type MediaPlayerInstance,
} from "@vidstack/react";
import {
  DefaultVideoLayout,
  defaultLayoutIcons,
} from "@vidstack/react/player/layouts/default";
import "@vidstack/react/player/styles/default/theme.css";
import "@vidstack/react/player/styles/default/layouts/video.css";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
}

interface QualityOption {
  label: string;
  url: string;
}

function buildQualityOptions(src: string): QualityOption[] {
  if (!src.includes("res.cloudinary.com") || !src.includes("/video/upload/")) {
    return [{ label: "Auto", url: src }];
  }

  const makeUrl = (transform: string) =>
    src.replace("/video/upload/", `/video/upload/${transform}/`);

  return [
    { label: "Auto", url: src },
    { label: "1080p", url: makeUrl("c_limit,h_1080,q_auto") },
    { label: "720p", url: makeUrl("c_limit,h_720,q_auto") },
    { label: "480p", url: makeUrl("c_limit,h_480,q_auto") },
    { label: "360p", url: makeUrl("c_limit,h_360,q_auto") },
  ];
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function VideoPlayer({ src, poster, title }: VideoPlayerProps) {
  const playerRef = useRef<MediaPlayerInstance>(null);
  const resumeStateRef = useRef<{ time: number; shouldPlay: boolean } | null>(
    null
  );
  const hudTimerRef = useRef<number | null>(null);

  const qualities = useMemo(() => buildQualityOptions(src), [src]);
  const [selectedQuality, setSelectedQuality] = useState("Auto");
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hudText, setHudText] = useState<string | null>(null);

  const activeUrl =
    qualities.find((q) => q.label === selectedQuality)?.url || src;

  const showHud = (text: string) => {
    setHudText(text);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setHudText(null);
    }, 900);
  };

  useEffect(() => {
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }

      const player = playerRef.current;
      if (!player) return;

      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        if (player.paused) {
          void player.play();
          showHud("Playing");
        } else {
          player.pause();
          showHud("Paused");
        }
      } else if (key === "j") {
        e.preventDefault();
        player.currentTime = Math.max(0, player.currentTime - 10);
        showHud("« -10s");
      } else if (key === "l") {
        e.preventDefault();
        const max = player.duration || Infinity;
        player.currentTime = Math.min(max, player.currentTime + 10);
        showHud("+10s »");
      } else if (key === "m") {
        e.preventDefault();
        player.muted = !player.muted;
        showHud(player.muted ? "Muted" : "Unmuted");
      } else if (key === "f") {
        e.preventDefault();
        if (player.state.fullscreen) {
          void player.exitFullscreen();
        } else {
          void player.enterFullscreen();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleQualityChange = (label: string) => {
    if (label === selectedQuality) return;
    const player = playerRef.current;
    if (player) {
      resumeStateRef.current = {
        time: player.currentTime,
        shouldPlay: !player.paused,
      };
    }
    setSelectedQuality(label);
    showHud(`Quality: ${label}`);
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (playerRef.current) {
      playerRef.current.playbackRate = rate;
    }
    showHud(`Speed: ${rate}x`);
  };

  return (
    <div className="space-y-2.5">
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-2xl">
        <MediaPlayer
          ref={playerRef}
          title={title}
          src={activeUrl}
          autoPlay
          playsInline
          playbackRate={playbackRate}
          onCanPlay={() => {
            const player = playerRef.current;
            const pending = resumeStateRef.current;
            if (player && pending) {
              player.currentTime = pending.time;
              player.playbackRate = playbackRate;
              if (pending.shouldPlay) {
                void player.play();
              }
              resumeStateRef.current = null;
            }
          }}
          keyShortcuts={{
            togglePaused: "Space",
            seekForward: "ArrowRight",
            seekBackward: "ArrowLeft",
            volumeUp: "ArrowUp",
            volumeDown: "ArrowDown",
            toggleMuted: "",
            toggleFullscreen: "",
          }}
          className="aspect-video w-full"
        >
          <MediaProvider>
            {poster && (
              <Poster
                className="vds-poster h-full w-full object-cover"
                src={poster}
                alt={title}
              />
            )}
          </MediaProvider>
          <DefaultVideoLayout icons={defaultLayoutIcons} />
        </MediaPlayer>

        {hudText && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 px-5 py-2 text-sm font-semibold text-white backdrop-blur-sm">
            {hudText}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/70 px-3.5 py-2 text-xs text-zinc-300">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400">Quality:</span>
            <select
              value={selectedQuality}
              onChange={(e) => handleQualityChange(e.target.value)}
              aria-label="Video resolution"
              className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-medium text-white focus:border-rose-500 focus:outline-none"
            >
              {qualities.map((q) => (
                <option key={q.label} value={q.label}>
                  {q.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400">Speed:</span>
            <select
              value={playbackRate}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              aria-label="Playback speed"
              className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-medium text-white focus:border-rose-500 focus:outline-none"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s === 1 ? "Normal (1x)" : `${s}x`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="hidden flex-wrap items-center gap-3 text-[11px] text-zinc-400 sm:flex">
          <span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">J</kbd> -10s
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">K</kbd> Play/Pause
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">L</kbd> +10s
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">M</kbd> Mute
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">F</kbd> Fullscreen
          </span>
        </div>
      </div>
    </div>
  );
}
