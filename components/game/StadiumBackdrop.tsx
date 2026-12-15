import { useEffect, useRef, useState } from "react";
import { useFootballGame } from "@/game/state";

// Keep motion on the home pitch only. Other screens use the lightweight still image.
const stadiumUrl = "/__l5e/assets-v1/a47b9fb7-d885-4eee-a739-32f54fb683d9/football-stadium.webp";
const stadiumClipUrl = "/__l5e/assets-v1/73b1a603-cd21-437b-a0c0-5f33eebe332f/stadium_night_720p.mp4";
const trainingClipUrl = "/__l5e/assets-v1/93fae209-8a14-45c7-9687-54ac51c9c319/football_training_720p.mp4";
const CLIPS = [stadiumClipUrl, trainingClipUrl] as const;

export function StadiumBackdrop({ videoEnabled = true }: { videoEnabled?: boolean }) {
  const { settings } = useFootballGame();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const failures = useRef(0);
  const retryTimer = useRef<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const motionOff = !videoEnabled || settings.reducedMotion || reduced;

  const tryPlay = () => {
    const el = video.current;
    if (!el || motionOff || document.visibilityState !== "visible") return;
    el.muted = true;
    void el.play().catch(() => {
      // Retry after a user gesture; the still image remains visible meanwhile.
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

  useEffect(() => () => {
    if (retryTimer.current !== null) window.clearTimeout(retryTimer.current);
  }, []);

  const next = () => {
    setPlaying(false);
    setIndex((i) => (i + 1) % CLIPS.length);
  };

  const handleError = () => {
    failures.current += 1;
    if (retryTimer.current !== null) window.clearTimeout(retryTimer.current);
    retryTimer.current = window.setTimeout(
      next,
      failures.current > CLIPS.length * 2 ? 15000 : 1200,
    );
  };

  return (
    <div aria-hidden="true" className="stadium-backdrop pointer-events-none fixed inset-0">
      <img
        src={stadiumUrl}
        alt=""
        className="stadium-media"
        decoding="async"
        fetchPriority={videoEnabled ? "high" : "auto"}
      />
      {!motionOff && (
        <video
          key={index}
          ref={video}
          className="stadium-media transition-opacity duration-700"
          style={{ opacity: playing ? 1 : 0 }}
          src={CLIPS[index]}
          muted
          playsInline
          preload="none"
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
