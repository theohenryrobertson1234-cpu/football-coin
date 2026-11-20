import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, Sparkles, ShieldCheck, Trophy, CheckCircle2 } from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";
import { useGame } from "@/game/state";

const fixtures = [
  {
    id: 1,
    home: "Northside Lions",
    away: "Harbour Rovers",
    when: "SAT · 15:00",
    round: "Matchday 08",
    form: ["W", "D", "W", "L", "W"],
    accent: "from-amber-500/20",
  },
  {
    id: 2,
    home: "Valley Athletic",
    away: "Old Town United",
    when: "SUN · 17:30",
    round: "Matchday 08",
    form: ["D", "W", "L", "W", "D"],
    accent: "from-yellow-500/20",
  },
  {
    id: 3,
    home: "Metro Stars",
    away: "Coastal FC",
    when: "TUE · 19:00",
    round: "Cup · Quarter-final",
    form: ["W", "W", "D", "W", "L"],
    accent: "from-orange-500/20",
  },
];

export const Route = createFileRoute("/matches")({
  head: () => ({
    meta: [
      { title: "Matches — Football Coin" },
      {
        name: "description",
        content: "Explore fictional fixtures and save free demo predictions.",
      },
    ],
  }),
  component: Matches,
});

function Matches() {
  const { markVisitedMatches } = useGame();
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState(false);
  const [previewMatch, setPreviewMatch] = useState<number | null>(null);
  useEffect(() => {
    markVisitedMatches();
  }, [markVisitedMatches]);
  const choose = (id: number, outcome: string) => {
    setPicks((old) => ({ ...old, [id]: outcome }));
    setSaved(false);
  };
  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Match centre" subtitle="Follow the fixtures. Make a free prediction." />
      <section className="gold-card relative overflow-hidden rounded-3xl p-4">
        <div className="pointer-events-none absolute -right-8 -top-10 size-40 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              This week
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold">FIXTURE LIST</h2>
            <p className="mt-1 text-xs text-muted-foreground">3 fictional matches · 1 cup tie</p>
          </div>
          <div className="gold-icon flex size-12 items-center justify-center rounded-2xl">
            <Trophy className="size-6 text-primary" />
          </div>
        </div>
      </section>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider">Upcoming games</h2>
        <DemoBadge>Fictional league</DemoBadge>
      </div>
      {fixtures.map((f) => (
        <section
          key={f.id}
          className="gold-card overflow-hidden rounded-2xl animate-fixture-arrive"
          style={{ animationDelay: `${(f.id - 1) * 90}ms` }}
        >
          <div className={`bg-gradient-to-r ${f.accent} to-transparent p-4`}>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-primary" /> {f.when}
              </span>
              <span>{f.round}</span>
            </div>
            <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div>
                <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl border border-primary/25 bg-background/70 font-display text-sm font-black text-gold">
                  {" "}
                  {f.home
                    .split(" ")
                    .map((x) => x[0])
                    .join("")}{" "}
                </div>
                <p className="text-center text-xs font-bold">{f.home}</p>
              </div>
              <span className="font-display text-xs font-bold text-muted-foreground">VS</span>
              <div>
                <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl border border-primary/25 bg-background/70 font-display text-sm font-black text-gold">
                  {f.away
                    .split(" ")
                    .map((x) => x[0])
                    .join("")}
                </div>
                <p className="text-center text-xs font-bold">{f.away}</p>
              </div>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              {f.form.map((v, i) => (
                <span
                  key={i}
                  className="flex size-5 items-center justify-center rounded-md bg-background/60 text-[9px] font-bold text-muted-foreground"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
          <div className="border-t border-border/70 p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Your free pick
            </p>
            <div className="grid grid-cols-3 gap-2">
              {["Home", "Draw", "Away"].map((o) => (
                <button
                  key={o}
                  type="button"
                  data-game-sound="confirm"
                  aria-pressed={picks[f.id] === o}
                  onClick={() => choose(f.id, o)}
                  className={`gold-button min-h-10 rounded-lg px-2 text-xs font-bold ${picks[f.id] === o ? "ring-2 ring-primary" : "opacity-75"}`}
                >
                  {o}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-3 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-primary/25 bg-primary/5 text-[10px] font-bold text-primary"
              aria-expanded={previewMatch === f.id}
              onClick={() => setPreviewMatch((current) => (current === f.id ? null : f.id))}
            >
              <Sparkles className="size-3.5" />{" "}
              {previewMatch === f.id ? "Close matchday preview" : "Open matchday preview"}
            </button>
            {previewMatch === f.id && (
              <div className="animate-match-intro mt-3 rounded-xl border border-primary/20 bg-background/60 p-3 text-center">
                <p className="text-[9px] font-bold uppercase tracking-[.24em] text-primary">
                  Tunnel presentation
                </p>
                <p className="mt-2 font-display text-lg font-bold">{f.home.toUpperCase()}</p>
                <p className="my-1 text-[10px] font-black tracking-[.3em] text-muted-foreground">
                  VS
                </p>
                <p className="font-display text-lg font-bold">{f.away.toUpperCase()}</p>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  The teams are ready. Make your free prediction before kickoff.
                </p>
              </div>
            )}
            {picks[f.id] && (
              <p className="mt-2 text-[10px] text-primary">Selected: {picks[f.id]} win</p>
            )}
          </div>
        </section>
      ))}
      <button
        type="button"
        data-game-sound="confirm"
        disabled={!Object.keys(picks).length}
        onClick={() => setSaved(true)}
        className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-40"
      >
        <ShieldCheck className="size-4" /> Save demo predictions
      </button>
      {saved && (
        <div className="surface flex items-center gap-2 rounded-xl p-3 text-xs text-primary">
          <CheckCircle2 className="size-4" /> {Object.keys(picks).length} prediction
          {Object.keys(picks).length === 1 ? "" : "s"} saved for this screen only. They do not
          affect balances or rewards.
        </div>
      )}
      <p className="flex items-start gap-2 px-1 text-[10px] leading-relaxed text-muted-foreground">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" /> These are fictional teams and
        sample fixtures. No betting, entry fee, cash prize or real-world match result is involved.
      </p>
    </div>
  );
}
