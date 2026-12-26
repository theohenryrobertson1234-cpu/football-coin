import { describe, expect, it } from "vitest";
import {
  InvalidEconomyPayloadError,
  isBoosterCheckoutReceipt,
  isServerWalletSnapshot,
  isTaskClaimReceipt,
  isTapReceipt,
  parseServerWalletSnapshot,
  type ServerWalletSnapshot,
} from "./economy-contract";

const wallet: ServerWalletSnapshot = {
  playerId: "player-1",
  balances: { fc: 100, xp: 20, ep: 5 },
  energy: {
    current: 80,
    maximum: 120,
    regenIntervalSeconds: 90,
    updatedAt: "2026-11-20T10:00:00.000Z",
  },
  progression: { level: 1, rank: "Rookie", xpToNext: 600 },
  activeBoosters: [
    {
      boosterId: "rookie-i",
      rankId: "rookie",
      sublevel: 1,
      activatedAt: "2026-11-20T09:00:00.000Z",
      expiresAt: "2026-11-20T12:00:00.000Z",
    },
  ],
  serverTime: "2026-11-20T10:00:00.000Z",
  version: 4,
};

describe("authoritative economy contract", () => {
  it("accepts a complete server wallet snapshot", () => {
    expect(isServerWalletSnapshot(wallet)).toBe(true);
    expect(parseServerWalletSnapshot(wallet)).toEqual(wallet);
  });

  it("rejects negative balances and energy above its maximum", () => {
    expect(isServerWalletSnapshot({ ...wallet, balances: { ...wallet.balances, fc: -1 } })).toBe(
      false,
    );
    expect(isServerWalletSnapshot({ ...wallet, energy: { ...wallet.energy, current: 121 } })).toBe(
      false,
    );
  });

  it("rejects unknown booster ranks and string sublevels", () => {
    expect(
      isServerWalletSnapshot({
        ...wallet,
        activeBoosters: [{ ...wallet.activeBoosters[0], rankId: "master" }],
      }),
    ).toBe(false);
    expect(
      isServerWalletSnapshot({
        ...wallet,
        activeBoosters: [{ ...wallet.activeBoosters[0], sublevel: "1" }],
      }),
    ).toBe(false);
    expect(
      isServerWalletSnapshot({
        ...wallet,
        progression: { ...wallet.progression, rank: "Master" },
      }),
    ).toBe(false);
  });

  it("rejects malformed active booster windows", () => {
    expect(
      isServerWalletSnapshot({
        ...wallet,
        activeBoosters: [{ ...wallet.activeBoosters[0], expiresAt: "2026-11-20T08:00:00.000Z" }],
      }),
    ).toBe(false);
  });

  it("requires a ledger entry and idempotency key for tap receipts", () => {
    const receipt = {
      idempotencyKey: "tap-unique-1",
      ledgerEntryId: "ledger-1",
      awarded: { fc: 1, xp: 0 },
      wallet,
      serverTime: wallet.serverTime,
    };
    expect(isTapReceipt(receipt)).toBe(true);
    expect(isTapReceipt({ ...receipt, ledgerEntryId: "" })).toBe(false);
    expect(isTapReceipt({ ...receipt, awarded: { fc: -1, xp: 0 } })).toBe(false);
  });

  it("validates task claim receipts against the server wallet and ledger", () => {
    const receipt = {
      idempotencyKey: "task-claim-1",
      ledgerEntryId: "ledger-task-1",
      taskId: "daily-training-20",
      awardedFc: 100,
      wallet,
      serverTime: wallet.serverTime,
    };
    expect(isTaskClaimReceipt(receipt)).toBe(true);
    expect(isTaskClaimReceipt({ ...receipt, awardedFc: -1 })).toBe(false);
    expect(isTaskClaimReceipt({ ...receipt, ledgerEntryId: "" })).toBe(false);
    expect(isTaskClaimReceipt({ ...receipt, wallet: { ...wallet, playerId: "" } })).toBe(false);
  });

  it("accepts pending checkout only and never treats a client response as activation", () => {
    const checkout = {
      checkoutId: "checkout-1",
      status: "pending",
      provider: "telegram_stars",
      checkoutUrl: null,
      serverTime: wallet.serverTime,
    };
    expect(isBoosterCheckoutReceipt(checkout)).toBe(true);
    expect(isBoosterCheckoutReceipt({ ...checkout, status: "active" })).toBe(false);
  });

  it("throws a clear error when a wallet payload is malformed", () => {
    expect(() => parseServerWalletSnapshot({ ...wallet, playerId: "" })).toThrow(
      InvalidEconomyPayloadError,
    );
  });
});
