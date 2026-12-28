/* eslint-disable react-refresh/only-export-components -- shared game context */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
} from "react";
import { reportInitializationDiagnostic, subscribeInitializationDiagnostics, redactDiagnostic, type InitializationDiagnostic } from "./diagnostics";
import { GAME_CONFIG } from "./config";
import { startFootballCoin } from "./v2";
import { regenerate } from "./logic";
import {
  claimAutoMining as claimAutoMiningRequest,
  claimTaskOnServer,
  getWalletSnapshot,
  getMyMissions,
  claimMissionOnServer,
  newIdempotencyKey,
  pick,
  pickNumber,
  selectRows,
  selectPublicRows,
  syncTaps,
  type Row,
  type WalletSnapshot,
} from "./backend";

export type Balances = { fc: number; xp: number; ep: number };
export type Settings = { sound: boolean; reducedMotion: boolean };
export type Mission = { missionId: string; title: string; description?: string; progress: number; target: number; rewardEp: number; rewardXp: number; claimed: boolean };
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
  energyMax: number;
  energyRegenSeconds: number;
  progressionLevel: number;
  progressionRank: string;
  xpToNext: number | null;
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

type PlayerData = {
  profile: Row | null;
  inventory: Row[];
  activeBoosters: Row[];
  activity: Row[];
  dailyStats: Row[];
  purchases: Row[];
  boosterCatalog: Row[];
  boosterBenefits: Row[];
  squadCatalog: Row[];
  squadUpgrades: Row[];
  referrals: Row[];
};

