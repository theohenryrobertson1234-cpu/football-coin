import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Zap, Sparkles, ChevronRight, Hexagon, Loader2, ClipboardList, Coins } from "lucide-react";
import { Football } from "@/components/game/Football";
import { Meter } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { GAME_CONFIG } from "@/game/config";
import { fmt, useEnergy, useHomeGame } from "@/game/state";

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
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("fc-onboarding-v1");
      if (!saved || !JSON.parse(saved)?.completed) throw redirect({ to: "/welcome" });
    } catch (error) {
      if (error && typeof error === "object" && "isRedirect" in error) throw error;
      throw redirect({ to: "/welcome" });
    }
  },
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const [onboardingReady, setOnboardingReady] = useState(false);

  // SSR-safe gate: never render the actual home screen until onboarding has been checked.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("fc-onboarding-v1");
      if (!saved || !JSON.parse(saved)?.completed) {
        void navigate({ to: "/welcome", replace: true });
        return;
      }
      setOnboardingReady(true);
    } catch {
      void navigate({ to: "/welcome", replace: true });
    }
  }, [navigate]);

  if (!onboardingReady) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
          <p className="text-xs font-semibold text-muted-foreground">Preparing your arena…</p>
        </div>
      </div>
    );
  }

  return <HomeGame />;
}

function HomeGame() {
  const {
    state,
    ready,
    authenticated,
    authLoading,
    actionError,
    playerData,
    claimAutoMining,
  } = useHomeGame();
  const [miningBusy, setMiningBusy] = useState(false);
  const [miningMessage, setMiningMessage] = useState("");
  const lvl = {
    level: state.progressionLevel,
    rank: state.progressionRank,
    nextXp: state.xpToNext,
  };
  const max = state.energyMax;

  return (
    <div className="relative flex flex-col gap-4">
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

        {!authenticated && (
          <section role="status" className="gold-card rounded-2xl border border-primary/30 p-4">
            <p className="text-xs font-bold text-primary">
              {authLoading ? "Getting your arena ready…" : "Telegram sign-in required"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {authLoading
                ? "Getting your arena ready…"
                : "Please reopen Football Coin from the Telegram game button and try again."}
            </p>
          </section>
        )}

        {authenticated && actionError && (
          <section role="status" className="surface rounded-xl p-3 text-xs text-muted-foreground">
            Something went wrong. Please try again.
          </section>
        )}

        <section aria-live="polite" className="gold-card rounded-3xl px-4 py-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">
            Club Assets · FC Balance
          </p>
          <p className="font-display text-gold mt-1 text-5xl font-bold tabular-nums">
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

        <EnergyPanel energyMax={max} regenSeconds={state.energyRegenSeconds} />

        {authenticated && playerData.activeBoosters.length > 0 && (
          <section className="gold-card rounded-2xl p-3">
            <div className="flex items-center gap-3">
              <div className="gold-icon flex size-10 items-center justify-center rounded-xl">
                <Coins className="size-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">Auto-mining rewards</p>
                <p className="text-[10px] text-muted-foreground">
                  Collect your accumulated rewards.
                </p>
              </div>
              <Button
                type="button"
                disabled={miningBusy}
                onClick={async () => {
                  setMiningBusy(true);
                  setMiningMessage("");
                  try {
                    const result = await claimAutoMining();
                    const amount = Number(result["fcAwarded"] ?? 0);
                    setMiningMessage(
                      amount > 0
                        ? `Collected ${amount.toLocaleString("en-NG")} FC. Wallet refreshed.`
                        : "Auto-mining checked. No FC was available to collect yet.",
                    );
                  } catch (error) {
                    setMiningMessage(
                      "We could not collect your rewards right now. Please try again.",
                    );
                  } finally {
                    setMiningBusy(false);
                  }
                }}
                className="gold-button min-h-9 rounded-lg px-3 text-[10px] font-bold disabled:opacity-50"
              >
                {miningBusy ? "Collecting…" : "Collect"}
              </Button>
            </div>
            {miningMessage && (
              <p role="status" className="mt-2 text-[10px] text-muted-foreground">
                {miningMessage}
              </p>
            )}
          </section>
        )}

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
            <p className="mt-2 text-[10px] text-muted-foreground">
              {lvl.nextXp === null
                ? "You have reached the current progression ceiling."
                : `${fmt(lvl.nextXp)} XP remaining to the next level, `}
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
              Explore community tasks and challenges
            </p>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}


function EnergyPanel({ energyMax, regenSeconds }: { energyMax: number; regenSeconds: number }) {
  const energy = useEnergy();
  const empty = energy < GAME_CONFIG.energy.costPerTap;

  return (
    <section className="gold-card rounded-2xl p-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-semibold">
          <Zap className="size-4 text-energy" fill="currentColor" /> Energy
        </span>
        <span className="tabular-nums text-muted-foreground">
          <span className="font-semibold text-foreground">{energy}</span> / {energyMax}
        </span>
      </div>
      <Meter value={energy / energyMax} label="Energy" />
      <p className={`mt-2 text-xs ${empty ? "text-primary" : "text-muted-foreground"}`}>
        {empty
          ? "Energy is empty. It will recharge automatically—come back soon."
          : energy >= energyMax
            ? "Energy reserve full"
            : `Energy restores automatically · 1 point every ${regenSeconds} seconds`}
      </p>
    </section>
  );
}
