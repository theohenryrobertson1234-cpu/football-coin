import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, ShieldCheck } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/missions")({
  head: () => ({
    meta: [
      { title: "Missions — Football Coin" },
      { name: "description", content: "Server-verified progression and engagement missions." },
    ],
  }),
  component: Missions,
});

function Missions() {
  const { state } = useGame();
  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Mission board" subtitle="Verified objectives and progression." />
      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <Sparkles className="size-6 text-primary" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Engagement points
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              {state.ep.toLocaleString("en-NG")} EP
            </h2>
          </div>
        </div>
        <div className="surface relative mt-5 flex items-start gap-3 rounded-xl p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-bold">Missions are being connected to server progress</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              The backend details supplied so far cover wallet balances, taps, play-time, task
              claims and referrals. They do not include a mission catalogue or EP claim contract.
              Prototype missions are hidden so this screen cannot display or grant unverified
              rewards.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
