/**
 * PROTOTYPE MOCK CONFIG — every gameplay number lives here.
 * Frontend values are NOT authoritative; the backend will calculate energy and rewards.
 */
export const GAME_CONFIG = {
  energy: { max: 500, costPerTap: 1, regenAmount: 1, regenIntervalMs: 5000 },
  rewards: { fcPerTap: 1 },
  progression: {
    // XP is a slow progression reward, not a second balance that rises on every tap.
    tapsPerXp: 20,
    xpPerTapMilestone: 1,
  },
  levels: [
    { level: 1, rank: "Rookie", xp: 0 },
    { level: 2, rank: "Academy", xp: 600 },
    { level: 3, rank: "Reserve", xp: 1800 },
    { level: 4, rank: "Starter", xp: 4200 },
    { level: 5, rank: "Captain", xp: 9000 },
    { level: 6, rank: "Legend", xp: 18000 },
  ],
  demoStart: { fc: 12480, xp: 240, ep: 35 },
} as const;

export const DEMO_MISSIONS = [
  { id: "m1", title: "Tap 200 times", progressKey: "taps", target: 200, rewardEp: 10 },
  { id: "m2", title: "Open the Matches tab", progressKey: "visit", target: 1, rewardEp: 5 },
] as const;

export type TaskDefinition = {
  id: string;
  title: string;
  description: string;
  category: "Training" | "Matchday" | "Club";
  progressKey: "taps" | "matches" | "missions";
  target: number;
  rewardEp: number;
  actionLabel: string;
  actionTo: "/" | "/matches" | "/missions";
};

export const DEMO_TASKS: TaskDefinition[] = [
  {
    id: "task-first-touch",
    title: "First touch",
    description: "Make 50 successful touches on the pitch.",
    category: "Training",
    progressKey: "taps",
    target: 50,
    rewardEp: 5,
    actionLabel: "Play now",
    actionTo: "/",
  },
  {
    id: "task-training-session",
    title: "Dedicated session",
    description: "Reach 200 successful touches in your career.",
    category: "Training",
    progressKey: "taps",
    target: 200,
    rewardEp: 10,
    actionLabel: "Continue training",
    actionTo: "/",
  },
  {
    id: "task-match-centre",
    title: "Know the fixtures",
    description: "Visit the Match Centre and explore the fixture board.",
    category: "Matchday",
    progressKey: "matches",
    target: 1,
    rewardEp: 5,
    actionLabel: "Open matches",
    actionTo: "/matches",
  },
  {
    id: "task-first-contract",
    title: "Complete an objective",
    description: "Claim your first completed starter mission.",
    category: "Club",
    progressKey: "missions",
    target: 1,
    rewardEp: 8,
    actionLabel: "View missions",
    actionTo: "/missions",
  },
];

export const DEMO_EVENT = {
  title: "Derby Week Warm-up",
  subtitle: "Demo event · virtual EP rewards only",
  endsInHours: 52,
};
