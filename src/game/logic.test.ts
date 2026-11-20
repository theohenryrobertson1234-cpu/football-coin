import { describe, expect, it } from "vitest";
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
});
describe("levels", () => {
  it("keeps 599 XP in level 1", () => expect(levelFor(599).level).toBe(1));
  it("600 XP reaches level 2", () => expect(levelFor(600).level).toBe(2));
});