type Ctx = {
  state: GameState;
  settings: Settings;
  ready: boolean;
  authenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  initializationDiagnostics: InitializationDiagnostic[];
  retryAuth: () => Promise<void>;
  profile: Row | null;
  playerData: PlayerData;
  playerDataLoading: boolean;
  playerDataErrors: string[];
  missions: Mission[];
  refreshMissions: () => Promise<boolean>;
  pendingTaps: number;
  tap: () => boolean;
  refreshWallet: () => Promise<void>;
  refreshPlayerData: () => Promise<void>;
  claimAutoMining: () => Promise<Row>;
  awardXp: (amount: number) => void;
  equipBallSkin: (skinId: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  claimMission: (missionId: string) => Promise<void>;
  claimTask: (taskId: string, proof?: string) => Promise<Row>;
  resetDemo: () => void;
};

const SKEY = "fc-prototype-settings-v2";
const emptyPlayerData: PlayerData = {
  profile: null,
  inventory: [],
  activeBoosters: [],
  activity: [],
  dailyStats: [],
  purchases: [],
  boosterCatalog: [],
  boosterBenefits: [],
  squadCatalog: [],
  squadUpgrades: [],
  referrals: [],
};
const fresh = (): GameState => ({
  fc: 0,
  xp: 0,
  ep: 0,
  energy: 0,
  energyMax: GAME_CONFIG.energy.max,
  energyRegenSeconds: GAME_CONFIG.energy.regenIntervalMs / 1000,
  progressionLevel: 1,
  progressionRank: "Rookie",
  xpToNext: 600,
  lastRegenTs: Date.now(),
  taps: 0,
  visitedMatches: false,
  unlockedBallSkins: ["classic-gold"],
  equippedBallSkin: "classic-gold",
  claimedMissionIds: [],
  claimedTaskIds: [],
  taskCounters: {
    dayKey: new Date().toISOString().slice(0, 10),
    dayTaps: 0,
    weekKey: new Date().toISOString().slice(0, 10),
    weekTaps: 0,
  },
  dailyStreak: { current: 0, best: 0, lastActiveDayKey: null },
  activityLog: [],
});

function mapWallet(snapshot: WalletSnapshot): Partial<GameState> {
  const energy = (snapshot.energy ?? {}) as Row;
  const balance = snapshot.balances ?? { fc: 0, xp: 0, ep: 0 };
  return {
    fc: Number(balance.fc) || 0,
    xp: Number(balance.xp) || 0,
    ep: Number(balance.ep) || 0,
    energy: pickNumber(energy, "current", "current_energy", "available", "value", "energy") ?? 0,
    energyMax:
      pickNumber(energy, "maximum", "max", "capacity", "max_energy") ?? GAME_CONFIG.energy.max,
    energyRegenSeconds:
      pickNumber(energy, "regenIntervalSeconds", "regen_interval_seconds", "regen_seconds") ??
      GAME_CONFIG.energy.regenIntervalMs / 1000,
    progressionLevel: pickNumber(snapshot.progression as Row, "level") ?? 1,
    progressionRank: String(pick(snapshot.progression as Row, "rank") ?? "Rookie"),
    xpToNext: pickNumber(snapshot.progression as Row, "xpToNext", "xp_to_next") ?? null,
    lastRegenTs: Date.now(),
  };
}

function mapActivity(rows: Row[]): ActivityEntry[] {
  return rows.slice(0, 50).flatMap((row, index) => {
    const fcAmount = pickNumber(row, "amount_fc", "fc_amount");
    const xpAmount = pickNumber(row, "amount_xp", "xp_amount");
    const epAmount = pickNumber(row, "amount_ep", "ep_amount");
    const genericAmount = pickNumber(row, "amount", "delta");
    const rawCurrency = String(pick(row, "currency", "asset", "balance_type") ?? "").toUpperCase();
    const currency = xpAmount || rawCurrency.includes("XP") ? "XP" : epAmount || rawCurrency.includes("EP") ? "EP" : "FC";
    const amount = currency === "XP" ? xpAmount ?? genericAmount : currency === "EP" ? epAmount ?? genericAmount : fcAmount ?? genericAmount;
    if (amount === undefined || amount === 0) return [];
    const created = pick(row, "created_at", "createdAt", "occurred_at");
    const date = created ? new Date(String(created)).getTime() : Date.now();
    return [
      {
        id: String(pick(row, "id", "event_id", "ledger_entry_id") ?? index),
        title: String(pick(row, "title", "event_type", "type", "description") ?? "Game activity"),
        detail: String(pick(row, "detail", "description", "source") ?? "Verified player activity"),
        amount: Math.abs(amount),
        currency: currency as ActivityEntry["currency"],
        createdAt: Number.isFinite(date) ? date : Date.now(),
      },
    ];
  });
}

const GameContext = createContext<Ctx | null>(null);
type FootballCtx = { tap: () => boolean; settings: Settings; equippedBallSkin: string };
type HomeCtx = {
  state: Pick<GameState, "fc" | "xp" | "ep" | "energyMax" | "energyRegenSeconds" | "progressionLevel" | "progressionRank" | "xpToNext"> & { dailyStreak: GameState["dailyStreak"] };
  ready: boolean;
  authenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  initializationDiagnostics: InitializationDiagnostic[];
  retryAuth: () => Promise<void>;
  playerData: PlayerData;
  claimAutoMining: () => Promise<Row>;
};
const FootballContext = createContext<FootballCtx | null>(null);
const EnergyContext = createContext<number>(0);
const HomeContext = createContext<HomeCtx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(fresh);
  const [settings, setS] = useState<Settings>({ sound: true, reducedMotion: false });
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [initializationDiagnostics, setInitializationDiagnostics] = useState<InitializationDiagnostic[]>([]);
  useEffect(() => subscribeInitializationDiagnostics((diagnostic) => {
    setInitializationDiagnostics(current => [...current.filter(item =>
      item.operation !== diagnostic.operation || item.endpoint !== diagnostic.endpoint), diagnostic]);
  }), []);
  const [profile, setProfile] = useState<Row | null>(null);
  const [playerData, setPlayerData] = useState<PlayerData>(emptyPlayerData);
  const [playerDataLoading, setPlayerDataLoading] = useState(false);
  const [playerDataErrors, setPlayerDataErrors] = useState<string[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [pendingTaps, setPendingTaps] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const queueRef = useRef(0);
  const batchRef = useRef<{ taps: number; key: string } | null>(null);
  const flushingRef = useRef(false);
  const lastMissionsRefreshRef = useRef(0);

  const applyWallet = useCallback((snapshot: WalletSnapshot) => {
    // Map synchronously so malformed wallet responses reach the initialization catch,
    // not an uncaught React state updater on the next render.
    let patch: Partial<GameState>;
    try { patch = mapWallet(snapshot); }
    catch (error) {
      if (error instanceof Error) Object.assign(error, { operation: "get_my_wallet_snapshot RPC: response parsing" });
      throw error;
    }
    setState((current) => ({ ...current, ...patch }));
  }, []);

  const refreshWallet = useCallback(async () => {
    const snapshot = await getWalletSnapshot();
    applyWallet(snapshot);
  }, [applyWallet]);

  const refreshMissions = useCallback(async () => {
    try {
      const result = await getMyMissions();
      setMissions(Array.isArray(result) ? result : []);
      return true;
    } catch {
      setMissions([]);
      return false;
    }
  }, []);

  const refreshPlayerData = useCallback(async () => {
    setPlayerDataLoading(true);
    const names = [
      "profiles",
      "user_booster_inventory",
      "user_boosters",
      "player_activity_events",
      "player_game_stats",
      "purchases",
      "booster_catalog",
      "booster_benefits",
      "squad_upgrade_catalog",
      "user_squad_upgrades",
      "referrals",
    ] as const;
    const results = await Promise.allSettled(
      names.map((name) =>
        selectRows(
          name,
          name === "player_activity_events"
            ? { order: "created_at.desc", limit: "50" }
            : { limit: "100" },
        ),
      ),
    );
    const next = { ...emptyPlayerData };
    results.forEach((result, index) => {
      if (result.status !== "fulfilled") {
        reportInitializationDiagnostic(result.reason, `Player-data loading: ${names[index]}`);
        return;
      }
      const rows = result.value;
      switch (names[index]) {
        case "profiles":
          next.profile = rows[0] ?? null;
          break;
        case "user_booster_inventory":
          next.inventory = rows;
          break;
        case "user_boosters":
          next.activeBoosters = rows;
          break;
        case "player_activity_events":
          next.activity = rows;
          break;
        case "player_game_stats":
          next.dailyStats = rows;
          break;
        case "purchases":
          next.purchases = rows;
          break;
        case "booster_catalog":
          next.boosterCatalog = rows;
          break;
        case "booster_benefits":
          next.boosterBenefits = rows;
          break;
        case "squad_upgrade_catalog":
          next.squadCatalog = rows;
          break;
        case "user_squad_upgrades":
          next.squadUpgrades = rows;
          break;
        case "referrals":
          next.referrals = rows;
          break;
      }
    });
    setPlayerDataErrors(names.filter((_, index) => results[index]?.status === "rejected"));
    setPlayerDataLoading(false);
    setPlayerData((current) => ({
      ...next,
      // Keep the public catalogue if an authenticated refresh is temporarily unavailable.
      boosterCatalog: next.boosterCatalog.length ? next.boosterCatalog : current.boosterCatalog,
      boosterBenefits: next.boosterBenefits.length ? next.boosterBenefits : current.boosterBenefits,
    }));
    if (next.profile) setProfile(next.profile);
    if (next.dailyStats.length) {
      const stats = next.dailyStats[0] ?? {};
      const totalTaps = pickNumber(result.profile ?? {}, "total_taps") ?? pickNumber(stats, "daily_taps", "total_taps", "tap_count", "totalTapCount", "taps");
      const currentStreak = pickNumber(stats, "current_streak", "streak_current");
      const bestStreak = pickNumber(stats, "best_streak", "streak_best");
      const lastActive = pick(stats, "last_active_day_key", "last_active_date");
      if (totalTaps !== undefined || currentStreak !== undefined || bestStreak !== undefined) {
        setState((current) => ({
          ...current,
          ...(totalTaps !== undefined ? { taps: totalTaps } : {}),
          dailyStreak: {
            current: currentStreak ?? current.dailyStreak.current,
            best: bestStreak ?? current.dailyStreak.best,
            lastActiveDayKey:
              typeof lastActive === "string" ? lastActive : current.dailyStreak.lastActiveDayKey,
          },
        }));
      }
    }
    if (next.activity.length) {
      setState((current) => ({ ...current, activityLog: mapActivity(next.activity) }));
    }
  }, []);

  const retryAuth = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    setInitializationDiagnostics([]);
    setAuthenticated(false);
    setPlayerDataLoading(true);

    try {
      const result = await startFootballCoin();
      if (!result.ok) {
        const diagnostic = reportInitializationDiagnostic(
          Object.assign(new Error(result.failure.message), {
            status: result.failure.status,
            code: result.failure.code,
            operation: result.stage === "authenticating" ? "Telegram authentication" : "Wallet hydration",
          }),
          "Football Coin 2.0 startup",
        );
        setAuthError(redactDiagnostic(diagnostic.message));
        return;
      }

      applyWallet(result.wallet);
      setProfile(result.profile);
      setPlayerData({
        profile: result.player.profile,
        inventory: result.player.inventory,
        activeBoosters: result.player.activeBoosters,
        activity: result.player.activity,
        dailyStats: result.player.dailyStats,
        purchases: result.player.purchases,
        boosterCatalog: result.player.boosterCatalog,
        boosterBenefits: result.player.boosterBenefits,
        squadCatalog: [],
        squadUpgrades: [],
        referrals: result.player.referrals,
      });
      setPlayerDataErrors(result.player.failedReads);
      setMissions(result.player.missions as Mission[]);
      const stats = result.player.dailyStats[0] ?? {};
      const totalTaps = pickNumber(result.profile, "total_taps") ??
        pickNumber(stats, "daily_taps", "total_taps", "tap_count", "totalTapCount", "taps");
      const currentStreak = pickNumber(stats, "current_streak", "streak_current");
      const bestStreak = pickNumber(stats, "best_streak", "streak_best");
      const lastActive = pick(stats, "last_active_day_key", "last_active_date");
      setState(current => ({
        ...current,
        ...(totalTaps !== undefined ? { taps: totalTaps } : {}),
        dailyStreak: {
          current: currentStreak ?? current.dailyStreak.current,
          best: bestStreak ?? current.dailyStreak.best,
          lastActiveDayKey: typeof lastActive === "string" ? lastActive : current.dailyStreak.lastActiveDayKey,
        },
        ...(result.player.activity.length ? { activityLog: mapActivity(result.player.activity) } : {}),
      }));
      setAuthenticated(true);

      result.player.failedReads.forEach((table) => {
        reportInitializationDiagnostic(
          new Error(`Optional player data could not be loaded: ${table}`),
          `Optional player-data read: ${table}`,
        );
      });
    } catch (error) {
      const diagnostic = reportInitializationDiagnostic(error, "Football Coin 2.0 startup");
      setAuthError(redactDiagnostic(diagnostic.message));
    } finally {
      setPlayerDataLoading(false);
      setAuthLoading(false);
      setReady(true);
    }
  }, [applyWallet]);

  // Public booster catalogue is safe to load before sign-in; RLS exposes only active,
  // configured catalogue rows. This keeps the shop populated while Telegram auth starts.
  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      selectPublicRows<Row>("booster_catalog", { active: "eq.true", order: "rank_id.asc,sublevel.asc" }),
      selectPublicRows<Row>("booster_benefits", { configured: "eq.true" }),
    ]).then(([catalog, benefits]) => {
      if (!active) return;
      setPlayerData((current) => ({
        ...current,
        boosterCatalog: catalog.status === "fulfilled" ? catalog.value : current.boosterCatalog,
        boosterBenefits: benefits.status === "fulfilled" ? benefits.value : current.boosterBenefits,
      }));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      const sr = localStorage.getItem(SKEY);
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const saved = sr ? (JSON.parse(sr) as Partial<Settings>) : {};
      setS({
        sound: typeof saved.sound === "boolean" ? saved.sound : true,
        reducedMotion:
          typeof saved.reducedMotion === "boolean" ? saved.reducedMotion : prefersReduced,
      });
    } catch {
      setS({ sound: true, reducedMotion: false });
    }
    void retryAuth();
  }, [retryAuth]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(SKEY, JSON.stringify(settings));
    } catch {
      /* optional preference cache */
    }
    document.documentElement.classList.toggle("reduce-motion", settings.reducedMotion);
  }, [settings, ready]);

  const flushTapQueue = useCallback(async () => {
    if (!authenticated || flushingRef.current) return;
    if (!batchRef.current && queueRef.current > 0) {
      const taps = Math.min(500, queueRef.current);
      queueRef.current -= taps;
      batchRef.current = { taps, key: newIdempotencyKey("tap") };
    }
    const batch = batchRef.current;
    if (!batch) return;
    flushingRef.current = true;
    try {
      const receipt = await syncTaps(batch.taps, batch.key);
      batchRef.current = null;
      applyWallet(receipt.wallet);
      // Mission progress is refreshed on a cooldown, not after every tap batch.
      // This avoids turning rapid gameplay into a stream of extra database requests.
      const now = Date.now();
      if (now - lastMissionsRefreshRef.current >= 30000) {
        lastMissionsRefreshRef.current = now;
        void refreshMissions();
      }
      setPendingTaps(queueRef.current);
    } catch (error) {
      // Keep the same batch and idempotency key: a retry cannot double-credit.
    } finally {
      flushingRef.current = false;
    }
  }, [authenticated, applyWallet, refreshMissions]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void flushTapQueue();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [authenticated, flushTapQueue]);

  useEffect(() => {
    if (!authenticated) return;

    // Reconcile against wall-clock time rather than counting timer callbacks.
    // This keeps regeneration accurate when Telegram's WebView throttles timers.
    const reconcileEnergy = () => {
      setState((current) => {
        const result = regenerate(
          current.energy,
          current.lastRegenTs,
          Date.now(),
          {
            max: current.energyMax,
            regenAmount: GAME_CONFIG.energy.regenAmount,
            regenIntervalMs: Math.max(1000, current.energyRegenSeconds * 1000),
          },
        );

        if (
          result.energy === current.energy &&
          result.lastTs === current.lastRegenTs
        ) {
          return current;
        }

        return {
          ...current,
          energy: result.energy,
          lastRegenTs: result.lastTs,
        };
      });
    };

    // Keep the meter moving during play, and reconcile immediately on WebView
    // lifecycle events in case Android throttles background timers.
    const timer = window.setInterval(reconcileEnergy, 1000);
    window.addEventListener("focus", reconcileEnergy);
    window.addEventListener("pageshow", reconcileEnergy);
    document.addEventListener("visibilitychange", reconcileEnergy);
    reconcileEnergy();

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", reconcileEnergy);
      window.removeEventListener("pageshow", reconcileEnergy);
      document.removeEventListener("visibilitychange", reconcileEnergy);
    };
  }, [authenticated]);

  const tap = useCallback(() => {
    if (!authenticated || authLoading) return false;
    const current = stateRef.current;
    if (current.energy < GAME_CONFIG.energy.costPerTap) return false;
    const next = {
      ...current,
      energy: Math.max(0, current.energy - GAME_CONFIG.energy.costPerTap),
    };
    stateRef.current = next;
    queueRef.current += 1;
    setState(next);
    setPendingTaps(queueRef.current + (batchRef.current?.taps ?? 0));
    return true;
  }, [authenticated, authLoading]);

  const claimTask = useCallback(
    async (taskId: string, proof?: string) => {
      try {
        const result = await claimTaskOnServer(taskId, undefined, proof);
        await Promise.all([refreshWallet(), refreshPlayerData()]);
        return result;
      } catch (error) {
        throw error;
      }
    },
    [refreshPlayerData, refreshWallet],
  );

  const claimAutoMining = useCallback(async () => {
    const result = await claimAutoMiningRequest();
    await refreshWallet();
    return result as Row;
  }, [refreshWallet]);

  const claimMission = useCallback(async (missionId: string) => {
    await claimMissionOnServer(missionId);
    await Promise.all([refreshWallet(), refreshMissions()]);
  }, [refreshMissions, refreshWallet]);

  // Keep action identities stable so consumers and memoized page sections do not
  // receive new function props whenever unrelated game state changes.
  const awardXp = useCallback(() => {
    /* XP is server-authoritative; no browser-side minting. */
  }, []);
  const equipBallSkin = useCallback((skinId: string) => {
    setState((current) =>
      current.unlockedBallSkins.includes(skinId)
        ? { ...current, equippedBallSkin: skinId }
        : current,
    );
  }, []);
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setS((current) => ({ ...current, ...patch }));
  }, []);
  const resetDemo = useCallback(() => {
    /* Never reset a real server wallet from the client. */
  }, []);

  // GameProvider also updates for background loading flags. Memoizing the
  // context value prevents those renders from needlessly notifying every page.
  const footballValue = useMemo<FootballCtx>(() => ({
    tap,
    settings,
    equippedBallSkin: state.equippedBallSkin,
  }), [tap, settings, state.equippedBallSkin]);

  // Home reads stable wallet/progression data separately from the rapidly changing energy meter.
  const homeValue = useMemo<HomeCtx>(() => ({
    state: {
      fc: state.fc,
      xp: state.xp,
      ep: state.ep,
      energyMax: state.energyMax,
      energyRegenSeconds: state.energyRegenSeconds,
      progressionLevel: state.progressionLevel,
      progressionRank: state.progressionRank,
      xpToNext: state.xpToNext,
      dailyStreak: state.dailyStreak,
    },
    ready,
    authenticated,
    authLoading,
    authError,
    initializationDiagnostics,
    retryAuth,
    playerData,
    claimAutoMining,
  }), [
    state.fc, state.xp, state.ep, state.energyMax, state.energyRegenSeconds,
    state.progressionLevel, state.progressionRank, state.xpToNext, state.dailyStreak,
    ready, authenticated, authLoading, authError, initializationDiagnostics, retryAuth, playerData, claimAutoMining,
  ]);

  const value = useMemo<Ctx>(() => ({
    state,
    settings,
    ready,
    authenticated,
    authLoading,
    authError,
    initializationDiagnostics,
    retryAuth,
    profile,
    playerData,
    playerDataLoading,
    playerDataErrors,
    missions,
    refreshMissions,
    pendingTaps,
    tap,
    refreshWallet,
    refreshPlayerData,
    claimAutoMining,
    awardXp,
    equipBallSkin,
    setSettings: updateSettings,
    claimMission,
    claimTask,
    resetDemo,
  }), [
    state, settings, ready, authenticated, authLoading, authError, initializationDiagnostics, retryAuth,
    profile, playerData, playerDataLoading, playerDataErrors, missions,
    refreshMissions, pendingTaps, tap, refreshWallet,
    refreshPlayerData, claimAutoMining, awardXp, equipBallSkin,
    updateSettings, claimMission, claimTask, resetDemo,
  ]);

  return (
    <GameContext.Provider value={value}>
      <HomeContext.Provider value={homeValue}>
        <EnergyContext.Provider value={state.energy}>
          <FootballContext.Provider value={footballValue}>{children}</FootballContext.Provider>
        </EnergyContext.Provider>
      </HomeContext.Provider>
    </GameContext.Provider>
  );
}

export function useEnergy() {
  return useContext(EnergyContext);
}

export function useHomeGame() {
  const context = useContext(HomeContext);
  if (!context) throw new Error("useHomeGame must be used inside GameProvider");
  return context;
}

export function useFootballGame() {
  const context = useContext(FootballContext);
  if (!context) throw new Error("useFootballGame must be used inside GameProvider");
  return context;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used inside GameProvider");
  return context;
}

export const fmt = (n: number) => n.toLocaleString("en-US");
