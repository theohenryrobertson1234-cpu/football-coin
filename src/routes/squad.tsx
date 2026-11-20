import { createFileRoute } from "@tanstack/react-router";
import { Users, GraduationCap, Building2, Pickaxe } from "lucide-react";
import { ComingSoon, PageTitle } from "@/components/game/ui";

export const Route = createFileRoute("/squad")({
  head: () => ({ meta: [
    { title: "Squad — Football Coin" }, { name: "description", content: "Build your coaching staff and stadium. Coming soon." },
    { property: "og:title", content: "Squad — Football Coin" }, { property: "og:description", content: "Coaches, stadium and passive upgrades — coming soon." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => (
    <>
      <PageTitle title="Squad" subtitle="Grow your club behind the scenes." />
      <ComingSoon icon={Users} title="Your squad is forming" body="Upgrades that boost your tapping and passive FC will unlock here."
        items={[
          { icon: GraduationCap, label: "Coaches", desc: "Staff that improve taps per session" },
          { icon: Building2, label: "Stadium", desc: "Expand capacity to raise your energy cap" },
          { icon: Pickaxe, label: "Passive mining", desc: "Earn FC slowly while away" },
        ]}
        note="No purchases are available in this prototype." />
    </>
  ),
});
