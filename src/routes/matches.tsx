import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { CalendarDays, Sparkles } from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";
import { useGame } from "@/game/state";

const DEMO_FIXTURES = [
  { id: 1, home: "Northside Lions", away: "Harbour Rovers", when: "Sat · 15:00" },
  { id: 2, home: "Valley Athletic", away: "Old Town United", when: "Sun · 17:30" },
];

export const Route = createFileRoute("/matches")({
  head: () => ({ meta: [
    { title: "Matches — Football Coin" }, { name: "description", content: "Free EP predictions on demo fixtures. Coming soon." },
    { property: "og:title", content: "Matches — Football Coin" }, { property: "og:description", content: "Free predictions for Engagement Points — coming soon." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Matches,
});

function Matches() {
  const { markVisitedMatches } = useGame();
  useEffect(() => { markVisitedMatches(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PageTitle title="Matches" subtitle="Free predictions for Engagement Points." />
      <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Upcoming fixtures</h2><DemoBadge>Demo fixtures</DemoBadge></div>
      <ul className="space-y-2">
        {DEMO_FIXTURES.map((f) => (
          <li key={f.id} className="surface rounded-2xl p-4">
            <p className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="size-3.5" /> {f.when}</p>
            <div className="flex items-center justify-between font-display text-lg font-semibold uppercase"><span>{f.home}</span><span className="text-xs text-muted-foreground">vs</span><span className="text-right">{f.away}</span></div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {["Home", "Draw", "Away"].map((o) => (
                <button key={o} disabled className="rounded-lg border border-border py-2 text-xs font-semibold text-muted-foreground">{o}</button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-2 px-1 text-[11px] text-muted-foreground"><Sparkles className="mt-0.5 size-3.5 shrink-0 text-ep" /> Predictions open soon. They are free, award EP only, and use fictional demo teams — not live scores.</p>
    </>
  );
}
