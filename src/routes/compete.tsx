import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Trophy,
  Swords,
  Flag,
  Medal,
  Clock3,
  Users,
  CheckCircle2,
  Star,
  Crown,
  CalendarDays,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";
import {
  buildCompetitionLeaderboard,
  calculateCompetitionScore,
  competitionStatus,
  registerCompetitionPlayer,
  type CompetitionDefinition,
  type CompetitionEntry,
} from "@/game/competitions";
import { levelFor } from "@/game/logic";
import { useGame } from "@/game/state";

const challenges = [
  {
    id: "kickoff",
    type: "COMMUNITY CHALLENGE",
    title: "The Opening Whistle",
    desc: "A friendly first-week challenge for new supporters.",
    reward: "Founder badge preview",
    time: "7 days",
    icon: Flag,
  },
  {
    id: "streak",
    type: "PERSONAL MILESTONE",
    title: "Five-Day Touchline",
    desc: "Build a steady play habit across five different days.",
    reward: "Milestone badge preview",
    time: "5 days",
    icon: Star,
  },
  {
    id: "rivals",
    type: "HEAD-TO-HEAD",
    title: "City Lights Derby",
    desc: "A future team-vs-team event using original fictional club identities.",
    reward: "Club banner preview",
    time: "Coming soon",
    icon: Swords,
  },
];

function createDemoCompetition(now: number): CompetitionDefinition {
  const day = 86_400_000;
  return {
    id: "season-zero-open",
    title: "Season Zero Open",
    format: "individual",
    stage: "qualifier",
    virtualPrizeLabel: "Season badge preview",
    prizeMode: "badge",
    rules: {
      minLevel: 1,
      maxParticipants: 64,
      registrationClosesAt: new Date(now + day).toISOString(),
      startsAt: new Date(now + 2 * day).toISOString(),
      endsAt: new Date(now + 9 * day).toISOString(),
      scoring: { completedTasks: 10, trainingTaps: 1, streakDays: 5 },
    },
  };
}

