import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDot,
  Coins,
  Gauge,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Accessibility,
} from "lucide-react";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Get Started — Football Coin" },
      { name: "description", content: "Learn how to play Football Coin." },
    ],
  }),
  component: Onboarding,
});

const STEPS = [
  {
    eyebrow: "01 · PLAY",
    title: "Every touch counts.",
    body: "Tap the football to earn FC. Each touch uses energy, so play smart and let your energy recharge over time.",
    icon: CircleDot,
  },
  {
    eyebrow: "02 · PROGRESS",
    title: "Build your legacy.",
    body: "Earn XP through milestones and discoveries to rise through the ranks. Progress is designed to take time.",
    icon: Trophy,
  },
  {
    eyebrow: "03 · YOUR CLUB",
    title: "More than a balance.",
    body: "FC is your core in-game balance. EP is for optional activities and events. Neither is cash or a promise of financial returns.",
    icon: Coins,
  },
];

function Onboarding() {
  const [step, setStep] = useState(0);
  const { settings, setSettings } = useGame();
  const navigate = useNavigate();
  const isLast = step === STEPS.length;
  const current = STEPS[step];
  const StepIcon = current?.icon;
  const finish = () => {
    try {
      localStorage.setItem(
        "fc-onboarding-v1",
        JSON.stringify({ completed: true, completedAt: new Date().toISOString() }),
      );
    } catch {
      /* onboarding can still finish without storage */
    }
    void navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col py-4">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => (step === 0 ? void navigate({ to: "/welcome" }) : setStep((s) => s - 1))}
          className="gold-icon flex size-10 items-center justify-center rounded-full"
          aria-label="Go back"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="font-display text-sm font-bold uppercase tracking-[0.2em]">
          Football <span className="text-gold">Coin</span>
        </span>
        <button
          type="button"
          onClick={finish}
          className="px-2 py-2 text-xs font-semibold text-muted-foreground"
        >
          Skip
        </button>
      </header>

      <div
        className="mt-8 flex gap-2"
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={Math.min(step + 1, 4)}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-primary shadow-[0_0_10px_var(--gold-line)]" : "bg-muted"}`}
          />
        ))}
      </div>

      {!isLast && current && StepIcon ? (
        <main
          key={step}
          className="animate-onboarding-step flex flex-1 flex-col justify-center py-10"
        >
          <div className="gold-card relative mx-auto mb-10 flex size-48 items-center justify-center rounded-[2.5rem]">
            <div className="absolute inset-5 rounded-full bg-primary/10 blur-2xl" />
            <StepIcon
              className="relative size-20 text-gold drop-shadow-[0_0_18px_oklch(0.85_0.14_88_/_0.5)]"
              strokeWidth={1.25}
            />
            <Sparkles className="absolute right-7 top-7 size-5 text-primary" />
          </div>
          <p className="mb-3 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-primary">
            {current.eyebrow}
          </p>
          <h1 className="text-center font-display text-4xl font-extrabold uppercase leading-none">
            {current.title}
          </h1>
          <p className="mx-auto mt-5 max-w-xs text-center text-sm leading-6 text-muted-foreground">
            {current.body}
          </p>
          {step === 0 && (
            <div className="gold-card mt-7 flex items-center gap-3 rounded-2xl p-4">
              <Gauge className="size-5 shrink-0 text-primary" />
              <p className="text-xs leading-5 text-muted-foreground">
                Energy restores automatically. You don't need to spend money to keep playing this
                prototype.
              </p>
            </div>
          )}
          {step === 1 && (
            <div className="gold-card mt-7 flex items-center gap-3 rounded-2xl p-4">
              <ShieldCheck className="size-5 shrink-0 text-primary" />
              <p className="text-xs leading-5 text-muted-foreground">
                Ranks, achievements and cosmetic collections are designed around participation—not
                instant level-ups.
              </p>
            </div>
          )}
          {step === 2 && (
            <div className="gold-card mt-7 flex items-center gap-3 rounded-2xl p-4">
              <Coins className="size-5 shrink-0 text-primary" />
              <p className="text-xs leading-5 text-muted-foreground">
                These are demo balances stored locally on this device. They are not withdrawable or
                transferable.
              </p>
            </div>
          )}
        </main>
      ) : (
        <main className="flex flex-1 flex-col justify-center py-10">
          <div className="gold-card mx-auto mb-8 flex size-24 items-center justify-center rounded-full">
            <Check className="size-12 text-gold" />
          </div>
          <p className="mb-3 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-primary">
            04 · PERSONALISE
          </p>
          <h1 className="text-center font-display text-4xl font-extrabold uppercase">
            Make it yours.
          </h1>
          <p className="mx-auto mt-4 max-w-xs text-center text-sm leading-6 text-muted-foreground">
            Choose how Football Coin feels on your device. You can change these options later in
            Profile.
          </p>
          <div className="gold-card mt-8 space-y-1 rounded-2xl p-2">
            <button
              type="button"
              onClick={() => setSettings({ sound: !settings.sound })}
              aria-pressed={settings.sound}
              className="flex min-h-16 w-full items-center gap-3 rounded-xl px-3 text-left"
            >
              <span className="gold-icon flex size-10 items-center justify-center rounded-xl">
                {settings.sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Tap sounds</span>
                <span className="text-xs text-muted-foreground">Feedback when you play</span>
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-bold ${settings.sound ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}
              >
                {settings.sound ? "ON" : "OFF"}
              </span>
            </button>
            <div className="h-px bg-border" />
            <button
              type="button"
              onClick={() => setSettings({ reducedMotion: !settings.reducedMotion })}
              aria-pressed={settings.reducedMotion}
              className="flex min-h-16 w-full items-center gap-3 rounded-xl px-3 text-left"
            >
              <span className="gold-icon flex size-10 items-center justify-center rounded-xl">
                <Accessibility className="size-5" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Reduced motion</span>
                <span className="text-xs text-muted-foreground">Use calmer animations</span>
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-bold ${settings.reducedMotion ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}
              >
                {settings.reducedMotion ? "ON" : "OFF"}
              </span>
            </button>
          </div>
        </main>
      )}

      <footer className="space-y-3">
        <button
          type="button"
          data-game-sound="confirm"
          onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
          className="gold-button flex min-h-14 w-full items-center justify-center gap-3 px-6 text-sm font-extrabold uppercase tracking-[0.16em]"
        >
          {isLast ? "Start playing" : "Continue"} <ArrowRight className="size-5" />
        </button>
        <p className="text-center text-[10px] text-muted-foreground">
          {isLast ? "Your preferences can be changed anytime." : `Step ${step + 1} of 4`}
        </p>
      </footer>
    </div>
  );
}
