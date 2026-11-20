/**
 * PROTOTYPE MOCK CONFIG — every gameplay number lives here.
 * Frontend values are NOT authoritative; the backend will calculate energy and rewards.
 */
export const GAME_CONFIG = {
  energy: { max: 500, costPerTap: 1, regenAmount: 1, regenIntervalMs: 5000 },
  rewards: { fcPerTap: 1 },
  progression: {
    // XP is a slow progression reward, not a second balance that rises on every tap.
    tapsPerXp: 10,
    xpPerTapMilestone: 1,
  },
  levels: [
    { level: 1, rank: "Rookie", xp: 0 },
    { level: 2, rank: "Academy", xp: 500 },
    { level: 3, rank: "Reserve", xp: 1500 },
    { level: 4, rank: "Starter", xp: 3500 },
    { level: 5, rank: "Captain", xp: 7500 },
    { level: 6, rank: "Legend", xp: 15000 },
  ],
  demoStart: { fc: 12480, xp: 240, ep: 35 },
} as const;

export const DEMO_MISSIONS = [
  { id: "m1", title: "Tap 200 times", progressKey: "taps", target: 200, rewardEp: 10 },
  { id: "m2", title: "Open the Matches tab", progressKey: "visit", target: 1, rewardEp: 5 },
] as const;

export const DEMO_EVENT = {
  title: "Derby Week Warm-up",
  subtitle: "Demo event · virtual EP rewards only",
  endsInHours: 52,
};
