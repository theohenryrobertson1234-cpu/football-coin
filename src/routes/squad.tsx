import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Users,
  GraduationCap,
  Building2,
  Pickaxe,
  Shield,
  Zap,
  ChevronRight,
  Lock,
  Sparkles,
} from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";

const upgrades = [
  {
    id: "coach",
    title: "Coaching staff",
    level: "Level 1",
    icon: GraduationCap,
    desc: "A stronger coaching team will improve the efficiency of your club.",
    detail: "Future upgrade path: tap efficiency, training bonuses and coaching milestones.",
    status: "In development",
  },
  {
    id: "stadium",
    title: "Home stadium",
    level: "Level 1",
    icon: Building2,
    desc: "Grow your ground and prepare for bigger community events.",
    detail: "Future upgrade path: energy capacity, stadium atmosphere and club identity.",
    status: "In development",
  },
  {
    id: "academy",
    title: "Youth academy",
    level: "Not built",
    icon: Shield,
    desc: "Develop the next generation of fictional club talent.",
    detail: "Future upgrade path: academy prospects, squad stories and progression quests.",
    status: "Planned",
  },
  {
    id: "passive",
    title: "Club operations",
    level: "Not built",
    icon: Pickaxe,
    desc: "A future management layer for players who enjoy strategy.",
    detail: "Any future rewards will use transparent, server-verified rules.",
    status: "Planned",
  },
];

export const Route = createFileRoute("/squad")({
  head: () => ({
    meta: [
      { title: "Squad — Football Coin" },
      { name: "description", content: "Build your club, coaching staff and stadium." },
    ],
  }),
  component: Squad,
});

function Squad() {
  const [selected, setSelected] = useState("coach");
  const active = upgrades.find((item) => item.id === selected) ?? upgrades[0]!;
  const Icon = active.icon;
  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Club HQ" subtitle="Build the foundations of your football world." />
      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 size-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-primary">
              Your club
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase">The Founders</h2>
            <p className="mt-1 max-w-[230px] text-xs text-muted-foreground">
              Every great football story starts with a vision.
            </p>
          </div>
          <div className="gold-icon flex size-14 items-center justify-center rounded-2xl">
            <Users className="size-7 text-primary" />
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          {[
            ["01", "Manager"],
            ["01", "Stadium"],
            ["00", "Trophies"],
          ].map(([value, label]) => (
            <div key={label} className="surface rounded-xl p-3">
              <p className="font-display text-xl font-bold text-gold">{value}</p>
              <p className="text-[10px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </section>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider">Club development</h2>
        <DemoBadge>Preview</DemoBadge>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {upgrades.map((item) => {
          const ItemIcon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected === item.id}
              onClick={() => setSelected(item.id)}
              className={`gold-card rounded-2xl p-3 text-left transition-all active:scale-[0.98] ${selected === item.id ? "border-primary/70 ring-1 ring-primary/40" : ""}`}
            >
              <div className="flex items-start justify-between">
                <span className="gold-icon flex size-10 items-center justify-center rounded-xl">
                  <ItemIcon className="size-5 text-primary" />
                </span>
                {item.status === "Planned" ? (
                  <Lock className="size-3.5 text-muted-foreground" />
                ) : (
                  <Sparkles className="size-3.5 text-primary" />
                )}
              </div>
              <p className="mt-3 text-xs font-bold">{item.title}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">{item.level}</p>
            </button>
          );
        })}
      </div>
      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="gold-icon flex size-11 items-center justify-center rounded-xl">
            <Icon className="size-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{active.title}</p>
            <p className="text-[10px] text-primary">{active.status}</p>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{active.desc}</p>
        <div className="surface mt-3 rounded-xl p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
            Development roadmap
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{active.detail}</p>
        </div>
        <button
          type="button"
          disabled
          className="gold-button mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold opacity-70"
        >
          <Lock className="size-3.5" /> Upgrades unlock in a future update
        </button>
      </section>
      <p className="flex items-start gap-2 px-1 text-[10px] leading-relaxed text-muted-foreground">
        <Zap className="mt-0.5 size-3.5 shrink-0 text-primary" /> No FC is spent and no upgrade is
        purchased in this preview. Upgrade costs and effects will be designed before activation.
      </p>
    </div>
  );
}
