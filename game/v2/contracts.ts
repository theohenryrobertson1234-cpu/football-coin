/**
 * Football Coin 2.0 — stable application contracts.
 * These types describe client state only; the server remains authoritative.
 */
import type { Row, WalletSnapshot } from "../backend";

export type StartupStage =
  | "idle"
  | "telegram"
  | "authenticating"
  | "wallet"
  | "player-data"
  | "ready"
  | "error";

export type StartupFailure = {
  stage: Exclude<StartupStage, "idle" | "ready">;
  message: string;
  code?: string;
  status?: number;
  retryable: boolean;
};

export type PlayerSnapshot = {
  profile: Row | null;
  activity: Row[];
  dailyStats: Row[];
  purchases: Row[];
  inventory: Row[];
  activeBoosters: Row[];
  boosterCatalog: Row[];
  boosterBenefits: Row[];
  referrals: Row[];
  missions: unknown[];
  failedReads: string[];
};

export type StartupResult =
  | { ok: true; wallet: WalletSnapshot; profile: Row | null; player: PlayerSnapshot }
  | { ok: false; stage: StartupFailure["stage"]; failure: StartupFailure };

export const EMPTY_PLAYER_SNAPSHOT: PlayerSnapshot = {
  profile: null,
  activity: [],
  dailyStats: [],
  purchases: [],
  inventory: [],
  activeBoosters: [],
  boosterCatalog: [],
  boosterBenefits: [],
  referrals: [],
  missions: [],
  failedReads: [],
};
