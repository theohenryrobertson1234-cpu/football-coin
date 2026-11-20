import { createFileRoute } from "@tanstack/react-router";
import {
  Share2,
  Link2,
  UserPlus,
  Gift,
  Wallet,
  ShieldCheck,
  Users,
  Clock3,
  CircleHelp,
  LockKeyhole,
} from "lucide-react";
import { PageTitle, DemoBadge } from "@/components/game/ui";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referrals — Football Coin" },
      {
        name: "description",
        content: "Free player referrals and a separate future affiliate programme.",
      },
      { property: "og:title", content: "Referrals — Football Coin" },
      {
        property: "og:description",
        content: "Invite friends and explore future affiliate opportunities.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Referrals,
});

function Referrals() {
  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Referral hub" subtitle="Bring your people into the football world." />
      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-14 items-center justify-center rounded-2xl">
            <Users className="size-7 text-primary" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Community growth
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Play together</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Invite features are being prepared.
            </p>
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">—</p>
            <p className="text-[10px] text-muted-foreground">Verified invites</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">—</p>
            <p className="text-[10px] text-muted-foreground">Rewards earned</p>
          </div>
        </div>
        <div className="relative mt-3 flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-[11px] text-muted-foreground">
          <Clock3 className="size-4 shrink-0 text-primary" /> Referral tracking is not active yet.
          No invites or rewards are currently being recorded.
        </div>
      </section>
      <section className="gold-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Share2 className="size-4 text-primary" /> Player referral programme
          </h2>
          <DemoBadge>Coming soon</DemoBadge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          A free way to invite genuine new players. Once available, the programme may offer both the
          inviter and eligible new player virtual in-game rewards under published rules.
        </p>
        <div className="mt-4 space-y-3">
          <Feature
            icon={Link2}
            title="Personal invite link"
            desc="Unique Telegram invite links with attribution and fraud checks."
          />
          <Feature
            icon={UserPlus}
            title="Verified player activity"
            desc="Clear qualification rules before a referral counts."
          />
          <Feature
            icon={Gift}
            title="Virtual in-game rewards"
            desc="Possible FC, XP, EP or cosmetic rewards. Never cash in this programme."
          />
        </div>
        <button
          type="button"
          disabled
          className="gold-button mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold opacity-60"
        >
          <LockKeyhole className="size-4" /> Invite links are not available yet
        </button>
      </section>
      <section className="surface rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Wallet className="size-4 text-primary" /> Cash affiliate programme
          </h2>
          <DemoBadge>Future plan</DemoBadge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          A separate, optional programme for approved partners who refer genuine purchases of
          eligible products or services. Commissions would be tied to qualifying sales—not
          recruiting more affiliates.
        </p>
        <div className="gold-card mt-4 rounded-xl p-3">
          <p className="flex items-center gap-2 text-xs font-semibold">
            <ShieldCheck className="size-4 text-primary" /> Inactive — no cash commissions are
            earned or paid.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Eligibility, age requirements, commission rates, verification, payout thresholds, tax
            treatment and terms must be published and legally reviewed before launch. No purchase or
            unlock fee is requested.
          </p>
        </div>
      </section>
      <section className="surface flex items-start gap-3 rounded-xl p-3">
        <CircleHelp className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          We will publish the full rules before either programme goes live. Referral rewards will
          not be represented as guaranteed income or investment returns.
        </p>
      </section>
    </div>
  );
}

function Feature({ icon: Icon, title, desc }: { icon: typeof Link2; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <div>
        <p className="text-xs font-semibold">{title}</p>
        <p className="text-[11px] text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
