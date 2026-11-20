import { BOOSTER_RANKS, type BoosterRankId, type BoosterRankName } from "./config";

/**
 * Contract for the future authoritative game service.
 * This file describes payloads only; it does not make local browser state secure.
 * The live project database is currently disabled and no network gateway is wired.
 */

export type ServerWalletSnapshot = {
  playerId: string;
  balances: { fc: number; xp: number; ep: number };
  energy: {
    current: number;
    maximum: number;
    regenIntervalSeconds: number;
    updatedAt: string;
  };
  progression: { level: number; rank: BoosterRankName; xpToNext: number | null };
  activeBoosters: ActiveBoosterSnapshot[];
  serverTime: string;
  version: number;
};

export type ActiveBoosterSnapshot = {
  boosterId: string;
  rankId: BoosterRankId;
  sublevel: 1 | 2 | 3;
  activatedAt: string;
  expiresAt: string;
};

export type TapCommand = { idempotencyKey: string };

export type TapReceipt = {
  idempotencyKey: string;
  ledgerEntryId: string;
  awarded: { fc: number; xp: number };
  wallet: ServerWalletSnapshot;
  serverTime: string;
};

export type TaskClaimCommand = {
  taskId: string;
  periodKey: string | null;
  idempotencyKey: string;
};

export type TaskClaimReceipt = {
  idempotencyKey: string;
  ledgerEntryId: string;
  taskId: string;
  awardedEp: number;
  wallet: ServerWalletSnapshot;
  serverTime: string;
};

export type BoosterCheckoutCommand = {
  boosterId: string;
  platform: "telegram" | "web" | "android";
  idempotencyKey: string;
};

export type BoosterCheckoutReceipt = {
  checkoutId: string;
  status: "pending";
  provider: "telegram_stars" | "external_checkout";
  checkoutUrl: string | null;
  serverTime: string;
};

export type EconomyGateway = {
  getWallet(): Promise<ServerWalletSnapshot>;
  recordTap(command: TapCommand): Promise<TapReceipt>;
  claimTask(command: TaskClaimCommand): Promise<TaskClaimReceipt>;
  createBoosterCheckout(command: BoosterCheckoutCommand): Promise<BoosterCheckoutReceipt>;
  getBoosterInventory(): Promise<ActiveBoosterSnapshot[]>;
};

export class InvalidEconomyPayloadError extends Error {
  constructor(payloadName: string) {
    super("The game service returned an invalid " + payloadName + " payload.");
    this.name = "InvalidEconomyPayloadError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" && ISO_TIMESTAMP.test(value) && Number.isFinite(Date.parse(value))
  );
}

function isRankId(value: unknown): value is BoosterRankId {
  return typeof value === "string" && BOOSTER_RANKS.some((rank) => rank.id === value);
}

function isRankName(value: unknown): value is BoosterRankName {
  return typeof value === "string" && BOOSTER_RANKS.some((rank) => rank.name === value);
}

export function isActiveBoosterSnapshot(value: unknown): value is ActiveBoosterSnapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value["boosterId"] === "string" &&
    value["boosterId"].length > 0 &&
    isRankId(value["rankId"]) &&
    typeof value["sublevel"] === "number" &&
    Number.isInteger(value["sublevel"]) &&
    [1, 2, 3].includes(value["sublevel"]) &&
    isTimestamp(value["activatedAt"]) &&
    isTimestamp(value["expiresAt"]) &&
    Date.parse(value["expiresAt"]) > Date.parse(value["activatedAt"])
  );
}

export function isServerWalletSnapshot(value: unknown): value is ServerWalletSnapshot {
  if (!isRecord(value)) return false;
  const balances = value["balances"];
  const energy = value["energy"];
  const progression = value["progression"];
  return (
    typeof value["playerId"] === "string" &&
    value["playerId"].length > 0 &&
    isRecord(balances) &&
    isNonNegativeInteger(balances["fc"]) &&
    isNonNegativeInteger(balances["xp"]) &&
    isNonNegativeInteger(balances["ep"]) &&
    isRecord(energy) &&
    isNonNegativeInteger(energy["current"]) &&
    isNonNegativeInteger(energy["maximum"]) &&
    energy["maximum"] > 0 &&
    energy["current"] <= energy["maximum"] &&
    isNonNegativeInteger(energy["regenIntervalSeconds"]) &&
    energy["regenIntervalSeconds"] > 0 &&
    isTimestamp(energy["updatedAt"]) &&
    isRecord(progression) &&
    isNonNegativeInteger(progression["level"]) &&
    progression["level"] > 0 &&
    isRankName(progression["rank"]) &&
    (progression["xpToNext"] === null ||
      (isNonNegativeInteger(progression["xpToNext"]) &&
        progression["xpToNext"] >= balances["xp"])) &&
    Array.isArray(value["activeBoosters"]) &&
    value["activeBoosters"].every(isActiveBoosterSnapshot) &&
    isTimestamp(value["serverTime"]) &&
    isNonNegativeInteger(value["version"])
  );
}

export function parseServerWalletSnapshot(value: unknown): ServerWalletSnapshot {
  if (!isServerWalletSnapshot(value)) throw new InvalidEconomyPayloadError("wallet");
  return value;
}

export function isTapReceipt(value: unknown): value is TapReceipt {
  if (!isRecord(value) || !isRecord(value["awarded"])) return false;
  return (
    typeof value["idempotencyKey"] === "string" &&
    value["idempotencyKey"].length > 0 &&
    typeof value["ledgerEntryId"] === "string" &&
    value["ledgerEntryId"].length > 0 &&
    isNonNegativeInteger(value["awarded"]["fc"]) &&
    isNonNegativeInteger(value["awarded"]["xp"]) &&
    isServerWalletSnapshot(value["wallet"]) &&
    isTimestamp(value["serverTime"])
  );
}

export function parseTapReceipt(value: unknown): TapReceipt {
  if (!isTapReceipt(value)) throw new InvalidEconomyPayloadError("tap receipt");
  return value;
}

export function isTaskClaimReceipt(value: unknown): value is TaskClaimReceipt {
  if (!isRecord(value)) return false;
  return (
    typeof value["idempotencyKey"] === "string" &&
    value["idempotencyKey"].length > 0 &&
    typeof value["ledgerEntryId"] === "string" &&
    value["ledgerEntryId"].length > 0 &&
    typeof value["taskId"] === "string" &&
    value["taskId"].length > 0 &&
    isNonNegativeInteger(value["awardedEp"]) &&
    isServerWalletSnapshot(value["wallet"]) &&
    isTimestamp(value["serverTime"])
  );
}

export function isBoosterCheckoutReceipt(value: unknown): value is BoosterCheckoutReceipt {
  if (!isRecord(value)) return false;
  return (
    typeof value["checkoutId"] === "string" &&
    value["checkoutId"].length > 0 &&
    value["status"] === "pending" &&
    ["telegram_stars", "external_checkout"].includes(String(value["provider"])) &&
    (value["checkoutUrl"] === null ||
      (typeof value["checkoutUrl"] === "string" && /^https:\/\//.test(value["checkoutUrl"]))) &&
    isTimestamp(value["serverTime"])
  );
}
