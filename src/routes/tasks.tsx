import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Check,
  ChevronRight,
  Coins,
  Dumbbell,
  Flag,
  Target,
  ExternalLink,
  MessageCircle,
  Youtube,
  AtSign,
  Radio,
  Flame,
} from "lucide-react";
import { DemoBadge, Meter, PageTitle } from "@/components/game/ui";
import { DEMO_TASKS, SOCIAL_TASKS, type TaskDefinition } from "@/game/config";
import { campaignForWeek, campaignTasks } from "@/game/campaigns";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — Football Coin" },
      { name: "description", content: "Daily, weekly, career and community objectives." },
    ],
  }),
  component: Tasks,
});

const FILTERS = ["All", "Daily", "Weekly", "Career", "Community"] as const;
type Filter = (typeof FILTERS)[number];

function dayKey(date: Date) {
  return (
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(date.getDate()).padStart(2, "0")
  );
}
function dayDistance(fromKey: string, toKey: string) {
  const from = Date.parse(fromKey + "T00:00:00Z");
  const to = Date.parse(toKey + "T00:00:00Z");
  if (!Number.isFinite(from) || !Number.isFinite(to)) return Number.POSITIVE_INFINITY;
  return Math.round((to - from) / 86_400_000);
}
function weekKey(date: Date) {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return dayKey(monday);
}
function claimKey(task: TaskDefinition, now: Date) {
  if (task.cadence === "daily") return task.id + ":" + dayKey(now);
  if (task.cadence === "weekly") return task.id + ":" + weekKey(now);
  return task.id;
}
function progressFor(task: TaskDefinition, state: ReturnType<typeof useGame>["state"], now: Date) {
  if (task.progressKey === "taps") return Math.min(state.taps, task.target);
  if (task.progressKey === "dailyTaps")
    return Math.min(
      state.taskCounters.dayKey === dayKey(now) ? state.taskCounters.dayTaps : 0,
      task.target,
    );
  if (task.progressKey === "weeklyTaps")
    return Math.min(
      state.taskCounters.weekKey === weekKey(now) ? state.taskCounters.weekTaps : 0,
      task.target,
    );
  if (task.progressKey === "matches") return state.visitedMatches ? 1 : 0;
  return Math.min(state.claimedMissionIds.length, task.target);
}
function CommunityIcon({ platform }: { platform: string }) {
  if (platform === "YouTube") return <Youtube className="size-5 text-primary" />;
  if (platform === "X") return <AtSign className="size-5 text-primary" />;
  if (platform === "WhatsApp") return <MessageCircle className="size-5 text-primary" />;
  return <Radio className="size-5 text-primary" />;
}

