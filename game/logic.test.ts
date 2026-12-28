import { describe, expect, it } from "vitest";
import { GAME_CONFIG } from "./config";
import { canTap, levelFor, regenerate, secondsToFull } from "./logic";

const cfg = { max: 500, regenAmount: 1, regenIntervalMs: 5000 };
describe("energy", () => {
  it("regenerates 1 energy per 5 seconds", () => {
    expect(regenerate(10, 0, 15000, cfg).energy).toBe(13);
  });
  it("never exceeds cap of 500", () => {
    expect(regenerate(499, 0, 60000, cfg).energy).toBe(500);
  });
  it("rebases regeneration when the device clock moves backwards", () => {
    expect(regenerate(10, 20_000, 10_000, cfg)).toEqual({ energy: 10, lastTs: 10_000 });
    expect(regenerate(10, 10_000, 15_000, cfg)).toEqual({ energy: 11, lastTs: 15_000 });
  });
  it("recovers safely from invalid stored energy and timestamps", () => {
    expect(regenerate(Number.NaN, Number.NaN, 15_000, cfg)).toEqual({
      energy: 0,
      lastTs: 15_000,
    });
  });
  it("includes partial regeneration in the full-energy countdown", () => {
    expect(secondsToFull(499, cfg, 4_000, 0)).toBe(1);
    expect(secondsToFull(500, cfg, 4_000, 0)).toBe(0);
    expect(secondsToFull(499, cfg, 0, 0)).toBe(5);
  });
  it("blocks tapping at zero energy", () => {
    expect(canTap(0, 1)).toBe(false);
    expect(canTap(1, 1)).toBe(true);
  });
  it("uses the Rookie energy capacity and quick refill", () => {
    expect(GAME_CONFIG.energy).toEqual({
      max: 500,
      costPerTap: 1,
      regenAmount: 1,
      regenIntervalMs: 4_000,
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


describe("wall-clock energy reconciliation", () => {
  const fourSecondCfg = { max: 10, regenAmount: 1, regenIntervalMs: 4_000 };

  it("catches up multiple missed ticks after a throttled WebView resumes", () => {
    expect(regenerate(2, 1_000, 13_000, fourSecondCfg)).toEqual({
      energy: 5,
      lastTs: 13_000,
    });
  });

  it("preserves partial interval progress between timer callbacks", () => {
    expect(regenerate(2, 1_000, 4_500, fourSecondCfg)).toEqual({
      energy: 2,
      lastTs: 1_000,
    });
    expect(regenerate(2, 1_000, 5_000, fourSecondCfg)).toEqual({
      energy: 3,
      lastTs: 5_000,
    });
  });

  it("caps recovered energy and rebases the timestamp at full capacity", () => {
    expect(regenerate(9, 1_000, 9_000, fourSecondCfg)).toEqual({
      energy: 10,
      lastTs: 9_000,
    });
  });

  it("computes countdown from the partial interval already elapsed", () => {
    expect(secondsToFull(8, fourSecondCfg, 3_000, 1_000)).toBe(6);
    expect(secondsToFull(10, fourSecondCfg, 3_000, 1_000)).toBe(0);
  });
});
