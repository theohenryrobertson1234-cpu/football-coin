import { createFileRoute } from "@tanstack/react-router";
import { Share2, Link2, UserPlus, Gift } from "lucide-react";
import { ComingSoon, PageTitle } from "@/components/game/ui";

export const Route = createFileRoute("/referrals")({
  head: () => ({ meta: [
    { title: "Referrals — Football Coin" }, { name: "description", content: "Invite friends to Football Coin. Free referral programme coming soon." },
    { property: "og:title", content: "Referrals — Football Coin" }, { property: "og:description", content: "Invite friends — coming soon." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => (
    <>
      <PageTitle title="Referrals" subtitle="Football is better with friends." />
      <ComingSoon icon={Share2} title="No invites yet" body="Share your personal link and earn in-game bonuses when friends start playing."
        items={[
          { icon: Link2, label: "Personal invite link", desc: "Share through Telegram in one tap" },
          { icon: UserPlus, label: "Friends list", desc: "See who joined and their level" },
          { icon: Gift, label: "In-game bonuses", desc: "Free FC/XP boosts for both of you" },
        ]}
        note="The referral programme is free. There is no cash commission." />
    </>
  ),
});
