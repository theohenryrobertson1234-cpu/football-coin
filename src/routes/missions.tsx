import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleCheck, Coins, Target, Trophy } from "lucide-react";
import { DemoBadge, Meter, PageTitle } from "@/components/game/ui";
import { DEMO_MISSIONS } from "@/game/config";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/missions")({
  head: () => ({
    meta: [
      { title: "Missions — Football Coin" },
      { name: "description", content: "Complete starter missions and earn Engagement Points." },
    ],
  }),
  component: Missions,
});

function Missions() {
  const { state, claimMission } = useGame();
  const claimedCount = state.claimedMissionIds.length;
  const readyCount = DEMO_MISSIONS.filter((mission) => {
    const progress =
      mission.progressKey === "taps"
        ? Math.min(state.taps, mission.target)
        : state.visitedMatches
          ? 1
          : 0;
    return progress >= mission.target && !state.claimedMissionIds.includes(mission.id);
  }).length;

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Mission board" subtitle="Take on objectives and earn Engagement Points." />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <Trophy className="size-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Starter challenges
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Earn your EP</h2>
          </div>
          <DemoBadge>Prototype</DemoBadge>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-ep">{fmt(state.ep)}</p>
            <p className="text-[10px] text-muted-foreground">EP balance</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">{readyCount}</p>
            <p className="text-[10px] text-muted-foreground">Ready to claim</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold">{claimedCount}</p>
            <p className="text-[10px] text-muted-foreground">Claimed</p>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider">Your objectives</h3>
        <span className="text-[10px] text-muted-foreground">One-time starter missions</span>
      </div>

      {DEMO_MISSIONS.map((mission, index) => {
        const progress =
          mission.progressKey === "taps"
            ? Math.min(state.taps, mission.target)
            : state.visitedMatches
              ? 1
              : 0;
        const complete = progress >= mission.target;
        const claimed = state.claimedMissionIds.includes(mission.id);
        const Icon = mission.progressKey === "taps" ? Target : CircleCheck;
        return (
          <section key={mission.id} className="gold-card rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="gold-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
                <Icon className="size-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold">{mission.title}</p>
                  {claimed && <DemoBadge>Claimed</DemoBadge>}
                  {!claimed && complete && <DemoBadge>Completed</DemoBadge>}
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  {mission.progressKey === "taps"
                    ? "Play the main tap game and reach the required number of touches."
                    : "Visit the Match Centre for the first time to complete this discovery objective."}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="font-semibold">Progress</span>
              <span className="tabular-nums text-muted-foreground">
                {fmt(progress)} / {fmt(mission.target)}
              </span>
            </div>
            <div className="mt-2">
              <Meter value={progress / mission.target} className="bg-ep" label={mission.title} />
            </div>
            <div className="surface mt-4 flex items-center justify-between gap-3 rounded-xl p-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  Mission reward
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-bold text-ep">
                  <Coins className="size-4" /> +{mission.rewardEp} EP
                </p>
              </div>
              <button
                type="button"
                data-game-sound="reward"
                disabled={!complete || claimed}
                onClick={() => claimMission(mission.id)}
                className="gold-button flex min-h-10 min-w-28 items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold disabled:opacity-50"
              >
                {claimed ? (
                  <>
                    <Check className="size-4" /> Claimed
                  </>
                ) : complete ? (
                  "Claim reward"
                ) : (
                  "In progress"
                )}
              </button>
            </div>
          </section>
        );
      })}

      <section className="surface rounded-2xl p-4">
        <h3 className="text-sm font-bold">What are EP?</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Engagement Points are separate from FC and XP. They are intended for optional predictions,
          fan challenges and event participation. EP is not cash, cannot be withdrawn and is not a
          promise of token value.
        </p>
      </section>
      <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
        Prototype missions are stored on this device and can be edited. Production rewards will be
        calculated and credited by the game server.
      </p>
    </div>
  );
}
