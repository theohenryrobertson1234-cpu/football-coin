/* eslint-disable react-refresh/only-export-components -- intentional shared exports */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEMO_MISSIONS, DEMO_TASKS, GAME_CONFIG } from "./config";
import { canTap, regenerate } from "./logic";

/**
 * PROTOTYPE STATE ONLY. Balances live in the browser and are trivially editable.
 * Replace this provider's internals with server calls (e.g. Supabase) — the shape is the contract.
 */
export type Balances = { fc: number; xp: number; ep: number };
export type Settings = { sound: boolean; reducedMotion: boolean };
export type ActivityEntry = {
  id: string;
  title: string;
  detail: string;
  amount: number;
  currency: "FC" | "XP" | "EP";
  createdAt: number;
};
export type GameState = Balances & {
  energy: number;
  lastRegenTs: number;
  taps: number;
  visitedMatches: boolean;
  unlockedBallSkins: string[];
  equippedBallSkin: string;
  claimedMissionIds: string[];
  claimedTaskIds: string[];
  taskCounters: { dayKey: string; dayTaps: number; weekKey: string; weekTaps: number };
  dailyStreak: { current: number; best: number; lastActiveDayKey: string | null };
  activityLog: ActivityEntry[];
};

type Ctx = {
  state: GameState;
  settings: Settings;
  ready: boolean;
  tap: () => boolean;
  awardXp: (amount: number) => void;
  equipBallSkin: (skinId: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  markVisitedMatches: () => void;
  claimMission: (missionId: string) => void;
  claimTask: (taskId: string) => void;
  resetDemo: () => void;
};

const KEY = "fc-prototype-v1";
const SKEY = "fc-prototype-settings-v2";
const fresh = (): GameState => ({
  ...GAME_CONFIG.demoStart,
  energy: GAME_CONFIG.energy.max,
  lastRegenTs: Date.now(),
  taps: 0,
  visitedMatches: false,
  unlockedBallSkins: ["classic-gold"],
  equippedBallSkin: "classic-gold",
  claimedMissionIds: [],
  claimedTaskIds: [],
  taskCounters: {
    dayKey: getDayKey(Date.now()),
    dayTaps: 0,
    weekKey: getWeekKey(Date.now()),
    weekTaps: 0,
  },
  dailyStreak: { current: 0, best: 0, lastActiveDayKey: null },
  activityLog: [],
});

// Older prototype saves may predate newer fields. Normalize them before the UI
// reads them so a stale or partially-corrupted save cannot break the collection.
function normalizeState(value: unknown): GameState {
  const defaults = fresh();
  if (!value || typeof value !== "object") return defaults;
  const raw = value as Partial<GameState>;
  const finite = (n: unknown, fallback: number) =>
    typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : fallback;
  const unlocked = Array.isArray(raw.unlockedBallSkins)
    ? raw.unlockedBallSkins.filter((id): id is string => typeof id === "string")
    : defaults.unlockedBallSkins;
  const equipped =
    typeof raw.equippedBallSkin === "string" && unlocked.includes(raw.equippedBallSkin)
      ? raw.equippedBallSkin
      : (unlocked[0] ?? "classic-gold");
  return {
    fc: finite(raw.fc, defaults.fc),
    xp: finite(raw.xp, defaults.xp),
    ep: finite(raw.ep, defaults.ep),
    energy: Math.min(GAME_CONFIG.energy.max, finite(raw.energy, defaults.energy)),
    lastRegenTs: finite(raw.lastRegenTs, Date.now()),
    taps: finite(raw.taps, defaults.taps),
    visitedMatches: raw.visitedMatches === true,
    unlockedBallSkins: unlocked.length ? unlocked : defaults.unlockedBallSkins,
    equippedBallSkin: equipped,
    claimedMissionIds: Array.isArray(raw.claimedMissionIds)
      ? raw.claimedMissionIds.filter((id): id is string => typeof id === "string")
      : [],
    claimedTaskIds: Array.isArray(raw.claimedTaskIds)
      ? raw.claimedTaskIds.filter((id): id is string => typeof id === "string")
      : [],
    taskCounters: {
      dayKey:
        typeof raw.taskCounters?.dayKey === "string"
          ? raw.taskCounters.dayKey
          : getDayKey(Date.now()),
      dayTaps: finite(raw.taskCounters?.dayTaps, 0),
      weekKey:
        typeof raw.taskCounters?.weekKey === "string"
          ? raw.taskCounters.weekKey
          : getWeekKey(Date.now()),
      weekTaps: finite(raw.taskCounters?.weekTaps, 0),
    },
    dailyStreak: {
      current: finite(raw.dailyStreak?.current, 0),
      best: Math.max(finite(raw.dailyStreak?.best, 0), finite(raw.dailyStreak?.current, 0)),
      lastActiveDayKey:
        typeof raw.dailyStreak?.lastActiveDayKey === "string"
          ? raw.dailyStreak.lastActiveDayKey
          : null,
    },
    activityLog: Array.isArray(raw.activityLog)
      ? raw.activityLog
          .filter((entry): entry is ActivityEntry => {
            if (!entry || typeof entry !== "object") return false;
            const item = entry as ActivityEntry;
            return (
              typeof item.id === "string" &&
              typeof item.title === "string" &&
              typeof item.detail === "string" &&
              typeof item.amount === "number" &&
              Number.isFinite(item.amount) &&
              ["FC", "XP", "EP"].includes(item.currency) &&
              typeof item.createdAt === "number" &&
              Number.isFinite(item.createdAt)
            );
          })
          .slice(0, 50)
      : [],
  };
}

function normalizeSettings(value: unknown, fallback: Settings): Settings {
  if (!value || typeof value !== "object") return fallback;
  const raw = value as Partial<Settings>;
  return {
    sound: typeof raw.sound === "boolean" ? raw.sound : fallback.sound,
    reducedMotion:
      typeof raw.reducedMotion === "boolean" ? raw.reducedMotion : fallback.reducedMotion,
  };
}

function getDayKey(timestamp: number) {
  const date = new Date(timestamp);
  return (
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(date.getDate()).padStart(2, "0")
  );
}

function calendarDayDistance(fromKey: string, toKey: string) {
  const from = Date.parse(fromKey + "T00:00:00Z");
  const to = Date.parse(toKey + "T00:00:00Z");
  if (!Number.isFinite(from) || !Number.isFinite(to)) return Number.POSITIVE_INFINITY;
  return Math.round((to - from) / 86_400_000);
}

function getWeekKey(timestamp: number) {
  const date = new Date(timestamp);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return getDayKey(date.getTime());
}

const GameContext = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(fresh);
  const [settings, setS] = useState<Settings>({ sound: true, reducedMotion: false });
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState(normalizeState(JSON.parse(raw)));
      const sr = localStorage.getItem(SKEY);
      const legacy = localStorage.getItem("fc-prototype-settings-v1");
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const oldReducedMotion = legacy ? JSON.parse(legacy).reducedMotion : undefined;
      setS(
        normalizeSettings(sr ? JSON.parse(sr) : null, {
          sound: true,
          reducedMotion: oldReducedMotion ?? prefersReduced,
        }),
      );
    } catch {
      /* corrupted demo state: keep defaults */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Gameplay remains usable when browser storage is unavailable or full.
    }
  }, [state, ready]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(SKEY, JSON.stringify(settings));
    } catch {
      // Settings fall back to in-memory values for this session.
    }
    document.documentElement.classList.toggle("reduce-motion", settings.reducedMotion);
  }, [settings, ready]);

  useEffect(() => {
    const id = setInterval(() => {
      setState((s) => {
        const r = regenerate(s.energy, s.lastRegenTs, Date.now());
        return r.energy === s.energy && r.lastTs === s.lastRegenTs
          ? s
          : { ...s, energy: r.energy, lastRegenTs: r.lastTs };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const tap = useCallback(() => {
    const { costPerTap, max } = GAME_CONFIG.energy;
    if (!canTap(stateRef.current.energy, costPerTap)) return false;
    setState((s) => {
      if (!canTap(s.energy, costPerTap)) return s;
      const nextTapCount = s.taps + 1;
      const earnsXp = nextTapCount % GAME_CONFIG.progression.tapsPerXp === 0;
      const now = Date.now();
      const xpEarned = earnsXp ? GAME_CONFIG.progression.xpPerTapMilestone : 0;
      const todayKey = getDayKey(now);
      const lastActiveDayKey = s.dailyStreak.lastActiveDayKey;
      const daysSinceLastSession = lastActiveDayKey
        ? calendarDayDistance(lastActiveDayKey, todayKey)
        : Number.POSITIVE_INFINITY;
      const currentStreak =
        daysSinceLastSession === 0
          ? s.dailyStreak.current
          : daysSinceLastSession === 1
            ? s.dailyStreak.current + 1
            : 1;
      const tapEntry: ActivityEntry = {
        id: "tap-" + nextTapCount + "-" + now,
        title: "Ball tap",
        detail: "Successful touch reward",
        amount: GAME_CONFIG.rewards.fcPerTap,
        currency: "FC",
        createdAt: now,
      };
      const xpEntry: ActivityEntry | null =
        xpEarned > 0
          ? {
              id: "tap-xp-" + nextTapCount + "-" + now,
              title: "Tap milestone",
              detail: "Slow progression milestone",
              amount: xpEarned,
              currency: "XP",
              createdAt: now,
            }
          : null;
      return {
        ...s,
        energy: s.energy - costPerTap,
        lastRegenTs: s.energy >= max ? now : s.lastRegenTs,
        fc: s.fc + GAME_CONFIG.rewards.fcPerTap,
        xp: s.xp + xpEarned,
        taps: nextTapCount,
        dailyStreak:
          daysSinceLastSession === 0
            ? s.dailyStreak
            : {
                current: currentStreak,
                best: Math.max(s.dailyStreak.best, currentStreak),
                lastActiveDayKey: todayKey,
              },
        taskCounters: {
          dayKey: todayKey,
          dayTaps: (s.taskCounters.dayKey === todayKey ? s.taskCounters.dayTaps : 0) + 1,
          weekKey: getWeekKey(now),
          weekTaps: (s.taskCounters.weekKey === getWeekKey(now) ? s.taskCounters.weekTaps : 0) + 1,
        },
        activityLog: [tapEntry, ...(xpEntry ? [xpEntry] : []), ...s.activityLog].slice(0, 50),
      };
    });
    return true;
  }, []);

  const markVisitedMatches = useCallback(() => {
    setState((s) => {
      if (s.visitedMatches) return s;
      const now = Date.now();
      return {
        ...s,
        visitedMatches: true,
        xp: s.xp + 5,
        activityLog: [
          {
            id: "matches-discovery-" + now,
            title: "Match Centre discovered",
            detail: "First-visit progression reward",
            amount: 5,
            currency: "XP" as const,
            createdAt: now,
          },
          ...s.activityLog,
        ].slice(0, 50),
      };
    });
  }, []);

  const claimMission = useCallback((missionId: string) => {
    const mission = DEMO_MISSIONS.find((item) => item.id === missionId);
    if (!mission) return;
    setState((s) => {
      if (s.claimedMissionIds.includes(mission.id)) return s;
      const progress =
        mission.progressKey === "taps"
          ? Math.min(s.taps, mission.target)
          : s.visitedMatches
            ? 1
            : 0;
      if (progress < mission.target) return s;
      return {
        ...s,
        ep: s.ep + mission.rewardEp,
        claimedMissionIds: [...s.claimedMissionIds, mission.id],
        activityLog: [
          {
            id: "mission-" + mission.id + "-" + Date.now(),
            title: "Mission reward",
            detail: mission.title,
            amount: mission.rewardEp,
            currency: "EP" as const,
            createdAt: Date.now(),
          },
          ...s.activityLog,
        ].slice(0, 50),
      };
    });
  }, []);

  const claimTask = useCallback((taskId: string) => {
    const task = DEMO_TASKS.find((item) => item.id === taskId);
    if (!task) return;
    setState((s) => {
      const now = Date.now();
      const dayKey = getDayKey(now);
      const weekKey = getWeekKey(now);
      const claimKey =
        task.cadence === "daily"
          ? task.id + ":" + dayKey
          : task.cadence === "weekly"
            ? task.id + ":" + weekKey
            : task.id;
      if (s.claimedTaskIds.includes(claimKey)) return s;
      const dayTaps = s.taskCounters.dayKey === dayKey ? s.taskCounters.dayTaps : 0;
      const weekTaps = s.taskCounters.weekKey === weekKey ? s.taskCounters.weekTaps : 0;
      const progress =
        task.progressKey === "taps"
          ? Math.min(s.taps, task.target)
          : task.progressKey === "dailyTaps"
            ? Math.min(dayTaps, task.target)
            : task.progressKey === "weeklyTaps"
              ? Math.min(weekTaps, task.target)
              : task.progressKey === "matches"
                ? s.visitedMatches
                  ? 1
                  : 0
                : s.claimedMissionIds.length;
      if (progress < task.target) return s;
      return {
        ...s,
        ep: s.ep + task.rewardEp,
        claimedTaskIds: [...s.claimedTaskIds, claimKey],
        activityLog: [
          {
            id: "task-" + claimKey + "-" + now,
            title: "Task reward",
            detail: task.title,
            amount: task.rewardEp,
            currency: "EP" as const,
            createdAt: now,
          },
          ...s.activityLog,
        ].slice(0, 50),
      };
    });
  }, []);

  const value: Ctx = {
    state,
    settings,
    ready,
    tap,
    awardXp: (amount) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      setState((s) => ({ ...s, xp: s.xp + Math.floor(amount) }));
    },
    equipBallSkin: (skinId) =>
      setState((s) =>
        s.unlockedBallSkins.includes(skinId) ? { ...s, equippedBallSkin: skinId } : s,
      ),
    setSettings: (p) => setS((s) => ({ ...s, ...p })),
    // First-time discovery reward. The persistent flag prevents repeat farming on re-entry.
    markVisitedMatches,
    claimMission,
    claimTask,
    resetDemo: () => setState(fresh()),
  };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const c = useContext(GameContext);
  if (!c) throw new Error("useGame must be used inside GameProvider");
  return c;
}

export const fmt = (n: number) => n.toLocaleString("en-US");
