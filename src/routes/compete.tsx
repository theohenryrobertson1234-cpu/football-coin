import { createFileRoute } from "@tanstack/react-router";
import { Trophy, Swords, Flag, Medal } from "lucide-react";
import { ComingSoon, PageTitle } from "@/components/game/ui";

export const Route = createFileRoute("/compete")({
  head: () => ({ meta: [
    { title: "Compete — Football Coin" }, { name: "description", content: "Rivalries, fan clubs and virtual-reward competitions. Coming soon." },
    { property: "og:title", content: "Compete — Football Coin" }, { property: "og:description", content: "Rivalries and fan clubs — coming soon." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => (
    <>
      <PageTitle title="Compete" subtitle="Rise with your fan club." />
      <ComingSoon icon={Trophy} title="The table is empty — for now" body="Challenge rivals and climb seasonal leaderboards for virtual rewards."
        items={[
          { icon: Swords, label: "Rivalries", desc: "Head-to-head tapping duels" },
          { icon: Flag, label: "Fan clubs", desc: "Join an original fan identity and score together" },
          { icon: Medal, label: "Events", desc: "Time-limited challenges with EP and badges" },
        ]}
        note="Competitions award virtual in-game rewards only. No cash prizes." />
    </>
  ),
});
