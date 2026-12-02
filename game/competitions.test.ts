import { describe, expect, it } from "vitest";
import {
  buildCompetitionLeaderboard,
  calculateCompetitionScore,
  competitionStatus,
  registerCompetitionPlayer,
  selectStageQualifiers,
  validateCompetitions,
  type CompetitionDefinition,
  type CompetitionEntry,
} from "./competitions";

const competition: CompetitionDefinition = {
  id: "season-zero-open",
  title: "Season Zero Open",
  format: "individual",
  stage: "registration",
  virtualPrizeLabel: "Season badge preview",
  prizeMode: "badge",
  rules: {
    minLevel: 2,
    maxParticipants: 3,
    registrationClosesAt: "2026-11-21T10:00:00Z",
    startsAt: "2026-11-22T10:00:00Z",
    endsAt: "2026-11-29T10:00:00Z",
    scoring: { completedTasks: 10, trainingTaps: 1, streakDays: 5 },
  },
};
const entry = (playerId: string, score: number, lastScoredAt: string): CompetitionEntry => ({
  competitionId: competition.id,
  playerId,
  displayName: playerId,
  level: 2,
  registeredAt: "2026-11-20T10:00:00Z",
  score,
  lastScoredAt,
});

describe("competition engine", () => {
  it("validates competition windows, levels, capacity and score weights", () => {
    expect(validateCompetitions([competition])).toEqual([]);
    expect(
      validateCompetitions([
        {
          ...competition,
          rules: {
            ...competition.rules,
            maxParticipants: 1,
            minLevel: 0,
            scoring: { ...competition.rules.scoring, trainingTaps: -1 },
          },
        },
      ]).map((issue) => issue.code),
    ).toEqual(["invalid-level", "invalid-capacity", "invalid-score-weight"]);
  });

  it("calculates non-negative integer points from competition stats", () => {
    expect(
      calculateCompetitionScore(
        { completedTasks: 2, trainingTaps: 20, streakDays: 3 },
        competition.rules,
      ),
    ).toBe(55);
    expect(
      calculateCompetitionScore(
        { completedTasks: -2, trainingTaps: Number.NaN, streakDays: 1.8 },
        competition.rules,
      ),
    ).toBe(5);
  });

  it("recognizes registration, upcoming, live and completed windows", () => {
    expect(competitionStatus(competition, Date.parse("2026-11-20T09:00:00Z"))).toBe("registration");
    expect(competitionStatus(competition, Date.parse("2026-11-21T10:00:00Z"))).toBe("upcoming");
    expect(competitionStatus(competition, Date.parse("2026-11-22T10:00:00Z"))).toBe("live");
    expect(competitionStatus(competition, Date.parse("2026-11-29T10:00:00Z"))).toBe("completed");
  });

  it("prevents duplicate registration, low-level entries and over-capacity entries", () => {
    const now = Date.parse("2026-11-20T09:00:00Z");
    const first = registerCompetitionPlayer(
      competition,
      [],
      { playerId: "p1", displayName: "Player One", level: 2 },
      now,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(
      registerCompetitionPlayer(
        competition,
        [first.entry],
        { playerId: "p1", displayName: "Player One", level: 2 },
        now,
      ),
    ).toEqual({ ok: false, reason: "already-registered" });
    expect(
      registerCompetitionPlayer(
        competition,
        [],
        { playerId: "p2", displayName: "Player Two", level: 1 },
        now,
      ),
    ).toEqual({ ok: false, reason: "level-too-low" });
    const full = [
      first.entry,
      entry("p2", 0, first.entry.registeredAt),
      entry("p3", 0, first.entry.registeredAt),
    ];
    expect(
      registerCompetitionPlayer(
        competition,
        full,
        { playerId: "p4", displayName: "Player Four", level: 2 },
        now,
      ),
    ).toEqual({ ok: false, reason: "full" });
  });

  it("reports registration closure and event start accurately", () => {
    expect(
      registerCompetitionPlayer(
        competition,
        [],
        { playerId: "p1", displayName: "Player One", level: 2 },
        Date.parse("2026-11-21T12:00:00Z"),
      ),
    ).toEqual({ ok: false, reason: "registration-closed" });
    expect(
      registerCompetitionPlayer(
        competition,
        [],
        { playerId: "p1", displayName: "Player One", level: 2 },
        Date.parse("2026-11-22T12:00:00Z"),
      ),
    ).toEqual({ ok: false, reason: "already-started" });
  });

  it("counts unique entrants for capacity even if stale duplicate rows exist", () => {
    const duplicates = [
      entry("p1", 0, "2026-11-20T10:00:00Z"),
      entry("p1", 5, "2026-11-20T11:00:00Z"),
      entry("p2", 0, "2026-11-20T10:00:00Z"),
    ];
    expect(
      registerCompetitionPlayer(
        competition,
        duplicates,
        { playerId: "p3", displayName: "Player Three", level: 2 },
        Date.parse("2026-11-20T09:00:00Z"),
      ),
    ).toMatchObject({ ok: true });
  });

  it("ranks by score then timestamp then stable player ID", () => {
    const ranked = buildCompetitionLeaderboard([
      entry("z", 100, "2026-11-20T10:00:00Z"),
      entry("b", 100, "2026-11-20T09:00:00Z"),
      entry("a", 100, "2026-11-20T09:00:00Z"),
      entry("c", 80, "2026-11-20T08:00:00Z"),
    ]);
    expect(ranked.map((item) => item.playerId)).toEqual(["a", "b", "z", "c"]);
  });

  it("normalizes unsafe scores and still returns a deterministic leaderboard", () => {
    const ranked = buildCompetitionLeaderboard([
      entry("a", Number.NaN, "invalid-date"),
      entry("b", -4, "2026-11-20T10:00:00Z"),
    ]);
    expect(ranked.map((item) => item.score)).toEqual([0, 0]);
    expect(ranked.map((item) => item.playerId)).toEqual(["b", "a"]);
  });

  it("deduplicates entries and selects only the requested qualifiers", () => {
    const entries = [
      entry("a", 20, "2026-11-20T10:00:00Z"),
      entry("a", 30, "2026-11-20T11:00:00Z"),
      entry("b", 25, "2026-11-20T10:00:00Z"),
    ];
    expect(buildCompetitionLeaderboard(entries).map((item) => item.score)).toEqual([30, 25]);
    expect(selectStageQualifiers(entries, 1).map((item) => item.playerId)).toEqual(["a"]);
    expect(selectStageQualifiers(entries, 0)).toEqual([]);
  });
});
