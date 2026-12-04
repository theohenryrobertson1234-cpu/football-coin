import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Crown, Shield, Sparkles, Trophy, Volume2, Zap } from "lucide-react";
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
    ],
  }),
  component: Welcome,
});

const FIRST_GREETING =
  "Welcome aboard, champion. This is your arena. Every touch builds your legacy. Let's play.";
const RETURN_GREETING = "Welcome back, champion. Your club is ready. The arena awaits.";

function Welcome() {
  const [returning, setReturning] = useState(false);
  const { authenticated, authLoading, authError, retryAuth } = useGame();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fc-onboarding-v1");
      setReturning(Boolean(saved && JSON.parse(saved)?.completed === true));
    } catch {
      setReturning(false);
    }
  }, []);

  const greeting = returning ? RETURN_GREETING : FIRST_GREETING;

  const speakGreeting = () => {
    speakFootballCoin(greeting);
  };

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
          {returning ? "Welcome back" : "Your journey begins"}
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
          {returning ? "The lights are on. Your club is waiting." : "A new chapter starts here"}
        </p>
        <h1 className="max-w-sm font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-wide">
          {returning ? (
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
              {authLoading ? "Connecting your player account…" : "Secure Telegram sign-in needed"}
            </p>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              {authLoading
                ? "Your wallet and player progress are being loaded from the Football Coin server."
                : (authError ??
                  "Open Football Coin from the official Telegram Mini App button. Browser-only access cannot create a player session.")}
            </p>
          </div>
        )}
      </main>

      <footer className="space-y-3">
        <button
          type="button"
          onClick={speakGreeting}
          className="mx-auto flex min-h-10 items-center justify-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-4 text-xs font-bold text-primary"
        >
          <Volume2 className="size-4" /> Hear welcome voice
        </button>
        {authenticated ? (
          <Link
            to={returning ? "/" : "/onboarding"}
            onClick={speakGreeting}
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
            {authLoading ? "Connecting…" : "Retry Telegram sign-in"}{" "}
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
