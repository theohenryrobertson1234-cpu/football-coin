import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Check,
  ChevronRight,
  ClipboardList,
  Coins,
  Dumbbell,
  Flag,
  Target,
  Trophy,
  CalendarDays,
  ExternalLink,
  MessageCircle,
  Youtube,
  AtSign,
  Radio,
  LockKeyhole,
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
  const { state, claimTask } = useGame();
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
    filter === "All" || filter === "Community"
      ? DEMO_TASKS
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
    return sum + (done && !state.claimedTaskIds.includes(claimKey(task, now)) ? task.rewardEp : 0);
  }, 0);

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Task centre"
        subtitle="Daily challenges, weekly goals, career milestones and official community links."
      />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <ClipboardList className="size-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Player objectives
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              Make every session count.
            </h2>
          </div>
          <DemoBadge>Prototype</DemoBadge>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">
              {completed}/{DEMO_TASKS.length}
            </p>
            <p className="text-[10px] text-muted-foreground">Completed now</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-ep">{fmt(available)}</p>
            <p className="text-[10px] text-muted-foreground">EP to collect</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold">{claimed}</p>
            <p className="text-[10px] text-muted-foreground">Claims this cycle</p>
          </div>
        </div>
        <div className="relative mt-4">
          <div className="mb-2 flex justify-between text-[10px] text-muted-foreground">
            <span>Current objective completion</span>
            <span>{Math.round((completed / DEMO_TASKS.length) * 100)}%</span>
          </div>
          <Meter value={completed / DEMO_TASKS.length} label="Current objective completion" />
        </div>
      </section>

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
          A day counts after at least one successful pitch touch. Streaks use this device’s local
          calendar. Streak bonuses are not enabled until their reward rules are finalised.
        </p>
      </section>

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
                    {fmt(progress)} / {fmt(task.target)} · {task.rewardEp} EP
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
          Spotlight rotates each Monday. Complete the listed objectives in their normal task cards;
          campaign display does not create duplicate rewards.
        </p>
      </section>

      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" />
          <h3 className="text-sm font-bold">Task cycles</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Daily objectives reset at local midnight. Weekly objectives reset every Monday. Career
          milestones never reset. The prototype tracks taps locally; production resets and reward
          claims must use trusted server time.
        </p>
      </section>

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

      {showCommunity && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Official community missions
              </h3>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Stay connected across our platforms.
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
              <div className="surface mt-3 rounded-xl p-3">
                <p className="flex items-center gap-2 text-[10px] font-semibold">
                  <LockKeyhole className="size-3.5 text-primary" /> Verification not configured
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  {task.verification}
                </p>
              </div>
              {task.url ? (
                <a
                  href={task.url}
                  target="_blank"
                  rel="noreferrer"
                  className="gold-button mt-3 flex min-h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold"
                >
                  {task.actionLabel} <ExternalLink className="size-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="gold-button mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold opacity-50"
                >
                  {task.actionLabel} <LockKeyhole className="size-3.5" />
                </button>
              )}
            </section>
          ))}
        </section>
      )}

      <section className="surface rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-primary" />
          <h3 className="text-sm font-bold">Fair-play task rewards</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          EP is awarded only for supported, verifiable in-game objectives in this prototype.
          Community links are for discovery, not paid engagement. We will not reward likes,
          subscriptions or follows unless the relevant platform expressly permits the mechanic and a
          reliable, privacy-respecting verification method is available.
        </p>
      </section>
      <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
        Progress and EP claims are local prototype data. Production tasks require authenticated
        server-side progress, server-time resets, idempotent reward claims, audit logs and
        anti-abuse controls.
      </p>
    </div>
  );
}
