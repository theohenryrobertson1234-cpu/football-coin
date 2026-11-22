/**
 * PROTOTYPE MOCK CONFIG — every gameplay number lives here.
 * Frontend values are NOT authoritative; the backend will calculate energy and rewards.
 */
export const BOOSTER_RANKS = [
  {
    id: "rookie",
    name: "Rookie",
    tone: "from-stone-400/20 to-transparent",
    summary: "Your entry into the power system.",
  },
  {
    id: "amateur",
    name: "Amateur",
    tone: "from-sky-400/20 to-transparent",
    summary: "A stronger all-round gameplay boost.",
  },
  {
    id: "professional",
    name: "Professional",
    tone: "from-emerald-400/20 to-transparent",
    summary: "Faster progress across core systems.",
  },
  {
    id: "elite",
    name: "Elite",
    tone: "from-violet-400/20 to-transparent",
    summary: "A high-performance advantage.",
  },
  {
    id: "champion",
    name: "Champion",
    tone: "from-orange-400/20 to-transparent",
    summary: "A major upgrade for committed players.",
  },
  {
    id: "legendary",
    name: "Legendary",
    tone: "from-amber-300/25 to-transparent",
    summary: "The highest prestige tier.",
  },
] as const;

export const BOOSTER_PRICING = [
  { rankId: "rookie", naira: 500, stars: 14 },
  { rankId: "amateur", naira: 1_000, stars: 27 },
  { rankId: "professional", naira: 2_000, stars: 55 },
  { rankId: "elite", naira: 4_000, stars: 109 },
  { rankId: "champion", naira: 7_000, stars: 191 },
  { rankId: "legendary", naira: 10_000, stars: 273 },
] as const;

// Planning estimate only: approximately ₦36.7 per Star. Telegram checkout must
// use the live XTR invoice amount; regional store pricing and taxes can vary.

export type BoosterRankId = (typeof BOOSTER_RANKS)[number]["id"];
export type BoosterRankName = (typeof BOOSTER_RANKS)[number]["name"];
export const BOOSTER_SUBLEVELS = ["I", "II", "III"] as const;

export const GAME_CONFIG = {
  // Rookie baseline. Energy is a gameplay meter; higher tiers can expand capacity and recovery.
  energy: { max: 500, costPerTap: 1, regenAmount: 1, regenIntervalMs: 4_000 },
  rewards: { fcPerTap: 1 },
  progression: {
    // XP is progression only. It is intentionally much slower than FC accumulation.
    tapsPerXp: 20,
    xpPerTapMilestone: 1,
  },
  levels: [
    { level: 1, rank: BOOSTER_RANKS[0].name, xp: 0 },
    { level: 2, rank: BOOSTER_RANKS[1].name, xp: 600 },
    { level: 3, rank: BOOSTER_RANKS[2].name, xp: 1800 },
    { level: 4, rank: BOOSTER_RANKS[3].name, xp: 4200 },
    { level: 5, rank: BOOSTER_RANKS[4].name, xp: 9000 },
    { level: 6, rank: BOOSTER_RANKS[5].name, xp: 18000 },
  ],
  demoStart: { fc: 12480, xp: 240, ep: 35 },
} as const;

export const DEMO_MISSIONS = [
  { id: "m1", title: "Tap 200 times", progressKey: "taps", target: 200, rewardEp: 10 },
] as const;

export type TaskCadence = "career" | "daily" | "weekly";
export type TaskProgressKey = "taps" | "dailyTaps" | "weeklyTaps" | "matches" | "missions";

export type TaskDefinition = {
  id: string;
  title: string;
  description: string;
  category: "Training" | "Matchday" | "Club";
  cadence: TaskCadence;
  progressKey: TaskProgressKey;
  target: number;
  rewardEp: number;
  rewardFc: number;
  actionLabel: string;
  actionTo: "/" | "/missions";
};

