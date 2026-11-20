import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Activity,
  BatteryCharging,
  Clock3,
  Coins,
  ChevronRight,
  Gauge,
  Lock,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Zap,
} from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";
import { BOOSTER_RANKS as RANKS, BOOSTER_SUBLEVELS } from "@/game/config";

const EFFECTS = [
  {
    title: "Tap Power",
    icon: Zap,
    unit: "FC per tap",
    description:
      "Earn more Football Coin from each successful ball tap while the booster is active.",
  },
  {
    title: "Energy Capacity",
    icon: BatteryCharging,
    unit: "Maximum energy",
    description:
      "Increase your energy reserve so you can complete longer sessions before recharging.",
  },
  {
    title: "Energy Regeneration",
    icon: Gauge,
    unit: "Recharge speed",
    description: "Recover energy faster and return to tapping sooner.",
  },
  {
    title: "XP Gain",
    icon: TrendingUp,
    unit: "Progression XP",
    description: "Build your player level faster through eligible progression actions.",
  },
  {
    title: "Auto-mining",
    icon: Coins,
    unit: "Passive FC",
    description:
      "Accumulate FC while away, including at zero energy. The server must calculate and verify offline earnings.",
  },
] as const;

export const Route = createFileRoute("/boosters")({
  head: () => ({
    meta: [
      { title: "Boosters — Football Coin" },
      { name: "description", content: "Explore the six-rank Football Coin booster ladder." },
    ],
  }),
  component: Boosters,
});

function Boosters() {
  const [rankIndex, setRankIndex] = useState(0);
  const [level, setLevel] = useState(1);
  const rank = RANKS[rankIndex]!;
  const selected = useMemo(
    () => rank.name + " " + BOOSTER_SUBLEVELS[level - 1],
    [rank.name, level],
  );

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Power Lab"
        subtitle="Six ranks. Eighteen levels. Five meaningful advantages."
      />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-14 size-52 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-primary">
              Booster programme
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-none">
              Power up
              <br />
              <span className="text-gold">your game.</span>
            </h2>
            <p className="mt-3 max-w-[245px] text-xs leading-relaxed text-muted-foreground">
              Keep playing for free on the standard energy cycle. Active boosters make each tap more
              valuable, extend training sessions and help you return to the pitch sooner.
            </p>
          </div>
          <div className="gold-icon flex size-14 shrink-0 items-center justify-center rounded-2xl">
            <Activity className="size-7 text-primary" />
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">6</p>
            <p className="text-[10px] text-muted-foreground">Main ranks</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">18</p>
            <p className="text-[10px] text-muted-foreground">Total levels</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">5</p>
            <p className="text-[10px] text-muted-foreground">Core benefits</p>
          </div>
        </div>
      </section>

      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Your booster status
            </p>
            <h3 className="mt-1 text-base font-bold">No active booster</h3>
          </div>
          <DemoBadge>Preview</DemoBadge>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          No upgrade is active and no payment is taken in this prototype. Final prices, durations
          and benefits will be calibrated together before checkout is enabled.
        </p>
        <div className="surface mt-3 flex items-center gap-2 rounded-xl p-3 text-[11px] text-muted-foreground">
          <Clock3 className="size-4 shrink-0 text-primary" /> Each main rank will have one fixed
          duration shared by levels I, II and III.
        </div>
      </section>

      <div className="surface flex items-start gap-2 rounded-xl p-3 text-[10px] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        Boosters are paid upgrades, never bought with FC. Checkout stays locked until secure
        server-verified payments and activation are ready.
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider">Choose a rank to explore</h3>
          <span className="text-[10px] text-muted-foreground">01 — 06</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {RANKS.map((item, index) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                setRankIndex(index);
                setLevel(1);
              }}
              className={
                "gold-card rounded-xl bg-gradient-to-br p-3 text-left transition-all active:scale-[0.98] " +
                item.tone +
                (rankIndex === index ? " border-primary/80 ring-1 ring-primary/40" : " opacity-75")
              }
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold uppercase">{item.name}</span>
                {rankIndex === index ? (
                  <Sparkles className="size-4 text-primary" />
                ) : (
                  <ChevronRight className="size-4 text-muted-foreground" />
                )}
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {index === 0 ? "Entry tier · levels I–III" : "Progression-gated · preview"}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="gold-card overflow-hidden rounded-2xl">
        <div className="bg-gradient-to-r from-primary/15 via-primary/5 to-transparent p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
            Selected power tier
          </p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-3xl font-bold uppercase">{rank.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{rank.summary}</p>
            </div>
            <span className="font-display text-4xl font-black text-gold">
              {String(rankIndex + 1).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={level === n}
                onClick={() => setLevel(n)}
                className={
                  "min-h-10 rounded-lg border text-xs font-bold transition-colors " +
                  (level === n
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/50 text-muted-foreground")
                }
              >
                Level {BOOSTER_SUBLEVELS[n - 1]}
              </button>
            ))}
          </div>
        </div>
        <div key={selected} className="space-y-3 p-4 animate-booster-reveal">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{selected}</span>
            <span className="inline-flex items-center gap-1 text-[10px] text-primary">
              <Sparkles className="size-3" /> Balanced profile
            </span>
          </div>
          {EFFECTS.map((effect) => {
            const Icon = effect.icon;
            return (
              <div key={effect.title} className="surface flex items-start gap-3 rounded-xl p-3">
                <span className="gold-icon flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Icon className="size-4 text-primary" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-xs font-bold">{effect.title}</p>
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-primary">
                      {effect.unit}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                    {effect.description}
                  </p>
                </div>
              </div>
            );
          })}
          <div className="rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Balancing status
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Higher ranks are intended to offer stronger combined advantages. Exact multipliers, FC
              costs, duration values and activation limits remain unpriced until the economy is
              tested and approved.
            </p>
          </div>
          <button
            type="button"
            disabled
            className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
          >
            <Lock className="size-4" /> Activation coming later
          </button>
        </div>
      </section>

      <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
        Six progression-gated ranks · three levels per rank · eighteen levels total. Exact benefits
        and durations will be balanced before activation is released.
      </p>
    </div>
  );
}