function createSampleEntries(competitionId: string, now: number): CompetitionEntry[] {
  const names = [
    ["ApexStriker", 420, 3],
    ["GoldenBoot", 365, 2],
    ["TouchlineAce", 310, 2],
    ["MidfieldMind", 275, 1],
    ["RapidWinger", 230, 1],
  ] as const;
  return names.map(([displayName, score, level], index) => {
    const timestamp = new Date(now - (index + 1) * 3_600_000).toISOString();
    return {
      competitionId,
      playerId: "sample-" + (index + 1),
      displayName,
      level,
      registeredAt: timestamp,
      score,
      lastScoredAt: timestamp,
    };
  });
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export const Route = createFileRoute("/compete")({
  head: () => ({
    meta: [
      { title: "The Arena — Football Coin" },
      {
        name: "description",
        content: "Explore Football Coin challenges, competitions and leaderboards.",
      },
    ],
  }),
  component: Compete,
});

function Compete() {
  const { state } = useGame();
  const [tab, setTab] = useState<"events" | "leaderboard" | "clubs">("events");
  const [followed, setFollowed] = useState<string[]>([]);
  const [registrationPulse, setRegistrationPulse] = useState(false);
  const now = Date.now();
  const competition = useMemo(() => createDemoCompetition(Date.now()), []);
  const [entries, setEntries] = useState<CompetitionEntry[]>(() =>
    createSampleEntries(competition.id, Date.now()),
  );
  const playerLevel = levelFor(state.xp);
  const playerId = "local-demo-player";
  const registered = entries.some(
    (entry) => entry.playerId === playerId && entry.competitionId === competition.id,
  );
  const playerScore = calculateCompetitionScore(
    {
      completedTasks: state.claimedTaskIds.length,
      trainingTaps: state.taps,
      streakDays: state.dailyStreak.current,
    },
    competition.rules,
  );
  const status = competitionStatus(competition, now);
  const leaderboard = buildCompetitionLeaderboard([
    ...entries.filter((entry) => entry.playerId !== playerId),
    ...(registered
      ? [
          {
            competitionId: competition.id,
            playerId,
            displayName: "You · session preview",
            level: playerLevel.level,
            registeredAt: entries.find((entry) => entry.playerId === playerId)!.registeredAt,
            score: playerScore,
            lastScoredAt: new Date(now).toISOString(),
          },
        ]
      : []),
  ]);
  const register = () => {
    const result = registerCompetitionPlayer(
      competition,
      entries,
      { playerId, displayName: "You · session preview", level: playerLevel.level },
      Date.now(),
    );
    if (result.ok) {
      setEntries((current) => [...current, result.entry]);
      setRegistrationPulse(true);
      window.setTimeout(() => setRegistrationPulse(false), 1500);
    }
  };
  const toggleFollow = (id: string) =>
    setFollowed((old) => (old.includes(id) ? old.filter((item) => item !== id) : [...old, id]));
  const statusLabel =
    status === "registration"
      ? "Registration open"
      : status === "upcoming"
        ? "Registration closed"
        : status === "live"
          ? "Live"
          : "Completed";
  const registrationDisabled = status !== "registration" || registered;

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="The arena"
        subtitle="Compete, improve your standing and represent your club."
      />

      <section
        className={`gold-card relative overflow-hidden rounded-3xl p-5 ${registrationPulse ? "animate-arena-celebrate" : ""}`}
      >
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
              A local preview of the competitive system.
            </p>
          </div>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">
              {followed.length.toString().padStart(2, "0")}
            </p>
            <p className="text-[10px] text-muted-foreground">Challenges followed</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">—</p>
            <p className="text-[10px] text-muted-foreground">Official season rank</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary/60 p-1">
        {(
          [
            { id: "events", label: "Events" },
            { id: "leaderboard", label: "Leaderboard" },
            { id: "clubs", label: "Fan clubs" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-lg py-2.5 text-[11px] font-bold ${tab === item.id ? "gold-button" : "text-muted-foreground"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "events" ? (
        <div className="space-y-3">
          <section className="gold-card overflow-hidden rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
                  Individual tournament
                </p>
                <h3 className="mt-1 text-lg font-bold">{competition.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Earn points through verified training, completed tasks and consistency.
                </p>
              </div>
              <DemoBadge>Demo</DemoBadge>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                {statusLabel}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {entries.length} sample/local entries
              </span>
            </div>
            <div className="surface mt-3 grid grid-cols-2 gap-3 rounded-xl p-3">
              <div>
                <p className="text-[9px] uppercase text-muted-foreground">Registration closes</p>
                <p className="mt-1 text-xs font-semibold">
                  {dateLabel(competition.rules.registrationClosesAt)}
                </p>
              </div>
              <div>
                <p className="text-[9px] uppercase text-muted-foreground">Tournament begins</p>
                <p className="mt-1 text-xs font-semibold">
                  {dateLabel(competition.rules.startsAt)}
                </p>
              </div>
              <div>
                <p className="text-[9px] uppercase text-muted-foreground">Minimum level</p>
                <p className="mt-1 text-xs font-semibold">Level {competition.rules.minLevel}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase text-muted-foreground">Virtual reward</p>
                <p className="mt-1 text-xs font-semibold">{competition.virtualPrizeLabel}</p>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Tournament journey
              </p>
              <div className="mt-3 grid grid-cols-4 gap-1">
                {["Qualifier", "Quarter-final", "Semi-final", "Final"].map((stage, index) => (
                  <div key={stage} className="text-center">
                    <div
                      className={`mx-auto size-2.5 rounded-full ${index === 0 && status === "live" ? "bg-primary" : "bg-muted-foreground/30"}`}
                    />
                    <p className="mt-1 text-[8px] leading-tight text-muted-foreground">{stage}</p>
                  </div>
                ))}
              </div>
            </div>
            <button
              data-game-sound="confirm"
              onClick={register}
              disabled={registrationDisabled}
              className="gold-button mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold disabled:opacity-50"
            >
              {registered ? (
                <>
                  <CheckCircle2 className="size-4" /> Registered in this session
                </>
              ) : status === "registration" ? (
                "Register for demo tournament"
              ) : (
                <>
                  <LockKeyhole className="size-4" /> {statusLabel}
                </>
              )}
            </button>
            {registered && (
              <p className="mt-2 text-center text-[10px] text-primary">
                Your session preview score is currently {playerScore} points. This is not a global
                ranking.
              </p>
            )}
          </section>

          {challenges.map((event) => {
            const Icon = event.icon;
            const active = followed.includes(event.id);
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
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleFollow(event.id)}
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
      ) : tab === "leaderboard" ? (
        <section className="gold-card rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-primary">
                Season zero
              </p>
              <h3 className="mt-1 text-base font-bold">Tournament leaderboard</h3>
            </div>
            <Trophy className="size-5 text-primary" />
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
            Sample entries are fictional display data. Your own row appears only after local demo
            registration.
          </p>
          <div className="mt-3 space-y-2">
            {leaderboard.map((entry, index) => (
              <div key={entry.playerId} className="surface flex items-center gap-3 rounded-xl p-3">
                <span className="font-display text-lg font-bold text-gold">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold">{entry.displayName}</p>
                  <p className="text-[9px] text-muted-foreground">
                    Level {entry.level}
                    {entry.playerId.startsWith("sample-") ? " · sample player" : " · local preview"}
                  </p>
                </div>
                <span className="font-display text-sm font-bold tabular-nums">
                  {entry.score.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
          {leaderboard.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">No entries yet.</p>
          )}
          <div className="surface mt-3 rounded-xl p-3 text-[10px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mr-1 inline size-3.5 text-primary" /> Official rankings require
            authenticated accounts, server-calculated scores and anti-cheat checks.
          </div>
        </section>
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
        This is a device-local prototype. It does not issue cash prizes, withdrawable balances, paid
        entries or verified global rankings. All competition rewards shown are virtual previews
        only.
      </p>
    </div>
  );
}
