import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Crown, Shield, Sparkles, Trophy, Zap } from "lucide-react";
import { speakFootballCoin } from "@/game/voice";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome — Football Coin" },
      {
        name: "description",
        content: "Enter the Football Coin arena and build your football legacy.",
      },
      { property: "og:title", content: "Welcome — Football Coin" },
      { property: "og:description", content: "Enter the Football Coin arena and build your football legacy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

const FIRST_GREETING =
  "Welcome aboard, champion. This is your arena. Every touch builds your legacy. Let's play.";
const RETURN_GREETING = "Welcome back, champion. Your club is ready. The arena awaits.";

function Welcome() {
  const [returning, setReturning] = useState<boolean | null>(null);
  const { authenticated, authLoading, profile, retryAuth } = useGame();

  useEffect(() => {
    if (authLoading) return;
    if (!authenticated) {
      setReturning(false);
      return;
    }

    try {
      const saved = localStorage.getItem("fc-onboarding-v1");
      if (saved && JSON.parse(saved)?.completed === true) {
        setReturning(true);
        return;
      }

      // A returning Telegram account may open the Mini App on a new phone or
      // after clearing browser storage. Use the account creation date as the
      // fallback, then restore the onboarding flag so Home does not redirect
      // the player back to this page forever.
      const createdAt = profile?.created_at;
      const createdTime = typeof createdAt === "string" ? Date.parse(createdAt) : NaN;
      const isExistingAccount =
        Number.isFinite(createdTime) && Date.now() - createdTime > 10 * 60 * 1000;

      if (isExistingAccount) {
        try {
          localStorage.setItem(
            "fc-onboarding-v1",
            JSON.stringify({ completed: true, restoredForReturningPlayer: true }),
          );
        } catch {
          // The returning-player screen still works when browser storage is blocked.
        }
      }
      setReturning(isExistingAccount);
    } catch {
      setReturning(false);
    }
  }, [authenticated, authLoading, profile]);

  const greeting = returning === null ? "Welcome to Football Coin. Preparing your arena." : returning ? RETURN_GREETING : FIRST_GREETING;

  useEffect(() => {
    const timer = window.setTimeout(() => speakFootballCoin(greeting), 350);
    return () => window.clearTimeout(timer);
  }, [greeting]);

  return (
    <div className="welcome-stage relative flex min-h-[calc(100dvh-2rem)] flex-col justify-between overflow-hidden py-5">
      <div aria-hidden className="welcome-atmosphere pointer-events-none absolute inset-0 -z-10">
        <div className="welcome-light welcome-light-left absolute left-1/2 top-[13%] size-72 -translate-x-1/2 rounded-full" />
        <div className="welcome-floor absolute inset-x-[-30%] bottom-[-8%] h-[42%]" />
        <div className="welcome-particles absolute inset-0" />
      </div>

      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="gold-icon flex size-10 items-center justify-center rounded-xl">
            <Shield className="size-5" />
          </span>
          <span className="font-display text-lg font-extrabold uppercase tracking-[0.16em]">
            Football <span className="text-gold">Coin</span>
          </span>
        </div>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
          {returning === null ? "Preparing your arena" : returning ? "Welcome back" : "Your journey begins"}
        </span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div className="welcome-emblem relative mb-8 flex size-64 items-center justify-center">
          <div className="welcome-ring welcome-ring-outer absolute inset-1 rounded-full" />
          <div className="welcome-ring welcome-ring-inner absolute inset-7 rounded-full" />
          <div className="welcome-orbit absolute inset-3 rounded-full">
            <span className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_16px_var(--gold-bright)]" />
          </div>
          <div className="welcome-emblem-core relative flex size-36 items-center justify-center rounded-full border-2 border-primary/60">
            <Trophy
              className="size-[4.5rem] text-gold drop-shadow-[0_0_22px_oklch(0.85_0.14_88_/_0.72)]"
              strokeWidth={1.25}
            />
          </div>
          <span className="gold-icon absolute right-4 top-7 flex size-11 items-center justify-center rounded-full">
            <Crown className="size-5" />
          </span>
          <span className="gold-icon absolute bottom-7 left-2 flex size-10 items-center justify-center rounded-full">
            <Zap className="size-4" />
          </span>
          <Sparkles className="welcome-spark absolute right-2 bottom-12 size-5 text-primary" />
          <Sparkles className="welcome-spark welcome-spark-two absolute left-8 top-12 size-4 text-primary/70" />
        </div>

        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.35em] text-primary">
          {returning === null ? "Your football journey is loading" : returning ? "The lights are on. Your club is waiting." : "A new chapter starts here"}
        </p>
        <h1 className="max-w-sm font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-wide">
          {returning === null ? (<>Welcome <span className="text-gold">to the arena.</span></>) : returning ? (
            <>
              Welcome <span className="text-gold">back, champion.</span>
            </>
          ) : (
            <>
              Welcome <span className="text-gold">aboard.</span>
            </>
          )}
        </h1>
        <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">
          {returning
            ? "Your arena is ready. Pick up where your football story left off."
            : "This is more than a pitch. It is your arena to play, progress and build a legacy—one touch at a time."}
        </p>
        {!authenticated && (
          <div role="status" className="surface mt-5 max-w-sm rounded-xl p-3 text-left text-xs">
            <p className="font-bold text-primary">
              {authLoading ? "Getting your arena ready…" : "Open Football Coin in Telegram"}
            </p>
          </div>
        )}
      </main>

      <footer className="space-y-3">
        {authenticated && returning !== null ? (
          <Link
            to={returning ? "/" : "/onboarding"}
            className="gold-button flex min-h-14 w-full items-center justify-center gap-3 px-6 text-sm font-extrabold uppercase tracking-[0.16em]"
          >
            {returning ? "Return to your arena" : "Enter the arena"}{" "}
            <ArrowRight className="size-5" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => void retryAuth()}
            disabled={authLoading}
            className="gold-button flex min-h-14 w-full items-center justify-center gap-3 px-6 text-sm font-extrabold uppercase tracking-[0.16em] disabled:opacity-60"
          >
            {authLoading ? "Getting ready…" : "Retry Telegram sign-in"}{" "}
            <ArrowRight className="size-5" />
          </button>
        )}
        <p className="text-center text-[10px] text-muted-foreground">
          Your arena. Your journey. Your legacy.
        </p>
      </footer>
    </div>
  );
}
