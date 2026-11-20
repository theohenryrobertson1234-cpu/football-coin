import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Crown, Shield, Sparkles, Trophy, Zap } from "lucide-react";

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

function Welcome() {
  return (
    <div className="relative flex min-h-[calc(100dvh-2rem)] flex-col justify-between overflow-hidden py-5">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[16%] size-64 -translate-x-1/2 rounded-full bg-primary/15 blur-[90px]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-primary/10 to-transparent" />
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
          Early access
        </span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-10 text-center">
        <div className="relative mb-8 flex size-64 items-center justify-center">
          <div className="absolute inset-3 rounded-full border border-primary/15 shadow-[0_0_70px_-18px_oklch(0.8_0.14_86_/_0.55)]" />
          <div className="absolute inset-8 rounded-full border border-dashed border-primary/25 animate-[gold-orbit_28s_linear_infinite]" />
          <div className="absolute inset-12 rounded-full bg-gradient-to-br from-primary/25 via-background to-primary/5 shadow-[0_20px_55px_-20px_#000]" />
          <div className="gold-card relative flex size-36 items-center justify-center rounded-full border-2 border-primary/50">
            <Trophy
              className="size-16 text-gold drop-shadow-[0_0_18px_oklch(0.85_0.14_88_/_0.65)]"
              strokeWidth={1.35}
            />
          </div>
          <span className="gold-icon absolute right-5 top-7 flex size-11 items-center justify-center rounded-full">
            <Crown className="size-5" />
          </span>
          <span className="gold-icon absolute bottom-7 left-3 flex size-10 items-center justify-center rounded-full">
            <Zap className="size-4" />
          </span>
          <Sparkles className="absolute right-3 bottom-12 size-5 text-primary/80" />
        </div>

        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.35em] text-primary">
          The arena is yours
        </p>
        <h1 className="max-w-sm font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-wide">
          Every touch
          <br />
          <span className="text-gold">builds a legacy.</span>
        </h1>
        <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">
          Play, progress and represent your football passion. Your journey starts with one touch.
        </p>
      </main>

      <footer className="space-y-3">
        <Link
          to="/onboarding"
          className="gold-button flex min-h-14 w-full items-center justify-center gap-3 px-6 text-sm font-extrabold uppercase tracking-[0.16em]"
        >
          Enter the arena <ArrowRight className="size-5" />
        </Link>
        <p className="text-center text-[10px] text-muted-foreground">
          A football gaming experience · Virtual in-game rewards
        </p>
      </footer>
    </div>
  );
}
