import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Clock3, RefreshCw, ShieldCheck, Trophy } from "lucide-react";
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
  const { claimTask, state, playerData } = useGame();
  const [tasks, setTasks] = useState<Row[]>([]);
  const [claims, setClaims] = useState<Row[]>([]);
  const [missionClaimRows, setMissionClaimRows] = useState<Row[]>([]);
  const [proof, setProof] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [taskRows, claimRows, missionRows] = await Promise.all([
        selectRows<Row>("tasks", { active: "eq.true", order: "cadence.asc" }),
        selectRows<Row>("task_claims", { order: "created_at.desc", limit: "100" }),
        selectRows<Row>("player_mission_claims", { order: "claimed_at.desc", limit: "100" }),
      ]);
      setTasks(taskRows.filter((task) => Number(task.reward_coins) > 0));
      setClaims(claimRows);
      setMissionClaimRows(missionRows);
      setError("");
    } catch {
      setError("Tasks could not load. Please reopen the game and try again.");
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
    const id = String(task.id);
    const taskKey = String(task.task_key);
    const manual = String(task.task_type) === "manual_review";
    const submittedProof = (proof[id] ?? "").trim();
    if (manual && submittedProof.length < 3) {
      setError("Enter the public username for the account you used to follow us.");
      return;
    }
    setBusy(id); setNotice(""); setError("");
    try {
      const result = await claimTask(taskKey, manual ? submittedProof : undefined);
      if (result?.status === "pending") {
        setNotice("Your follow task has been submitted for manual review. The reward will be added after approval.");
      } else {
        setNotice(`Task completed — ${Number(result?.awardedFc ?? task.reward_coins).toLocaleString("en-NG")} FC awarded.`);
      }
      await refresh();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(message.includes("task_not_completed")
        ? "Complete the required gameplay progress before claiming this task."
        : message.includes("already_claimed")
          ? "You have already claimed this task for the current period."
          : "We could not submit this task. Please check your progress and try again.");
      await refresh();
    } finally {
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
    const rejected = status === "rejected";
    const reward = Number(task.reward_coins) || 0;
    return (
      <article key={taskId} className="gold-card space-y-3 rounded-2xl p-4">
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
        ) : rejected ? (
          <p className="text-xs text-muted-foreground">This submission was not approved. Contact support if you think this is a mistake.</p>
        ) : (
          <button
            type="button"
            onClick={() => void submit(task)}
            disabled={busy === taskId || (!manual && !complete)}
            className="gold-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-45"
          >
            <RefreshCw className={`size-4 ${busy === taskId ? "animate-spin" : ""}`} />
            {busy === taskId ? "Checking…" : manual ? "Submit for review" : complete ? "Claim reward" : "Complete challenge"}
          </button>
        )}
      </article>
    );
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Task centre" subtitle="Complete challenges and earn FC rewards." />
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
      {error && <p role="alert" className="surface rounded-xl p-3 text-xs text-destructive">{error}</p>}
      {loading ? <div className="surface rounded-xl p-4 text-xs text-muted-foreground">Loading your challenges…</div> : (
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
      <button type="button" onClick={() => void refresh()} disabled={loading} className="surface flex min-h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-muted-foreground">
        <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh tasks
      </button>
    </div>
  );
}
