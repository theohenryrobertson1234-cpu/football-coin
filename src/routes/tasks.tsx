import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  ClipboardList,
  Coins,
  Dumbbell,
  Flag,
  ShieldCheck,
  Target,
  Trophy,
} from "lucide-react";
import { DemoBadge, Meter, PageTitle } from "@/components/game/ui";
import { DEMO_TASKS, type TaskDefinition } from "@/game/config";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — Football Coin" },
      { name: "description", content: "Complete football tasks, track your progress and earn EP." },
    ],
  }),
  component: Tasks,
});

const FILTERS = ["All", "Training", "Matchday", "Club"] as const;
type Filter = (typeof FILTERS)[number];

function getProgress(
  task: TaskDefinition,
  taps: number,
  visitedMatches: boolean,
  missions: number,
) {
  if (task.progressKey === "taps") return Math.min(taps, task.target);
  if (task.progressKey === "matches") return visitedMatches ? 1 : 0;
  return Math.min(missions, task.target);
}

function Tasks() {
  const { state, claimTask } = useGame();
  const [filter, setFilter] = useState<Filter>("All");
  const progressFor = (task: TaskDefinition) =>
    getProgress(task, state.taps, state.visitedMatches, state.claimedMissionIds.length);
  const visibleTasks = useMemo(
    () => (filter === "All" ? DEMO_TASKS : DEMO_TASKS.filter((task) => task.category === filter)),
    [filter],
  );
  const completed = DEMO_TASKS.filter((task) => progressFor(task) >= task.target).length;
  const claimed = state.claimedTaskIds.length;
  const availableRewards = DEMO_TASKS.reduce((sum, task) => {
    const done = progressFor(task) >= task.target;
    return sum + (done && !state.claimedTaskIds.includes(task.id) ? task.rewardEp : 0);
  }, 0);

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Task centre"
        subtitle="Every session moves your club forward. Complete objectives and earn EP."
      />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <ClipboardList className="size-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Club objectives
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Get it done.</h2>
          </div>
          <DemoBadge>Prototype</DemoBadge>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">
              {completed}/{DEMO_TASKS.length}
            </p>
            <p className="text-[10px] text-muted-foreground">Completed</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-ep">{fmt(availableRewards)}</p>
            <p className="text-[10px] text-muted-foreground">EP to collect</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold">{claimed}</p>
            <p className="text-[10px] text-muted-foreground">Rewards claimed</p>
          </div>
        </div>
        <div className="relative mt-4">
          <div className="mb-2 flex justify-between text-[10px] text-muted-foreground">
            <span>Club task progress</span>
            <span>{Math.round((completed / DEMO_TASKS.length) * 100)}%</span>
          </div>
          <Meter value={completed / DEMO_TASKS.length} label="Club task progress" />
        </div>
      </section>

      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" />
          <h3 className="text-sm font-bold">Your task rules</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Complete an objective, then claim its EP reward once. Tasks currently track your saved
          prototype progress on this device. These are career objectives, not daily or weekly
          resets.
        </p>
      </section>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider">Available objectives</h3>
        <span className="text-[10px] text-muted-foreground">{visibleTasks.length} tasks</span>
      </div>
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-secondary/60 p-1">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-lg py-2 text-[10px] font-bold transition-colors ${filter === item ? "gold-button" : "text-muted-foreground"}`}
          >
            {item}
          </button>
        ))}
      </div>

      {visibleTasks.map((task) => {
        const progress = progressFor(task);
        const done = progress >= task.target;
        const isClaimed = state.claimedTaskIds.includes(task.id);
        const Icon =
          task.category === "Training" ? Dumbbell : task.category === "Matchday" ? Flag : Target;
        return (
          <section key={task.id} className="gold-card rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="gold-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
                <Icon className="size-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold">{task.title}</p>
                  {isClaimed ? (
                    <DemoBadge>Claimed</DemoBadge>
                  ) : done ? (
                    <DemoBadge>Completed</DemoBadge>
                  ) : null}
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  {task.description}
                </p>
                <p className="mt-2 text-[9px] font-bold uppercase tracking-wider text-primary">
                  {task.category}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="font-semibold">Progress</span>
              <span className="tabular-nums text-muted-foreground">
                {fmt(progress)} / {fmt(task.target)}
              </span>
            </div>
            <div className="mt-2">
              <Meter value={progress / task.target} label={task.title} />
            </div>
            <div className="surface mt-4 flex items-center justify-between gap-2 rounded-xl p-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  Task reward
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-bold text-ep">
                  <Coins className="size-4" /> +{task.rewardEp} EP
                </p>
              </div>
              {isClaimed ? (
                <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                  <Check className="size-4" /> Collected
                </span>
              ) : done ? (
                <button
                  type="button"
                  onClick={() => claimTask(task.id)}
                  className="gold-button min-h-10 rounded-lg px-4 text-xs font-bold"
                >
                  Claim EP
                </button>
              ) : (
                <Link
                  to={task.actionTo}
                  className="gold-button flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-bold"
                >
                  {task.actionLabel} <ChevronRight className="size-3.5" />
                </Link>
              )}
            </div>
          </section>
        );
      })}

      <section className="surface rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-primary" />
          <h3 className="text-sm font-bold">More tasks are coming</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Future task sets can include daily training, weekly club targets, event challenges, squad
          development and seasonal milestones. Reset schedules and reward values will be configured
          with the live game economy before launch.
        </p>
      </section>
      <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
        Prototype rewards are local and editable. Production task completion and EP credits must be
        validated by the game server.
      </p>
    </div>
  );
}
