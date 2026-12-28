import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Coins, History, RefreshCw, Zap } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Activity History — Football Coin" },
      {
        name: "description",
        content: "Review your recent Football Coin rewards and milestones.",
      },
      { property: "og:title", content: "Activity History — Football Coin" },
      { property: "og:description", content: "Review your recent Football Coin rewards and milestones." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityHistory,
});

function ActivityHistory() {
  const { state, refreshPlayerData, playerDataLoading } = useGame();
  const entries = state.activityLog;

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Activity history"
        subtitle="Your recent game activity and rewards."
      />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <History className="size-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Player record
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Recent activity</h2>
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">{fmt(state.taps)}</p>
            <p className="text-[10px] text-muted-foreground">Total taps</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-ep">
              {fmt(state.dailyStreak.current)}
            </p>
            <p className="text-[10px] text-muted-foreground">Current streak</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold">{entries.length}</p>
            <p className="text-[10px] text-muted-foreground">Recent entries</p>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold uppercase tracking-wider">Latest entries</h3>
        <button type="button" onClick={() => void refreshPlayerData()} disabled={playerDataLoading}
          className="surface inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-[10px] font-semibold text-muted-foreground disabled:opacity-50">
          <RefreshCw className={playerDataLoading ? "size-3 animate-spin" : "size-3"} />
          {playerDataLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {entries.length ? (
        <div className="space-y-2">
          {entries.map((entry) => {
            const Icon = entry.currency === "FC" ? Zap : entry.currency === "XP" ? Activity : Coins;
            const tone =
              entry.currency === "EP"
                ? "text-ep"
                : entry.currency === "XP"
                  ? "text-primary"
                  : "text-gold";
            return (
              <article key={entry.id} className="gold-card flex items-center gap-3 rounded-xl p-3">
                <div className="gold-icon flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <Icon className="size-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold">{entry.title}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{entry.detail}</p>
                  <p className="mt-1 text-[9px] text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <div
                  className={
                    "shrink-0 text-right font-display text-lg font-bold tabular-nums " + tone
                  }
                >
                  +{fmt(entry.amount)}
                  <span className="ml-1 text-[9px] font-semibold">{entry.currency}</span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="gold-card rounded-2xl px-5 py-10 text-center">
          <div className="gold-icon mx-auto flex size-14 items-center justify-center rounded-2xl">
            <Activity className="size-7 text-primary" />
          </div>
          <h3 className="mt-4 text-sm font-bold">No verified activity yet</h3>
          <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Play a few touches, reach a progression milestone or claim a mission reward. Your latest
            activity will appear here.
          </p>
          <Link
            to="/"
            className="gold-button mx-auto mt-5 flex min-h-11 w-full max-w-xs items-center justify-center rounded-xl text-xs font-bold"
          >
            Return to the pitch
          </Link>
        </section>
      )}

      <section className="surface rounded-2xl p-4">
        <p className="text-xs font-bold">Recent activity</p>
        <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
          Your recent game activity and rewards.
        </p>
      </section>
      <Link to="/profile" className="block text-center text-xs font-semibold text-primary">
        Back to profile
      </Link>
    </div>
  );
}
