import { describe, expect, it } from "vitest";
import { validateWalletSnapshot } from "./wallet-repository";

const valid = {
  playerId: "player",
  balances: { fc: 125, xp: 40, ep: 8 },
  progression: { level: 1, rank: "Rookie", xpToNext: 100 },
  activeBoosters: [],
  serverTime: "2026-12-28T00:00:00.000Z",
  version: 1,
};

describe("validateWalletSnapshot", () => {
  it("accepts a complete server wallet", () => {
    expect(validateWalletSnapshot(valid).balances.fc).toBe(125);
  });

  it("rejects missing or malformed balances rather than inventing zero", () => {
    expect(() => validateWalletSnapshot(null)).toThrow(/empty or malformed/i);
    expect(() => validateWalletSnapshot({ ...valid, balances: { fc: 0, xp: 0 } })).toThrow(/invalid EP balance/i);
  });

  it("rejects malformed progression", () => {
    expect(() => validateWalletSnapshot({ ...valid, progression: { level: 0, rank: "" } })).toThrow(/progression/i);
  });
});
