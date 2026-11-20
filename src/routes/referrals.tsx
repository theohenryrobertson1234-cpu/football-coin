import { createFileRoute } from "@tanstack/react-router";
import { Share2, Link2, UserPlus, Gift, Wallet, ShieldCheck } from "lucide-react";
import { PageTitle, DemoBadge } from "@/components/game/ui";

export const Route = createFileRoute("/referrals")({
  head: () => ({ meta: [
    { title: "Referrals — Football Coin" }, { name: "description", content: "Free player referrals and a separate future affiliate programme." },
    { property: "og:title", content: "Referrals — Football Coin" }, { property: "og:description", content: "Invite friends and explore future affiliate opportunities." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Referrals,
});

function Referrals() {
  return (
    <div className="space-y-4">
      <PageTitle title="Referrals" subtitle="Grow the community. Two programmes, kept separate." />
      <section className="surface rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Share2 className="size-4 text-primary" /> Free player referrals</h2>
          <DemoBadge>Coming soon</DemoBadge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">Invite friends to play. When a genuine new player joins and meets the published activity requirements, both players may receive virtual in-game rewards.</p>
        <div className="mt-4 space-y-3">
          <Feature icon={Link2} title="Personal invite link" desc="Share through Telegram when account linking is ready." />
          <Feature icon={UserPlus} title="Friends list" desc="Track valid joins and referral status." />
          <Feature icon={Gift} title="Virtual rewards" desc="FC, XP, EP or cosmetic rewards — never cash in this programme." />
        </div>
      </section>
      <section className="surface rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Wallet className="size-4 text-primary" /> Cash affiliate programme</h2>
          <DemoBadge>Planned separately</DemoBadge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">A future, optional programme for approved partners who refer genuine purchases of eligible products or services. It will not pay people simply for recruiting other affiliates.</p>
        <div className="mt-4 rounded-xl border border-border bg-background/40 p-3">
          <p className="flex items-center gap-2 text-xs font-semibold"><ShieldCheck className="size-4 text-primary" /> Not active — no cash commissions are being earned or paid.</p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Eligibility, commission rates, verification, payout thresholds, age requirements and terms must be published and legally reviewed before launch. No purchase or unlock fee is being requested here.</p>
        </div>
      </section>
    </div>
  );
}

function Feature({ icon: Icon, title, desc }: { icon: typeof Link2; title: string; desc: string }) {
  return <div className="flex items-start gap-3"><Icon className="mt-0.5 size-4 shrink-0 text-primary" /><div><p className="text-xs font-semibold">{title}</p><p className="text-[11px] text-muted-foreground">{desc}</p></div></div>;
}
