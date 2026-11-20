import { describe, expect, it } from "vitest";
import { GAME_CONFIG } from "./config";
import { canTap, levelFor, regenerate } from "./logic";

const cfg = { max: 500, regenAmount: 1, regenIntervalMs: 5000 };
describe("energy", () => {
  it("regenerates 1 energy per 5 seconds", () => {
    expect(regenerate(10, 0, 15000, cfg).energy).toBe(13);
  });
  it("never exceeds cap of 500", () => {
    expect(regenerate(499, 0, 60000, cfg).energy).toBe(500);
  });
  it("blocks tapping at zero energy", () => {
    expect(canTap(0, 1)).toBe(false);
    expect(canTap(1, 1)).toBe(true);
  });
  it("keeps the free-play energy budget deliberately limited", () => {
    expect(GAME_CONFIG.energy).toEqual({
      max: 120,
      costPerTap: 1,
      regenAmount: 1,
      regenIntervalMs: 90_000,
    });
    expect(GAME_CONFIG.rewards.fcPerTap).toBe(1);
  });
});
describe("levels", () => {
  it("uses the six agreed player ranks in order", () => {
    expect(GAME_CONFIG.levels.map((item) => item.rank)).toEqual([
      "Rookie",
      "Amateur",
      "Professional",
      "Elite",
      "Champion",
      "Legendary",
    ]);
    expect(levelFor(599).level).toBe(1);
    expect(levelFor(600).level).toBe(2);
  });
});
