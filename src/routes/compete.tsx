import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trophy, Swords, Flag, Medal, Clock3, Users, CheckCircle2, Star } from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";

const events = [
  {
    id: "kickoff",
    type: "COMMUNITY CHALLENGE",
    title: "The Opening Whistle",
    desc: "A friendly first-week challenge for new supporters.",
    reward: "Founder badge preview",
    time: "7 days",
    icon: Flag,
    progress: 42,
  },
  {
    id: "streak",
    type: "PERSONAL MILESTONE",
    title: "Five-Day Touchline",
    desc: "Build a steady play habit across five different days.",
    reward: "Milestone badge preview",
    time: "5 days",
    icon: Star,
    progress: 20,
  },
  {
    id: "rivals",
    type: "HEAD-TO-HEAD",
    title: "City Lights Derby",
    desc: "A future team-vs-team event with fictional club identities.",
    reward: "Club banner preview",
    time: "Coming soon",
    icon: Swords,
    progress: 0,
  },
];

export const Route = createFileRoute("/compete")({
  head: () => ({
    meta: [
      { title: "Compete — Football Coin" },
      { name: "description", content: "Discover community challenges and seasonal events." },
    ],
  }),
  component: Compete,
});

function Compete() {
  const [joined, setJoined] = useState<string[]>([]);
  const [tab, setTab] = useState("events");
  const toggle = (id: string) =>
    setJoined((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="The arena"
        subtitle="Challenges, rivalries and moments worth playing for."
      />
      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-10 size-48 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="gold-icon flex size-14 items-center justify-center rounded-2xl">
            <Trophy className="size-7 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Season zero
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Prove your passion</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              A preview of the competitive world ahead.
            </p>
          </div>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">
              {joined.length.toString().padStart(2, "0")}
            </p>
            <p className="text-[10px] text-muted-foreground">Challenges followed</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">—</p>
            <p className="text-[10px] text-muted-foreground">Season ranking</p>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary/60 p-1">
        <button
          onClick={() => setTab("events")}
          className={`rounded-lg py-2.5 text-xs font-bold ${tab === "events" ? "gold-button" : "text-muted-foreground"}`}
        >
          Events
        </button>
        <button
          onClick={() => setTab("clubs")}
          className={`rounded-lg py-2.5 text-xs font-bold ${tab === "clubs" ? "gold-button" : "text-muted-foreground"}`}
        >
          Fan clubs
        </button>
      </div>
      {tab === "events" ? (
        <div className="space-y-3">
          {events.map((event) => {
            const Icon = event.icon;
            const active = joined.includes(event.id);
            return (
              <section key={event.id} className="gold-card rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <div className="gold-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
                    <Icon className="size-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[9px] font-bold tracking-wider text-primary">
                        {event.type}
                      </p>
                      <DemoBadge>Preview</DemoBadge>
                    </div>
                    <h3 className="mt-1 text-sm font-bold">{event.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {event.desc}
                    </p>
                  </div>
                </div>
                <div className="surface mt-3 flex items-center justify-between rounded-xl p-3">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-muted-foreground">
                      Milestone reward concept
                    </p>
                    <p className="mt-1 text-xs font-semibold">
                      <Medal className="mr-1 inline size-3.5 text-primary" />
                      {event.reward}
                    </p>
                  </div>
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Clock3 className="size-3" />
                    {event.time}
                  </span>
                </div>
                <button
                  onClick={() => toggle(event.id)}
                  disabled={event.id === "rivals"}
                  className="gold-button mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold disabled:opacity-40"
                >
                  {active ? (
                    <>
                      <CheckCircle2 className="size-4" /> Following preview
                    </>
                  ) : (
                    "Follow challenge"
                  )}
                </button>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="gold-card rounded-2xl p-5 text-center">
          <div className="gold-icon mx-auto flex size-14 items-center justify-center rounded-2xl">
            <Users className="size-7 text-primary" />
          </div>
          <h3 className="mt-3 font-display text-lg font-bold uppercase">Find your people</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Fan clubs will let supporters rally around original fictional teams, share progress and
            take part in community challenges.
          </p>
          <div className="surface mt-4 rounded-xl p-3 text-left">
            <p className="text-xs font-semibold">Planned club features</p>
            <ul className="mt-2 space-y-2 text-[11px] text-muted-foreground">
              <li>• Club identity and custom colours</li>
              <li>• Weekly community goals</li>
              <li>• Moderated team chat and fair-play tools</li>
            </ul>
          </div>
          <DemoBadge>Fan clubs are in development</DemoBadge>
        </section>
      )}
      <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
        This preview records challenge follows only in temporary screen state. It does not issue
        rewards, rankings, cash prizes or paid entries.
      </p>
    </div>
  );
}