export const DEMO_TASKS: TaskDefinition[] = [
  {
    id: "task-first-touch",
    title: "First touch",
    description: "Make 50 successful touches on the pitch.",
    category: "Training",
    cadence: "career",
    progressKey: "taps",
    target: 50,
    rewardEp: 5,
    rewardFc: 100,
    actionLabel: "Play now",
    actionTo: "/",
  },
  {
    id: "task-training-session",
    title: "Dedicated session",
    description: "Reach 200 successful touches in your career.",
    category: "Training",
    cadence: "career",
    progressKey: "taps",
    target: 200,
    rewardEp: 10,
    rewardFc: 150,
    actionLabel: "Continue training",
    actionTo: "/",
  },
  {
    id: "task-first-contract",
    title: "Complete an objective",
    description: "Claim your first completed starter mission.",
    category: "Club",
    cadence: "career",
    progressKey: "missions",
    target: 1,
    rewardEp: 8,
    rewardFc: 200,
    actionLabel: "View missions",
    actionTo: "/missions",
  },
  {
    id: "daily-training-20",
    title: "Daily training",
    description: "Complete 20 successful touches today.",
    category: "Training",
    cadence: "daily",
    progressKey: "dailyTaps",
    target: 20,
    rewardEp: 2,
    rewardFc: 100,
    actionLabel: "Start training",
    actionTo: "/",
  },
  {
    id: "daily-training-60",
    title: "Extra time",
    description: "Complete 60 successful touches today.",
    category: "Training",
    cadence: "daily",
    progressKey: "dailyTaps",
    target: 60,
    rewardEp: 4,
    rewardFc: 150,
    actionLabel: "Keep playing",
    actionTo: "/",
  },
  {
    id: "weekly-training-250",
    title: "Week in the game",
    description: "Complete 250 successful touches this week.",
    category: "Training",
    cadence: "weekly",
    progressKey: "weeklyTaps",
    target: 250,
    rewardEp: 12,
    rewardFc: 300,
    actionLabel: "Train this week",
    actionTo: "/",
  },
];

export type SocialTask = {
  id: string;
  platform: "Telegram" | "WhatsApp" | "YouTube" | "X";
  cadence: "One-time" | "Weekly";
  title: string;
  description: string;
  actionLabel: string;
  url: string;
  verification: string;
};

export const SOCIAL_TASKS: SocialTask[] = [
  {
    id: "community-telegram-channel",
    cadence: "One-time",
    platform: "Telegram",
    title: "Join our Telegram channel",
    description: "Get official Football Coin announcements, updates and event news.",
    actionLabel: "Open Telegram channel",
    url: "https://t.me/+LrIIwtqBLgo0ZmVk",
    verification:
      "Membership can be checked by our Telegram bot once it has the required channel permissions.",
  },
  {
    id: "community-telegram-group",
    cadence: "One-time",
    platform: "Telegram",
    title: "Join our Telegram community",
    description: "Meet other players and take part in moderated community discussions.",
    actionLabel: "Open Telegram group",
    url: "https://t.me/+6kpAhVH0LlpiNTE0",
    verification:
      "Membership must be checked by the official bot; group links and bot permissions are not configured yet.",
  },
  {
    id: "community-whatsapp-channel",
    cadence: "One-time",
    platform: "WhatsApp",
    title: "Follow our WhatsApp Channel",
    description: "Receive important announcements and community highlights on WhatsApp.",
    actionLabel: "Open WhatsApp Channel",
    url: "https://whatsapp.com/channel/0029VbEVaI0GzzKZtu3EZn0W",
    verification:
      "WhatsApp Channel membership is not reliably exposed for independent reward verification; this is an optional community action.",
  },
  {
    id: "community-youtube-subscribe",
    cadence: "One-time",
    platform: "YouTube",
    title: "Visit our YouTube channel",
    description: "Watch tutorials, match highlights and Football Coin videos.",
    actionLabel: "Visit YouTube",
    url: "https://www.youtube.com/@FootballCoinOfficial",
    verification:
      "YouTube subscriptions can be private, so the game cannot reliably verify every subscription. No reward is attached.",
  },
  {
    id: "community-x-follow",
    cadence: "One-time",
    platform: "X",
    title: "Follow Football Coin on X",
    description: "Keep up with product news, announcements and community posts.",
    actionLabel: "Visit our X profile",
    url: "https://x.com/FootballCoinHQ",
    verification:
      "Follow status requires an approved, policy-compliant verification method and is not enabled for rewards.",
  },
  {
    id: "community-video-like",
    cadence: "Weekly",
    platform: "YouTube",
    title: "Explore our latest videos",
    description: "Watch and share feedback on new Football Coin videos. Likes are optional.",
    actionLabel: "Watch our videos",
    url: "https://www.youtube.com/@FootballCoinOfficial",
    verification:
      "Video likes are not used as a reward condition. We will not ask players to prove or submit screenshots of likes.",
  },
];

export const DEMO_EVENT = {
  title: "Derby Week Warm-up",
  subtitle: "Demo event · virtual EP rewards only",
  endsInHours: 52,
} as const;
