import { describe, expect, it } from "vitest";
import { BOOSTER_RANKS, BOOSTER_SUBLEVELS, DEMO_TASKS, SOCIAL_TASKS } from "./config";

describe("game catalogue contracts", () => {
  it("keeps exactly six booster ranks and eighteen sublevels", () => {
    expect(BOOSTER_RANKS.map((rank) => rank.name)).toEqual([
      "Rookie",
      "Amateur",
      "Professional",
      "Elite",
      "Champion",
      "Legendary",
    ]);
    expect(BOOSTER_RANKS).toHaveLength(6);
    expect(BOOSTER_SUBLEVELS).toEqual(["I", "II", "III"]);
    expect(BOOSTER_RANKS.length * BOOSTER_SUBLEVELS.length).toBe(18);
    expect(new Set(BOOSTER_RANKS.map((rank) => rank.id)).size).toBe(6);
  });

  it("keeps every task identifier unique and every reward non-negative", () => {
    const ids = DEMO_TASKS.map((task) => task.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      DEMO_TASKS.every((task) => task.target > 0 && task.rewardFc >= 100 && task.rewardEp >= 0),
    ).toBe(true);
  });

  it("keeps community actions uniquely identified with an explicit cadence", () => {
    const ids = SOCIAL_TASKS.map((task) => task.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      SOCIAL_TASKS.every((task) => task.cadence === "One-time" || task.cadence === "Weekly"),
    ).toBe(true);
  });
});
