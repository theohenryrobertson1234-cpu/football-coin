export type CompetitionFormat = "individual" | "team" | "knockout";
export type CompetitionStage =
  "registration" | "qualifier" | "quarter-final" | "semi-final" | "final" | "completed";

export type CompetitionRules = {
  minLevel: number;
  maxParticipants: number;
  startsAt: string;
  endsAt: string;
  registrationClosesAt: string;
  scoring: {
    completedTasks: number;
    trainingTaps: number;
    streakDays: number;
  };
};

export type CompetitionDefinition = {
  id: string;
  title: string;
  format: CompetitionFormat;
  stage: CompetitionStage;
  rules: CompetitionRules;
  virtualPrizeLabel: string;
  prizeMode: "cosmetic" | "ep" | "badge" | "none";
};

export type CompetitionEntry = {
  competitionId: string;
  playerId: string;
  displayName: string;
  level: number;
  registeredAt: string;
  score: number;
  lastScoredAt: string;
};

export type PlayerCompetitionStats = {
  completedTasks: number;
  trainingTaps: number;
  streakDays: number;
};

export type CompetitionIssue = {
  code:
    | "duplicate-id"
    | "invalid-level"
    | "invalid-capacity"
    | "invalid-window"
    | "invalid-score-weight";
  message: string;
};

export type RegistrationResult =
  | { ok: true; entry: CompetitionEntry }
  | {
      ok: false;
      reason:
        | "not-open"
        | "not-started"
        | "ended"
        | "level-too-low"
        | "full"
        | "already-registered"
        | "invalid-player";
    };

const timestamp = (value: string) => Date.parse(value);
const isValidWindow = (rules: CompetitionRules) => {
  const start = timestamp(rules.startsAt);
  const close = timestamp(rules.registrationClosesAt);
  const end = timestamp(rules.endsAt);
  return (
    Number.isFinite(start) &&
    Number.isFinite(close) &&
    Number.isFinite(end) &&
    close <= start &&
    start < end
  );
};

export function validateCompetitions(items: CompetitionDefinition[]): CompetitionIssue[] {
  const issues: CompetitionIssue[] = [];
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id))
      issues.push({ code: "duplicate-id", message: `Duplicate competition id: ${item.id}` });
    ids.add(item.id);
    if (!Number.isInteger(item.rules.minLevel) || item.rules.minLevel < 1) {
      issues.push({
        code: "invalid-level",
        message: `Competition ${item.id} has an invalid minimum level.`,
      });
    }
    if (!Number.isInteger(item.rules.maxParticipants) || item.rules.maxParticipants < 2) {
      issues.push({
        code: "invalid-capacity",
        message: `Competition ${item.id} must allow at least two participants.`,
      });
    }
    if (!isValidWindow(item.rules)) {
      issues.push({
        code: "invalid-window",
        message: `Competition ${item.id} has an invalid registration or event window.`,
      });
    }
    const weights = Object.values(item.rules.scoring);
    if (weights.some((weight) => !Number.isInteger(weight) || weight < 0)) {
      issues.push({
        code: "invalid-score-weight",
        message: `Competition ${item.id} has invalid scoring weights.`,
      });
    }
  }
  return issues;
}

/** Calculate deterministic prototype points. Production scores must be server-derived. */
export function calculateCompetitionScore(
  stats: PlayerCompetitionStats,
  rules: CompetitionRules,
): number {
  const safe = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);
  return (
    safe(stats.completedTasks) * rules.scoring.completedTasks +
    safe(stats.trainingTaps) * rules.scoring.trainingTaps +
    safe(stats.streakDays) * rules.scoring.streakDays
  );
}

export function competitionStatus(
  competition: CompetitionDefinition,
  nowMs: number,
): "registration" | "upcoming" | "live" | "completed" {
  const { startsAt, endsAt, registrationClosesAt } = competition.rules;
  const start = timestamp(startsAt);
  const close = timestamp(registrationClosesAt);
  const end = timestamp(endsAt);
  if (![start, close, end].every(Number.isFinite) || close > start || start >= end)
    return "completed";
  if (nowMs < close) return "registration";
  if (nowMs < start) return "upcoming";
  if (nowMs < end) return "live";
  return "completed";
}

export function registerCompetitionPlayer(
  competition: CompetitionDefinition,
  existingEntries: CompetitionEntry[],
  player: { playerId: string; displayName: string; level: number },
  nowMs: number,
): RegistrationResult {
  const status = competitionStatus(competition, nowMs);
  if (status !== "registration") {
    return {
      ok: false,
      reason: status === "upcoming" ? "not-open" : status === "live" ? "not-started" : "ended",
    };
  }
  if (!player.playerId.trim() || !player.displayName.trim() || !Number.isFinite(player.level)) {
    return { ok: false, reason: "invalid-player" };
  }
  if (
    existingEntries.some(
      (entry) => entry.competitionId === competition.id && entry.playerId === player.playerId,
    )
  ) {
    return { ok: false, reason: "already-registered" };
  }
  if (player.level < competition.rules.minLevel) return { ok: false, reason: "level-too-low" };
  const participants = existingEntries.filter(
    (entry) => entry.competitionId === competition.id,
  ).length;
  if (participants >= competition.rules.maxParticipants) return { ok: false, reason: "full" };
  const registeredAt = new Date(nowMs).toISOString();
  return {
    ok: true,
    entry: {
      competitionId: competition.id,
      playerId: player.playerId,
      displayName: player.displayName.trim(),
      level: Math.floor(player.level),
      registeredAt,
      score: 0,
      lastScoredAt: registeredAt,
    },
  };
}

/** Stable ranking: score, then earlier scoring timestamp, then player ID. */
export function buildCompetitionLeaderboard(entries: CompetitionEntry[]): CompetitionEntry[] {
  const unique = new Map<string, CompetitionEntry>();
  for (const entry of entries) {
    const key = `${entry.competitionId}:${entry.playerId}`;
    const previous = unique.get(key);
    if (
      !previous ||
      entry.score > previous.score ||
      (entry.score === previous.score &&
        timestamp(entry.lastScoredAt) < timestamp(previous.lastScoredAt))
    ) {
      unique.set(key, entry);
    }
  }
  return [...unique.values()].sort(
    (a, b) =>
      b.score - a.score ||
      timestamp(a.lastScoredAt) - timestamp(b.lastScoredAt) ||
      a.playerId.localeCompare(b.playerId),
  );
}

/** Select qualifiers without assigning prizes or changing the original entries. */
export function selectStageQualifiers(
  entries: CompetitionEntry[],
  places: number,
): CompetitionEntry[] {
  if (!Number.isInteger(places) || places < 1) return [];
  return buildCompetitionLeaderboard(entries).slice(0, places);
}
