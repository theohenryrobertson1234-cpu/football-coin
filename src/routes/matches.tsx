import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Shield, Trophy } from "lucide-react";
import { PageTitle } from "@/components/game/ui";

const fixtures = [
  { id: 1, home: "Northside Lions", away: "Harbour Rovers", when: "SAT · 15:00", round: "Matchday 08", accent: "from-amber-500/20" },
  { id: 2, home: "Valley Athletic", away: "Old Town United", when: "SUN · 17:30", round: "Matchday 08", accent: "from-yellow-500/20" },
  { id: 3, home: "Metro Stars", away: "Coastal FC", when: "TUE · 19:00", round: "Featured fixture", accent: "from-orange-500/20" },
];

export const Route = createFileRoute("/matches")({
  head: () => ({
    meta: [
      { title: "Match Centre — Football Coin" },
      { name: "description", content: "Browse the Football Coin matchday fixture board." },
    ],
  }),
  component: Matches,
});

function Matches() {
  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Match centre" subtitle="Your fixture board. More matchday features will arrive in a future stage." />
      <section className="gold-card relative overflow-hidden rounded-3xl p-4">
        <div className="pointer-events-none absolute -right-8 -top-10 size-40 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">Matchday desk</p>
            <h2 className="mt-1 font-display text-2xl font-bold">FIXTURE LIST</h2>
            <p className="mt-1 text-xs text-muted-foreground">A preview of the match centre</p>
          </div>
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <Trophy className="size-6 text-primary" />
          </div>
        </div>
      </section>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider">Featured fixtures</h2>
        <span className="text-[10px] text-muted-foreground">{fixtures.length} LISTED</span>
      </div>
      {fixtures.map((fixture) => (
        <section key={fixture.id} className="gold-card overflow-hidden rounded-2xl">
          <div className={`bg-gradient-to-r ${fixture.accent} to-transparent p-4`}>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-primary" /> {fixture.when}
              </span>
              <span>{fixture.round}</span>
            </div>
            <div className="my-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div>
                <div className="gold-icon mx-auto mb-2 flex size-12 items-center justify-center rounded-xl font-display text-sm font-black">
                  {fixture.home.split(" ").map((word) => word[0]).join("")}
                </div>
                <p className="text-center text-xs font-bold">{fixture.home}</p>
              </div>
              <span className="font-display text-xs font-bold text-muted-foreground">VS</span>
              <div>
                <div className="gold-icon mx-auto mb-2 flex size-12 items-center justify-center rounded-xl font-display text-sm font-black">
                  {fixture.away.split(" ").map((word) => word[0]).join("")}
                </div>
                <p className="text-center text-xs font-bold">{fixture.away}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-border/70 p-3 text-[10px] text-muted-foreground">
            <Shield className="size-3.5 text-primary" />
            Fixture information only. Prediction and competition features are not part of this release.
          </div>
        </section>
      ))}
      <section className="surface rounded-2xl p-4 text-center">
        <p className="font-display text-lg font-bold uppercase text-gold">More matchday features ahead</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Official match data, licensed competitions and additional squad experiences can be considered in a later release.
        </p>
      </section>
    </div>
  );
}
