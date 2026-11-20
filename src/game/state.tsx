import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEMO_MISSIONS, GAME_CONFIG } from "./config";
import { canTap, regenerate } from "./logic";

/**
 * PROTOTYPE STATE ONLY. Balances live in the browser and are trivially editable.
 * Replace this provider's internals with server calls (e.g. Supabase) — the shape is the contract.
 */
export type Balances = { fc: number; xp: number; ep: number };
export type Settings = { sound: boolean; reducedMotion: boolean };
export type GameState = Balances & {
  energy: number;
  lastRegenTs: number;
  taps: number;
  visitedMatches: boolean;
  unlockedBallSkins: string[];
  equippedBallSkin: string;
  claimedMissionIds: string[];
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
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(SKEY, JSON.stringify(settings));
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
      return {
        ...s,
        energy: s.energy - costPerTap,
        lastRegenTs: s.energy >= max ? Date.now() : s.lastRegenTs,
        fc: s.fc + GAME_CONFIG.rewards.fcPerTap,
        xp: s.xp + (earnsXp ? GAME_CONFIG.progression.xpPerTapMilestone : 0),
        taps: nextTapCount,
      };
    });
    return true;
  }, []);

  const markVisitedMatches = useCallback(() => {
    setState((s) => (s.visitedMatches ? s : { ...s, visitedMatches: true, xp: s.xp + 5 }));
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
