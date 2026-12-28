import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Clock3, RefreshCw, ShieldCheck, Trophy, Coins, Target } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { pickNumber, selectRows, type Row } from "@/game/backend";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — Football Coin" },
      { name: "description", content: "Complete daily, weekly and community tasks to earn FC." },
      { property: "og:title", content: "Tasks — Football Coin" },
      { property: "og:description", content: "Complete daily, weekly and community tasks to earn FC." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tasks,
});

const periodKey = (cadence: string) => {
  const now = new Date();
  if (cadence === "daily") return now.toISOString().slice(0, 10);
  if (cadence === "weekly") {
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    return monday.toISOString().slice(0, 10);
  }
  return "lifetime";
};

function Tasks() {
  const { claimTask, state, playerData, authenticated } = useGame();
  const [tasks, setTasks] = useState<Row[]>([]);
  const [claims, setClaims] = useState<Row[]>([]);
  const [missionClaimRows, setMissionClaimRows] = useState<Row[]>([]);
  const [proof, setProof] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const claimLock = useRef(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      // Each read is independent: a temporary mission-claims failure must not hide
      // the task catalogue or the player's task-claim status.
      const results = await Promise.allSettled([
        selectRows<Row>("tasks", { active: "eq.true", order: "cadence.asc" }),
        selectRows<Row>("task_claims", { order: "created_at.desc", limit: "100" }),
        selectRows<Row>("player_mission_claims", { order: "claimed_at.desc", limit: "100" }),
      ]);
      const [taskResult, claimResult, missionResult] = results;
      let failed = false;
      if (taskResult.status === "fulfilled") {
        setTasks(taskResult.value.filter((task) => Number(task.reward_coins) > 0));
      } else failed = true;
      if (claimResult.status === "fulfilled") setClaims(claimResult.value);
      else failed = true;
      if (missionResult.status === "fulfilled") setMissionClaimRows(missionResult.value);
      else failed = true;
      setLoadError(failed);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const stats: Row = playerData.dailyStats[0] ?? {};
  const totalTaps = pickNumber(playerData.profile, "total_taps") ?? state.taps;
  const currentDay = new Date().toISOString().slice(0, 10);
  const monday = periodKey("weekly");
  const dailyTaps = String(stats.daily_key ?? "") === currentDay ? pickNumber(stats, "daily_taps") ?? 0 : 0;
  const weeklyTaps = String(stats.weekly_key ?? "") === monday ? pickNumber(stats, "weekly_taps") ?? 0 : 0;
  // The activity feed is deliberately capped at 50 rows; use the dedicated claim table
  // so lifetime mission progress does not disappear after a player generates more activity.
  const missionClaims = missionClaimRows.length;
  const currentClaims = tasks.map((task) => {
    const cadence = String(task.cadence ?? "once");
    return claims.find((row) => String(row.task_id) === String(task.id) && String(row.period_key) === periodKey(cadence));
  });
  const completedCount = currentClaims.filter((claim) => String(claim?.status ?? "") === "verified").length;
  const pendingCount = currentClaims.filter((claim) => String(claim?.status ?? "") === "pending").length;
  const totalRewards = tasks.reduce((sum, task) => sum + Math.max(0, Number(task.reward_coins) || 0), 0);
  const claimedRewards = tasks.reduce((sum, task, index) => sum + (String(currentClaims[index]?.status ?? "") === "verified" ? Math.max(0, Number(task.reward_coins) || 0) : 0), 0);
  const completion = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0;

  const progressFor = (task: Row) => {
    const type = String(task.progress_type ?? "");
    if (type === "career_taps") return totalTaps;
    if (type === "daily_taps") return dailyTaps;
    if (type === "weekly_taps") return weeklyTaps;
    if (type === "mission_claims") return missionClaims;
    return 0;
  };

  const groups = useMemo(() => [
    { key: "daily", title: "Daily challenges", subtitle: "Reset every day" },
    { key: "weekly", title: "Weekly challenges", subtitle: "A fresh challenge every week" },
    { key: "once", title: "Community & career", subtitle: "Complete once per account" },
  ], []);

  const submit = async (task: Row) => {
    if (!authenticated || claimLock.current) return;
    const id = String(task.id);
    const taskKey = String(task.task_key);
    const manual = String(task.task_type) === "manual_review";
    const submittedProof = (proof[id] ?? "").trim();
    if (manual && submittedProof.length < 3) {
      return;
    }
    claimLock.current = true;
    setBusy(id); setNotice("");
    try {
      const result = await claimTask(taskKey, manual ? submittedProof : undefined);
      if (result?.status === "pending") {
        setNotice("Your follow task has been submitted for manual review. The reward will be added after approval.");
      } else {
        setNotice(`Task completed — ${Number(result?.awardedFc ?? task.reward_coins).toLocaleString("en-NG")} FC awarded.`);
      }
      await refresh();
    } catch {
      setNotice("We couldn't complete that task. Please try again.");
      await refresh();
    } finally {
      claimLock.current = false;
      setBusy(null);
    }
  };

  const renderTask = (task: Row) => {
    const taskId = String(task.id);
    const cadence = String(task.cadence ?? "once");
    const key = periodKey(cadence);
    const claim = claims.find((row) => String(row.task_id) === taskId && String(row.period_key) === key);
    const status = String(claim?.status ?? "");
    const manual = String(task.task_type) === "manual_review";
    const telegramVerification = String(task.task_type ?? "").startsWith("telegram_channel:");
    const taskIdentity = [task.task_key, task.title, task.description]
      .map((value) => String(value ?? ""))
      .join(" ")
      .toLowerCase();
    const isYouTube = taskIdentity.includes("youtube");
    const isTelegramChannel = taskIdentity.includes("channel");
    const isTelegramGroup = taskIdentity.includes("group");
    const socialPlatform = isYouTube ? "YouTube" : isTelegramChannel || isTelegramGroup ? "Telegram" : "TikTok";
    const socialTarget = isYouTube ? "YouTube channel" : isTelegramChannel ? "Telegram channel" : isTelegramGroup ? "Telegram group" : "TikTok profile";
    const socialUrl = isYouTube
      ? "https://www.youtube.com/@FootballCoinOfficial"
      : isTelegramChannel
        ? "https://t.me/footballcoinofficial"
        : isTelegramGroup
          ? "https://t.me/+6kpAhVH0LlpiNTE0"
          : "https://www.tiktok.com/@footballcoin5";
    const progress = progressFor(task);
    const target = Math.max(1, Number(task.target_count) || 1);
    const complete = progress >= target;
    const claimed = status === "verified";
    const pending = status === "pending";
    const reward = Number(task.reward_coins) || 0;
    return (
      <article data-tour="tasks-card" key={taskId} className="gold-card space-y-3 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="gold-icon flex size-10 shrink-0 items-center justify-center rounded-xl">
            {claimed ? <Check className="size-5 text-primary" /> : manual ? <ShieldCheck className="size-5 text-primary" /> : <Trophy className="size-5 text-primary" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold">{String(task.title)}</h3>
              <span className="rounded-full border border-primary/25 px-2 py-0.5 text-[9px] font-bold uppercase text-primary">{manual ? "Community" : cadence}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{String(task.description ?? "")}</p>
            <p className="mt-2 font-display text-lg font-bold text-gold">+{reward} FC</p>
          </div>
        </div>
        {manual ? (
          <>
            <a
              href={socialUrl}
              target="_blank"
              rel="noreferrer"
              className="gold-button flex min-h-10 items-center justify-center rounded-lg text-xs font-bold"
            >
              Open official {socialTarget}
            </a>
            <label className="block text-[10px] font-semibold text-muted-foreground" htmlFor={`proof-${taskId}`}>
              Your public {socialPlatform} username
            </label>
            <input
              id={`proof-${taskId}`}
              value={proof[taskId] ?? ""}
              onChange={(event) => setProof((current) => ({ ...current, [taskId]: event.target.value }))}
              placeholder={isYouTube ? "@yourYouTubeHandle" : socialPlatform === "Telegram" ? "@yourTelegramUsername" : "@yourTikTokUsername"}
              disabled={pending || claimed}
              className="surface min-h-11 w-full rounded-lg px-3 text-sm outline-none focus:ring-1 focus:ring-primary"
            />
          </>
        ) : telegramVerification ? (
          <a href={socialUrl} target="_blank" rel="noreferrer" className="gold-button flex min-h-10 items-center justify-center rounded-lg text-xs font-bold">Open official {socialTarget}</a>
        ) : (
          <div>
            <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
              <span>Progress</span><span>{Math.min(progress, target)} / {target}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.min(100, progress / target * 100)}%` }} />
            </div>
          </div>
        )}
        {claimed ? (
          <p className="flex items-center gap-2 text-xs font-semibold text-primary"><Check className="size-4" /> Reward claimed</p>
        ) : pending ? (
          <p className="flex items-center gap-2 text-xs text-amber-300"><Clock3 className="size-4" /> Submitted · awaiting review</p>
        ) : (
          <button data-tour="tasks-claim"
            type="button"
            onClick={() => void submit(task)}
            disabled={!authenticated || busy !== null || (!manual && !telegramVerification && !complete)}
            className="gold-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-45"
          >
            <RefreshCw className={`size-4 ${busy === taskId ? "animate-spin" : ""}`} />
            {busy === taskId ? "Checking…" : manual ? "Submit for review" : telegramVerification ? "Verify membership" : complete ? "Claim reward" : "Complete challenge"}
          </button>
        )}
      </article>
    );
  };

  return (
    <div data-tour="tasks-summary" className="gold-world space-y-4">
      <PageTitle title="Task centre" subtitle="Complete challenges and earn FC rewards." />
      <section className="gold-card space-y-4 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">Your challenge season</p><h2 className="mt-1 font-display text-2xl font-bold uppercase">Make every tap count</h2></div>
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl"><Target className="size-6 text-primary"/></div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-primary/20 bg-background/40 p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Completed</p><p className="mt-1 font-display text-2xl font-bold tabular-nums">{loading ? "—" : completedCount}<span className="text-xs text-muted-foreground">/{tasks.length}</span></p></div>
          <div className="rounded-xl border border-primary/20 bg-background/40 p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">In review</p><p className="mt-1 font-display text-2xl font-bold tabular-nums">{loading ? "—" : pendingCount}</p></div>
          <div className="rounded-xl border border-primary/20 bg-background/40 p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">FC earned</p><p className="mt-1 font-display text-2xl font-bold tabular-nums text-gold">{loading ? "—" : claimedRewards.toLocaleString("en-NG")}</p></div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between text-[10px]"><span className="font-semibold text-muted-foreground">Challenge completion</span><span className="font-bold text-primary">{loading ? "—" : `${completion}%`}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{width: `${completion}%`}}/></div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-primary/5 px-3 py-2.5 text-xs"><span className="flex items-center gap-2 text-muted-foreground"><Coins className="size-4 text-gold"/>Total rewards across loaded tasks</span><span className="font-display text-lg font-bold text-gold">+{totalRewards.toLocaleString("en-NG")} FC</span></div>
      </section>
      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="text-sm font-bold">Complete challenges. Earn rewards.</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Complete gameplay challenges and submit your social tasks for review to earn FC.</p>
          </div>
        </div>
      </section>
      {notice && <p role="status" className="surface rounded-xl p-3 text-xs text-primary">{notice}</p>}
      {loadError && <p role="alert" className="surface rounded-xl p-3 text-xs text-destructive">We couldn’t load your challenges. Check your connection and tap Refresh tasks to try again.</p>}
      {loading ? <div className="surface rounded-xl p-4 text-xs text-muted-foreground">Loading your challenges…</div> : tasks.length === 0 ? loadError ? null : <div className="surface rounded-xl p-4 text-xs text-muted-foreground">There are no active challenges right now. Please check again later.</div> : (
        groups.map((group) => {
          const items = tasks.filter((task) => String(task.cadence ?? "once") === group.key);
          if (!items.length) return null;
          return (
            <section key={group.key} className="space-y-3">
              <div><h2 className="font-display text-lg font-bold">{group.title}</h2><p className="text-[10px] text-muted-foreground">{group.subtitle}</p></div>
              {items.map(renderTask)}
            </section>
          );
        })
      )}
      <button data-tour="tasks-refresh" type="button" onClick={() => void refresh()} disabled={loading} className="surface flex min-h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-muted-foreground">
        <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh tasks
      </button>
    </div>
  );
}