function Tasks() {
  const { state, claimTask, actionError } = useGame();
  const [claimingTask, setClaimingTask] = useState<string | null>(null);
  const [taskNotice, setTaskNotice] = useState("");
  const verifyCommunityTask = async (taskId: string) => {
    setClaimingTask(taskId);
    setTaskNotice("");
    try {
      await claimTask(taskId);
      setTaskNotice("The server has verified your membership and processed the claim.");
    } catch (error) {
      setTaskNotice(
        error instanceof Error ? error.message : "The server could not verify this task.",
      );
    } finally {
      setClaimingTask(null);
    }
  };
  const [filter, setFilter] = useState<Filter>("All");
  const now = new Date();
  const todayKey = dayKey(now);
  const currentWeekKey = weekKey(now);
  const campaign = campaignForWeek(currentWeekKey);
  const featuredTasks = campaignTasks(campaign, DEMO_TASKS);
  const streakAge = state.dailyStreak.lastActiveDayKey
    ? dayDistance(state.dailyStreak.lastActiveDayKey, todayKey)
    : Number.POSITIVE_INFINITY;
  const activeStreak = streakAge >= 0 && streakAge <= 1 ? state.dailyStreak.current : 0;
  const streakStatus =
    streakAge === 0
      ? "Today’s session is counted. Come back tomorrow to extend your streak."
      : streakAge === 1
        ? "Your streak is waiting. Make at least one successful touch today."
        : streakAge === Number.POSITIVE_INFINITY
          ? "Make your first successful touch today to start a streak."
          : "Your previous streak has ended. A new one can start with today’s first touch.";
  const visibleTasks =
    filter === "All"
      ? DEMO_TASKS
      : filter === "Community"
        ? []
        : DEMO_TASKS.filter((task) => task.cadence === filter.toLowerCase());
  const showCommunity = filter === "All" || filter === "Community";
  const completed = DEMO_TASKS.filter(
    (task) => progressFor(task, state, now) >= task.target,
  ).length;
  const claimed = DEMO_TASKS.filter((task) =>
    state.claimedTaskIds.includes(claimKey(task, now)),
  ).length;
  const available = DEMO_TASKS.reduce((sum, task) => {
    const done = progressFor(task, state, now) >= task.target;
    return sum + (done && !state.claimedTaskIds.includes(claimKey(task, now)) ? task.rewardFc : 0);
  }, 0);

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Task centre" subtitle="Small goals. Extra FC. Back to the pitch." />

      <section className="gold-card relative overflow-hidden rounded-2xl p-4">
        <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-primary/10 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-11 items-center justify-center rounded-xl">
            <Flame className="size-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              Training consistency
            </p>
            <h3 className="font-display text-xl font-bold">
              {activeStreak} day{activeStreak === 1 ? "" : "s"} in a row
            </h3>
          </div>
          <div className="text-right">
            <p className="font-display text-xl font-bold">{state.dailyStreak.best}</p>
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">Best streak</p>
          </div>
        </div>
        <p className="relative mt-3 text-xs leading-relaxed text-muted-foreground">
          {streakStatus}
        </p>
        <p className="relative mt-2 text-[10px] text-muted-foreground">
          A day counts after at least one successful pitch touch. Keep your training rhythm going.
        </p>
      </section>

      {false && filter === "All" && (
        <section className="gold-card relative overflow-hidden rounded-2xl p-4">
          <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex items-center justify-between gap-2">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary">
                {campaign.eyebrow}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold">{campaign.title}</h3>
            </div>
            <DemoBadge>{campaign.eventLabel}</DemoBadge>
          </div>
          <p className="relative mt-2 text-xs leading-relaxed text-muted-foreground">
            {campaign.description}
          </p>
          <div className="relative mt-4 space-y-2">
            {featuredTasks.map((task) => {
              const progress = progressFor(task, state, now);
              const done = progress >= task.target;
              const key = claimKey(task, now);
              const isClaimed = state.claimedTaskIds.includes(key);
              return (
                <div key={task.id} className="surface flex items-center gap-3 rounded-xl p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold">{task.title}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {fmt(progress)} / {fmt(task.target)} · {task.rewardFc} FC
                    </p>
                    <div className="mt-2">
                      <Meter value={progress / task.target} label={task.title} />
                    </div>
                  </div>
                  {isClaimed ? (
                    <Check className="size-4 shrink-0 text-primary" />
                  ) : done ? (
                    <button
                      type="button"
                      data-game-sound="reward"
                      onClick={() => claimTask(task.id)}
                      className="gold-button min-h-9 shrink-0 rounded-lg px-3 text-[10px] font-bold"
                    >
                      Claim
                    </button>
                  ) : (
                    <Link
                      to={task.actionTo}
                      className="gold-button flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-3 text-[10px] font-bold"
                    >
                      Go <ChevronRight className="size-3" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
          <p className="relative mt-3 text-[9px] leading-relaxed text-muted-foreground">
            A fresh set of spotlight objectives keeps your weekly training varied.
          </p>
        </section>
      )}

      <div className="grid grid-cols-5 gap-1 rounded-xl bg-secondary/60 p-1">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
            className={
              "rounded-lg py-2 text-[9px] font-bold transition-colors " +
              (filter === item ? "gold-button" : "text-muted-foreground")
            }
          >
            {item}
          </button>
        ))}
      </div>

      {filter !== "Community" && (
        <section className="gold-card rounded-2xl p-4">
          <h3 className="text-sm font-bold">Live task catalogue</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Daily, weekly and career task definitions and verified progress are not yet exposed by
            the backend read API supplied for this build. Demo objectives are hidden so they cannot
            promise or display unverified FC rewards.
          </p>
        </section>
      )}

      {filter !== "Community" &&
        visibleTasks.map((task) => {
          const progress = progressFor(task, state, now);
          const done = progress >= task.target;
          const key = claimKey(task, now);
          const isClaimed = state.claimedTaskIds.includes(key);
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
                    <DemoBadge>{task.cadence === "career" ? "Career" : task.cadence}</DemoBadge>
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
                  <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-bold text-gold">
                    <Coins className="size-4" /> +{task.rewardFc} FC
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
                    Claim FC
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

      {showCommunity && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider">Community links</h3>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Follow Football Coin updates when official links are available.
              </p>
            </div>
            <DemoBadge>Community</DemoBadge>
          </div>
          {SOCIAL_TASKS.map((task) => (
            <section key={task.id} className="gold-card rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="gold-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <CommunityIcon platform={task.platform} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold">{task.title}</p>
                    <DemoBadge>{task.platform}</DemoBadge>
                    <DemoBadge>{task.cadence}</DemoBadge>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                    {task.description}
                  </p>
                </div>
              </div>
              {task.url ? (
                <>
                  <a
                    href={task.url}
                    target="_blank"
                    rel="noreferrer"
                    className="gold-button mt-3 flex min-h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold"
                  >
                    {task.actionLabel} <ExternalLink className="size-3.5" />
                  </a>
                  {task.platform === "Telegram" && (
                    <button
                      type="button"
                      disabled={claimingTask === task.id}
                      onClick={() => void verifyCommunityTask(task.id)}
                      className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/40 px-3 text-xs font-bold text-primary disabled:opacity-50"
                    >
                      {claimingTask === task.id
                        ? "Checking membership…"
                        : "Verify membership & claim"}
                    </button>
                  )}
                </>
              ) : (
                <p className="surface mt-3 rounded-lg px-3 py-2 text-[10px] leading-relaxed text-muted-foreground">
                  Official Football Coin link will appear here soon.
                </p>
              )}
            </section>
          ))}
          {taskNotice && (
            <p role="status" className="text-xs text-primary">
              {taskNotice}
            </p>
          )}
          {actionError && (
            <p role="alert" className="text-xs text-destructive">
              {actionError}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
