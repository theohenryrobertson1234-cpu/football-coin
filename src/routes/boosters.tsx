import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Activity,
  BatteryCharging,
  Clock3,
  Coins,
  ChevronRight,
  CreditCard,
  Link2,
  Gauge,
  Lock,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Zap,
} from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";

const RANKS = [
  {
    name: "Rookie",
    tone: "from-stone-400/20 to-transparent",
    summary: "The first step into the power system.",
  },
  {
    name: "Amateur",
    tone: "from-sky-400/20 to-transparent",
    summary: "A more capable all-round boost.",
  },
  {
    name: "Professional",
    tone: "from-emerald-400/20 to-transparent",
    summary: "Stronger performance across every core system.",
  },
  {
    name: "Elite",
    tone: "from-violet-400/20 to-transparent",
    summary: "A high-performance club advantage.",
  },
  {
    name: "Champion",
    tone: "from-orange-400/20 to-transparent",
    summary: "A powerful upgrade for committed players.",
  },
  {
    name: "Master",
    tone: "from-rose-400/20 to-transparent",
    summary: "Advanced power across the full gameplay loop.",
  },
  {
    name: "Grandmaster",
    tone: "from-cyan-300/20 to-transparent",
    summary: "An exceptional level of all-round efficiency.",
  },
  {
    name: "Legendary",
    tone: "from-amber-300/25 to-transparent",
    summary: "The highest prestige tier in the booster ladder.",
  },
] as const;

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
      "Increase the size of your energy reserve so you can play for longer before needing to recharge.",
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
    description:
      "Build your level and rank progression faster through eligible XP-earning actions.",
  },
  {
    title: "Auto-mining",
    icon: Coins,
    unit: "Passive FC",
    description:
      "Accumulate FC while you are away, including when your energy reaches zero. The final amount must be calculated and verified by the game server.",
  },
] as const;

export const Route = createFileRoute("/boosters")({
  head: () => ({
    meta: [
      { title: "Boosters — Football Coin" },
      {
        name: "description",
        content: "Explore the Football Coin booster ladder and understand every gameplay benefit.",
      },
    ],
  }),
  component: Boosters,
});

function Boosters() {
  const [rankIndex, setRankIndex] = useState(0);
  const [level, setLevel] = useState(1);
  const rank = RANKS[rankIndex]!;
  const selected = useMemo(
    () => rank.name + " " + ["I", "II", "III"][level - 1],
    [rank.name, level],
  );

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Power Lab" subtitle="Understand every upgrade before you activate it." />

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
              Five connected upgrades. One balanced system. Every rank improves your core gameplay
              capabilities. Paid upgrades only; there are no free booster drops.
            </p>
          </div>
          <div className="gold-icon flex size-14 shrink-0 items-center justify-center rounded-2xl">
            <Activity className="size-7 text-primary" />
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">8</p>
            <p className="text-[10px] text-muted-foreground">Main ranks</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">24</p>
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
          Boosters are being designed. No upgrade is currently active, no payment is taken, and no
          balance is changed on this page.
        </p>
        <div className="surface mt-3 flex items-center gap-2 rounded-xl p-3 text-[11px] text-muted-foreground">
          <Clock3 className="size-4 shrink-0 text-primary" /> Every main rank will have one fixed
          duration shared by its I, II and III levels.
        </div>
      </section>

      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <CreditCard className="size-4 text-primary" />
          <h3 className="text-sm font-bold">Purchases & linked account</h3>
        </div>
        <div className="mt-3 space-y-3">
          <div className="surface flex items-start gap-3 rounded-xl p-3">
            <span className="gold-icon flex size-9 shrink-0 items-center justify-center rounded-lg">
              <CreditCard className="size-4 text-primary" />
            </span>
            <div>
              <p className="text-xs font-bold">Inside Telegram</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                Digital booster purchases in the Telegram Mini App will use Telegram Stars (XTR).
              </p>
            </div>
          </div>
          <div className="surface flex items-start gap-3 rounded-xl p-3">
            <span className="gold-icon flex size-9 shrink-0 items-center justify-center rounded-lg">
              <Link2 className="size-4 text-primary" />
            </span>
            <div>
              <p className="text-xs font-bold">Web & Android</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                A separate local-currency checkout can serve the external game where platform rules
                allow. One linked player account keeps the same verified booster inventory across
                platforms.
              </p>
            </div>
          </div>
          <div className="surface flex items-start gap-3 rounded-xl p-3">
            <span className="gold-icon flex size-9 shrink-0 items-center justify-center rounded-lg">
              <ShieldCheck className="size-4 text-primary" />
            </span>
            <div>
              <p className="text-xs font-bold">Verified activation</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                The server must verify each payment, record the transaction and then activate the
                booster. A phone-side balance change can never count as payment confirmation.
              </p>
            </div>
          </div>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
          FC cannot be used to buy boosters. Prices and the final checkout screens will be added
          only after the booster economy and payment integration are ready.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider">Choose a rank to explore</h3>
          <span className="text-[10px] text-muted-foreground">01 — 08</span>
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
                ) : index === 0 ? (
                  <ChevronRight className="size-4 text-muted-foreground" />
                ) : (
                  <Lock className="size-3.5 text-muted-foreground" />
                )}
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {index === 0 ? "Entry tier · levels I–III" : "Locked until previous rank · preview"}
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
                onClick={() => setLevel(n)}
                className={
                  "min-h-10 rounded-lg border text-xs font-bold transition-colors " +
                  (level === n
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/50 text-muted-foreground")
                }
              >
                Level {["I", "II", "III"][n - 1]}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{selected}</span>
            <span className="text-[10px] text-primary">Balanced booster profile</span>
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
              Exact multipliers, FC costs, duration values and activation limits are intentionally
              not displayed yet. They will be finalized together so no tier breaks the game economy.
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

      <section className="surface rounded-2xl p-4">
        <h3 className="text-sm font-bold">How the booster ladder works</h3>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
          <li>
            • Eight main ranks: Rookie, Amateur, Professional, Elite, Champion, Master, Grandmaster
            and Legendary.
          </li>
          <li>
            • Each rank contains three sublevels: I, II and III. Higher sublevels are stronger
            within that rank.
          </li>
          <li>
            • Progress through lower ranks in order; higher ranks remain locked until the previous
            rank requirements are completed. All ranks can be previewed here.
          </li>
          <li>• Boosters are paid upgrades only. There are no free booster drops.</li>
          <li>• All three sublevels share the same fixed duration for their main rank.</li>
          <li>
            • FC remains your core tapping currency. XP remains progression, EP remains activity
            currency, and energy remains a gameplay meter.
          </li>
          <li>
            • Auto-mining must be timestamp-calculated and verified by the backend, not by an
            editable phone clock.
          </li>
        </ul>
      </section>
    </div>
  );
}
