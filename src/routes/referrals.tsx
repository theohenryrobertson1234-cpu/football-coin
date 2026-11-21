import { createFileRoute } from "@tanstack/react-router";
import { Share2, Users, UserPlus, Trophy } from "lucide-react";
import { PageTitle } from "@/components/game/ui";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Invite Friends — Football Coin" },
      { name: "description", content: "Bring your people into the Football Coin world." },
    ],
  }),
  component: Referrals,
});

function Referrals() {
  const shareGame = async () => {
    const url = window.location.origin;
    const shareData = {
      title: "Football Coin",
      text: "Join me on Football Coin. Let's build our football journey together.",
      url,
    };
    if (navigator.share) {
      await navigator.share(shareData);
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${shareData.text} ${url}`);
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Invite friends" subtitle="Bring your people into the football world." />
      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-14 items-center justify-center rounded-2xl">
            <Users className="size-7 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              The football community
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              Play grows better together
            </h2>
          </div>
        </div>
        <p className="relative mt-4 text-sm leading-relaxed text-muted-foreground">
          Share Football Coin with friends, bring your crew into the arena and enjoy the journey
          together.
        </p>
        <button
          type="button"
          onClick={() => void shareGame()}
          className="gold-button mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider"
        >
          <Share2 className="size-4" /> Invite friends
        </button>
      </section>
      <section className="gold-card space-y-4 rounded-2xl p-4">
        <h2 className="text-sm font-bold">Build your football circle</h2>
        <div className="flex items-start gap-3">
          <UserPlus className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="text-xs font-semibold">Share the game</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Send Football Coin to friends who love the beautiful game.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Trophy className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="text-xs font-semibold">Grow together</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Keep building your skills, collections and club progress side by side.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
