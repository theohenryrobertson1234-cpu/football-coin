import { useEffect, useRef, useState } from "react";
import stadium from "../../assets/football-stadium.webp.asset.json";
import stadiumClip from "../../assets/stadium_night_720p.mp4.asset.json";
import trainingClip from "../../assets/football_training_720p.mp4.asset.json";
import { useGame } from "@/game/state";

// Self-hosted 720p H.264 MP4s (15s, muted, faststart), re-encoded from free Pexels footage
// under the Pexels License (free to use, no attribution required; credited anyway):
// - Stadium: Anna Chip, "Nighttime Stadium with Illuminated Design", pexels.com/video/35147275
// - Training equipment: Ahmadreza fs, "Start Training", pexels.com/video/19423148
const CLIPS = [stadiumClip.url, trainingClip.url] as const;

export function StadiumBackdrop() {
  const { settings } = useGame();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const failures = useRef(0);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const motionOff = settings.reducedMotion || reduced;

  const tryPlay = () => {
    const el = video.current;
    if (!el || motionOff) return;
    el.muted = true; // Android WebView requires the property, not only the attribute.
    void el.play().catch(() => {
      // Autoplay was blocked: retry on the next user touch instead of giving up.
    });
  };

  useEffect(() => {
    if (motionOff) {
      video.current?.pause();
      return;
    }
    tryPlay();
    const onVisible = () => {
      if (document.visibilityState === "visible") tryPlay();
      else video.current?.pause();
    };
    const onTouch = () => tryPlay();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pointerdown", onTouch, { passive: true });
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerdown", onTouch);
    };
  }, [motionOff, index]);

  const next = () => {
    setPlaying(false);
    setIndex((i) => (i + 1) % CLIPS.length);
  };

  const handleError = () => {
    failures.current += 1;
    // Rotate to the other clip; after repeated failures, back off but keep retrying.
    window.setTimeout(next, failures.current > CLIPS.length * 2 ? 15000 : 500);
  };

  return (
    <div aria-hidden="true" className="stadium-backdrop pointer-events-none fixed inset-0">
      <img src={stadium.url} alt="" className="stadium-media" decoding="async" fetchPriority="high" />
      {!motionOff && (
        <video
          key={index}
          ref={video}
          className="stadium-media transition-opacity duration-700"
          style={{ opacity: playing ? 1 : 0 }}
          src={CLIPS[index]}
          muted
          autoPlay
          playsInline
          preload="auto"
          disablePictureInPicture
          onCanPlay={tryPlay}
          onPlaying={() => {
            failures.current = 0;
            setPlaying(true);
          }}
          onEnded={next}
          onError={handleError}
          {...{ "webkit-playsinline": "true", "x5-playsinline": "true" }}
        />
      )}
      <div className="stadium-shade absolute inset-0" />
    </div>
  );
}
