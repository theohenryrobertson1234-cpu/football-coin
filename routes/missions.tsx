import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Circle, Gift, Sparkles, Trophy } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/missions")({
  head: () => ({
    meta: [
      { title: "Achievements — Football Coin" },
      { name: "description", content: "Track your football milestones and claim rewards." },
      { property: "og:title", content: "Achievements — Football Coin" },
      { property: "og:description", content: "Track your football milestones and claim rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Missions,
});

function Missions() {
  const { state, missions, refreshMissions, claimMission } = useGame();
  const [claiming, setClaiming] = useState<string | null>(null);
  const claimLock = useRef(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const refresh = async () => {
    setLoading(true);
    setLoadError(false);
    const ok = await refreshMissions();
    setLoadError(!ok);
    setLoading(false);
  };

  useEffect(() => { void refresh(); }, [refreshMissions]);

  const claim = async (missionId: string) => {
    if (claimLock.current) return;
    claimLock.current = true;
    setClaiming(missionId);
    setNotice("");
    try {
      await claimMission(missionId);
      setNotice("Achievement reward added to your club balance.");
    } catch {
      setNotice("This reward is not ready to claim yet. Your progress is safe.");
      await refreshMissions();
    } finally {
      claimLock.current = false;
      setClaiming(null);
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Achievements" subtitle="Your milestones, progress and club rewards." />
      <section data-tour="achievements-ep" className="gold-card rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="gold-icon flex size-11 items-center justify-center rounded-xl">
            <Trophy className="size-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Your progress</p>
            <p className="font-display text-2xl font-bold text-gold">{state.ep.toLocaleString("en-NG")} EP</p>
          </div>
          <Sparkles className="size-6 text-primary" />
        </div>
      </section>

      {loading ? (
        <section role="status" className="gold-card rounded-2xl p-5 text-center">
          <Circle className="mx-auto size-8 animate-pulse text-muted-foreground" />
          <p className="mt-3 text-sm font-bold">Loading your achievements…</p>
        </section>
      ) : loadError ? (
        <section className="gold-card rounded-2xl p-5 text-center">
          <p role="alert" className="text-sm font-bold">We couldn’t load your achievements.</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
          <button type="button" onClick={() => void refresh()} className="gold-button mt-4 min-h-10 rounded-lg px-4 text-xs font-bold">Try again</button>
        </section>
      ) : missions.length === 0 ? (
        <section className="gold-card rounded-2xl p-5 text-center">
          <Circle className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-bold">No achievements available yet</p>
          <p className="mt-1 text-xs text-muted-foreground">Your milestones will appear here as they become available.</p>
          <button type="button" onClick={() => void refresh()} className="gold-button mt-4 min-h-10 rounded-lg px-4 text-xs font-bold">Refresh achievements</button>
        </section>
      ) : (
        <div data-tour="achievements-list" className="space-y-3">
          {missions.map((mission) => {
            const progress = Math.max(0, Math.min(100, (mission.progress / Math.max(1, mission.target)) * 100));
            const complete = mission.progress >= mission.target;
            return (
              <section key={mission.missionId} className="gold-card space-y-3 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <div className="gold-icon flex size-10 shrink-0 items-center justify-center rounded-xl">
                    {mission.claimed ? <CheckCircle2 className="size-5 text-primary" /> : <Gift className="size-5 text-primary" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{mission.title}</p>
                    {mission.description && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{mission.description}</p>}
                  </div>
                  {mission.claimed && <span className="text-[9px] font-bold uppercase text-primary">Claimed</span>}
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
                    <span>Progress</span>
                    <span className="tabular-nums">{Math.min(mission.progress, mission.target).toLocaleString("en-NG")} / {mission.target.toLocaleString("en-NG")}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-gold">
                    {mission.rewardEp > 0 ? `+${mission.rewardEp} EP` : ""}
                    {mission.rewardEp > 0 && mission.rewardXp > 0 ? " · " : ""}
                    {mission.rewardXp > 0 ? `+${mission.rewardXp} XP` : ""}
                  </p>
                  {mission.claimed ? (
                    <span className="text-xs text-primary">Reward collected</span>
                  ) : (
                    <button
                      type="button"
                      disabled={!complete || claiming !== null}
                      onClick={() => void claim(mission.missionId)}
                      className="gold-button min-h-9 rounded-lg px-4 text-[10px] font-bold disabled:opacity-40"
                    >
                      {claiming === mission.missionId ? "Collecting…" : complete ? "Claim reward" : "In progress"}
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
      {notice && <p role="status" className="rounded-xl surface p-3 text-center text-xs text-primary">{notice}</p>}
    </div>
  );
}
