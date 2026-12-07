import { useEffect, useState } from "react";

const SEEN_KEY = "poppattern-splash-seen";
const PLAY_MS = 3000;
const FADE_MS = 400;
const REDUCED_MS = 800;

function alreadySeen(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* sessionStorage can throw when storage is blocked */
  }
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Full-screen opening splash. The GIF plays once, then fades into the app.
 * It is shown once per browser session. Reduced motion shows the final frame
 * briefly. A tap, click, or Escape skips it. Focus is not trapped.
 */
export function Splash() {
  const [phase, setPhase] = useState<"show" | "leave" | "done">(() => (alreadySeen() ? "done" : "show"));
  const [reduced] = useState(reducedMotion);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (phase !== "show" || !playing) return;
    markSeen();
    const hold = reduced ? REDUCED_MS : PLAY_MS;
    const id = window.setTimeout(() => {
      setPhase(reduced ? "done" : "leave");
    }, hold);
    return () => window.clearTimeout(id);
  }, [phase, playing, reduced]);

  useEffect(() => {
    if (phase !== "leave") return;
    const id = window.setTimeout(() => setPhase("done"), FADE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "done") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      markSeen();
      setPhase(reducedMotion() ? "done" : "leave");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  if (phase === "done") return null;

  const base = import.meta.env.BASE_URL;
  const src = reduced ? `${base}splash-final.png` : `${base}splash.gif`;

  return (
    <button
      type="button"
      className={phase === "leave" ? "splash is-leaving" : "splash"}
      onClick={() => {
        markSeen();
        setPhase(reducedMotion() ? "done" : "leave");
      }}
    >
      <img
        src={src}
        alt={reduced ? "poppattern logo" : "poppattern splash animation"}
        onLoad={() => setPlaying(true)}
        onError={() => {
          markSeen();
          setPhase("done");
        }}
      />
    </button>
  );
}
