import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Zap, Sparkles, Target, ChevronRight, Hexagon, Loader2, ClipboardList } from "lucide-react";
import { Football } from "@/components/game/Football";
import { Meter } from "@/components/game/ui";
import { DEMO_MISSIONS, GAME_CONFIG } from "@/game/config";
import { levelFor, secondsToFull } from "@/game/logic";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Football Coin — Tap to Play" },
      {
        name: "description",
        content:
          "Tap the football, earn FC, level up. A premium football tap game. Tap the ball, build your club and rise through the ranks.",
      },
      { property: "og:title", content: "Football Coin — Tap to Play" },
      { property: "og:description", content: "Tap the football, earn FC, level up." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const HOME_CLIPS = [
  "https://videos.pexels.com/video-files/35002181/14828539_3840_2160_30fps.mp4",
  "https://videos.pexels.com/video-files/15489831/15489831-uhd_2880_2160_60fps.mp4",
  "https://videos.pexels.com/video-files/35147275/14889491_1920_1080_60fps.mp4",
  "https://videos.pexels.com/video-files/19423148/19423148-hd_1920_1080_60fps.mp4",
];

function HomeCinematicBackdrop() {
  const [clipIndex, setClipIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [videoDisabled, setVideoDisabled] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const failedAttempts = useRef(0);

  const skipUnavailableClip = useCallback(() => {
    setVideoReady(false);
    failedAttempts.current += 1;
    if (failedAttempts.current >= HOME_CLIPS.length) {
      setVideoDisabled(true);
      return;
    }
    setClipIndex((current) => (current + 1) % HOME_CLIPS.length);
  }, []);

  useEffect(() => {
    if (videoReady || videoDisabled) return;
    const timeout = window.setTimeout(skipUnavailableClip, 8_000);
    return () => window.clearTimeout(timeout);
  }, [clipIndex, videoReady, videoDisabled, skipUnavailableClip]);

  const advance = () => {
    failedAttempts.current = 0;
    setVideoReady(false);
    setClipIndex((current) => (current + 1) % HOME_CLIPS.length);
  };

  const handleCanPlay = () => {
    failedAttempts.current = 0;
    setVideoReady(true);
    const video = videoRef.current;
    if (video?.paused) {
      void video.play().catch(() => setVideoReady(false));
    }
  };

  return (
    <div
      aria-hidden="true"
      className="home-cinematic-backdrop pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <div className="home-cinematic-fallback absolute inset-0" />
      {!videoDisabled && (
        <video
          ref={videoRef}
          key={HOME_CLIPS[clipIndex]}
          className={`home-cinematic-video ${videoReady ? "is-visible" : "is-incoming"}`}
          src={HOME_CLIPS[clipIndex]}
          autoPlay
          muted
          playsInline
          loop={false}
          preload="metadata"
          onCanPlay={handleCanPlay}
          onEnded={advance}
          onError={skipUnavailableClip}
          onStalled={skipUnavailableClip}
        />
      )}
      <div className="home-cinematic-shade absolute inset-0" />
    </div>
  );
}
function fmtTime(s: number) {
  const m = Math.floor(s / 60),
    h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : m ? `${m}m ${s % 60}s` : `${s}s`;
}

function Home() {
  const { state, ready } = useGame();
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready) return;
    try {
      const onboarding = localStorage.getItem("fc-onboarding-v1");
      if (!onboarding || !JSON.parse(onboarding).completed)
        void navigate({ to: "/welcome", replace: true });
    } catch {
      void navigate({ to: "/welcome", replace: true });
    }
  }, [ready, navigate]);
  const lvl = levelFor(state.xp);
  const { max } = GAME_CONFIG.energy;
  const empty = state.energy < GAME_CONFIG.energy.costPerTap;
  const regenSecs = GAME_CONFIG.energy.regenIntervalMs / 1000;

  return (
    <div className="gold-world relative isolate flex flex-col gap-4 overflow-hidden">
      <HomeCinematicBackdrop />
      <div className="home-cinematic-content relative z-10 flex flex-col gap-4">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="gold-icon flex size-9 items-center justify-center rounded-xl">
              <Hexagon className="size-4 text-primary-foreground" strokeWidth={2.4} />
            </div>
            <span className="font-display text-lg font-bold uppercase tracking-wider">
              Football <span className="text-gold">Coin</span>
            </span>
          </div>
          <Link
            to="/profile"
            className="surface flex items-center gap-2 rounded-full py-1 pl-1 pr-3"
            aria-label="Open profile"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-secondary font-display text-sm font-bold text-primary">
              {lvl.level}
            </span>
            <span className="text-xs font-semibold">{lvl.rank}</span>
          </Link>
        </header>

        <section aria-live="polite" className="gold-card rounded-3xl px-4 py-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">
            Club Assets · FC Balance
          </p>
          <p className="font-display text-gold mt-1 text-5xl font-bold tabular-nums drop-shadow-[0_0_18px_oklch(0.8_0.14_86_/_0.35)]">
            {ready ? (
              fmt(state.fc)
            ) : (
              <Loader2 className="mx-auto size-8 animate-spin text-primary" />
            )}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Your current Football Coin balance
          </p>
        </section>

        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-primary">
            Your pitch
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Tap the football · earn FC · build your club
          </p>
        </div>
        <Football />

        <section className="gold-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 font-semibold">
              <Zap className="size-4 text-energy" fill="currentColor" /> Energy
            </span>
            <span className="tabular-nums text-muted-foreground">
              <span className="font-semibold text-foreground">{state.energy}</span> / {max}
            </span>
          </div>
          <Meter value={state.energy / max} label="Energy" />
          <p className={`mt-2 text-xs ${empty ? "text-primary" : "text-muted-foreground"}`}>
            {empty
              ? `Out of energy — recharging +1 every ${regenSecs}s.`
              : state.energy >= max
                ? "Fully charged"
                : `+1 every ${regenSecs}s · full in ${fmtTime(secondsToFull(state.energy, GAME_CONFIG.energy, Date.now(), state.lastRegenTs))}`}
          </p>
        </section>

        <Link
          to="/boosters"
          className="gold-card flex items-center gap-3 rounded-2xl p-3 transition-transform active:scale-[0.99]"
        >
          <div className="gold-icon flex size-11 items-center justify-center rounded-xl">
            <Zap className="size-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Power Lab</p>
            <p className="text-[10px] text-muted-foreground">
              Increase FC per tap, expand energy and recover faster
            </p>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <section className="gold-card rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold">
                Level {lvl.level} · {lvl.rank}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {fmt(state.xp)}
                {lvl.nextXp ? ` / ${fmt(lvl.nextXp)}` : ""} XP
              </span>
            </div>
            <Meter value={lvl.progress} className="bg-accent" label="XP progress" />
            <p className="mt-2 text-[10px] text-muted-foreground">
              Slow progression: 1 XP per 20 taps. First-time discovery rewards are occasional.
            </p>
          </section>
          <section
            className="gold-card flex flex-col justify-center rounded-2xl px-4"
            aria-label="Engagement points"
          >
            <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="size-3 text-ep" /> EP
            </span>
            <span className="font-display text-xl font-semibold tabular-nums text-ep">
              {fmt(state.ep)}
            </span>
          </section>
        </div>

        <section className="gold-card rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <Target className="size-4 text-primary" /> Starter missions
            </h2>
            <Link to="/missions" className="text-[10px] font-bold text-primary">
              Mission board →
            </Link>
          </div>
          <ul className="space-y-3">
            {DEMO_MISSIONS.map((m) => {
              const prog =
                m.progressKey === "taps"
                  ? Math.min(state.taps, m.target)
                  : state.visitedMatches
                    ? 1
                    : 0;
              const claimed = state.claimedMissionIds.includes(m.id);
              return (
                <li key={m.id}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span>{m.title}</span>
                    <span className={claimed ? "text-muted-foreground" : "text-ep"}>
                      {claimed ? "Claimed" : "+" + m.rewardEp + " EP"}
                    </span>
                  </div>
                  <Meter value={prog / m.target} className="bg-ep" label={m.title} />
                </li>
              );
            })}
          </ul>
        </section>

        <Link
          to="/tasks"
          className="gold-card flex items-center gap-3 rounded-2xl p-3 transition-transform active:scale-[0.99]"
        >
          <div className="gold-icon flex size-11 items-center justify-center rounded-xl">
            <ClipboardList className="size-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Task centre</p>
            <p className="text-[10px] text-muted-foreground">
              Complete club objectives and collect EP rewards
            </p>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}
