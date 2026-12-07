import { useEffect, useRef, useState } from "react";
import stadium from "../../assets/football-stadium.webp.asset.json";
import { useGame } from "@/game/state";

// Free Pexels footage. The official download endpoints redirect to the hosted MP4 files.
// Stadium: Anna Chip, "Nighttime Stadium with Illuminated Design" (17s).
// Equipment: Ahmadreza fs, "Start Training" (16s; football and training gear).
const BACKGROUND_CLIPS = [
  { id: "stadium", src: "https://www.pexels.com/download/video/35147275/" },
  { id: "equipment", src: "https://www.pexels.com/download/video/19423148/" },
] as const;

type NetworkInformationLike = {
  saveData?: boolean;
  addEventListener?: (event: string, listener: () => void) => void;
  removeEventListener?: (event: string, listener: () => void) => void;
};

export function StadiumBackdrop() {
  const { settings } = useGame();
  const [canPlay, setCanPlay] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedClips, setFailedClips] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null);

  const activeClip = BACKGROUND_CLIPS.find(
    (clip, index) => index === activeIndex && !failedClips.includes(clip.id),
  );

  const advanceClip = (from: number, failedId?: string) => {
    for (let offset = 1; offset <= BACKGROUND_CLIPS.length; offset += 1) {
      const nextIndex = (from + offset) % BACKGROUND_CLIPS.length;
      const nextId = BACKGROUND_CLIPS[nextIndex]!.id;
      if (nextId !== failedId && !failedClips.includes(nextId)) {
        setActiveIndex(nextIndex);
        return;
      }
    }
    setActiveIndex(-1);
  };

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;

    const update = () => {
      // Preserve the still image for reduced-motion and explicit data-saver users.
      // A reported 3G connection alone must not silently disable the video feature.
      setCanPlay(
        !settings.reducedMotion &&
          !media.matches &&
          !connection?.saveData &&
          document.visibilityState === "visible",
      );
    };

    update();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    connection?.addEventListener?.("change", update);

    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      connection?.removeEventListener?.("change", update);
    };
  }, [settings.reducedMotion]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;

    if (canPlay && activeClip) {
      void element.play().catch(() => {
        setFailedClips((current) =>
          current.includes(activeClip.id) ? current : [...current, activeClip.id],
        );
        advanceClip(activeIndex, activeClip.id);
      });
    } else {
      element.pause();
    }
  }, [canPlay, activeClip, activeIndex]);

  const handleVideoError = () => {
    if (!activeClip) return;
    setFailedClips((current) =>
      current.includes(activeClip.id) ? current : [...current, activeClip.id],
    );
    advanceClip(activeIndex, activeClip.id);
  };

  const handleVideoEnded = () => advanceClip(activeIndex);

  return (
    <div aria-hidden="true" className="stadium-backdrop pointer-events-none fixed inset-0">
      <img
        src={stadium.url}
        alt=""
        className="stadium-media"
        decoding="async"
        fetchPriority="high"
      />
      {activeClip && canPlay && (
        <video
          key={activeClip.id}
          ref={video}
          className="stadium-media"
          poster={stadium.url}
          src={activeClip.src}
          muted
          autoPlay
          playsInline
          preload="none"
          onError={handleVideoError}
          onEnded={handleVideoEnded}
        />
      )}
      <div className="stadium-shade absolute inset-0" />
    </div>
  );
}
