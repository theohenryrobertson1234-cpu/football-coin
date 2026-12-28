import { describe, expect, it } from "vitest";
import { mapActivity } from "./activity-mapper";

describe("mapActivity", () => {
  it("maps the deployed FC, XP and EP amount columns", () => {
    const entries = mapActivity([
      { id: "fc1", event_type: "tap_reward", source_key: "tap", amount_fc: 12, amount_xp: 0, amount_ep: 0, created_at: "2026-12-28T10:00:00.000Z" },
      { id: "xp1", event_type: "mission_reward", source_key: "mission", amount_fc: 0, amount_xp: 25, amount_ep: 0 },
      { id: "ep1", event_type: "mission_reward", source_key: "mission", amount_fc: 0, amount_xp: 0, amount_ep: 3 },
    ], 123);

    expect(entries).toHaveLength(3);
    expect(entries.map(entry => [entry.amount, entry.currency])).toEqual([
      [12, "FC"],
      [25, "XP"],
      [3, "EP"],
    ]);
    expect(entries[0].detail).toBe("tap");
    expect(entries[0].createdAt).toBe(new Date("2026-12-28T10:00:00.000Z").getTime());
  });

  it("drops zero-value rows and limits history to the newest 50 supplied rows", () => {
    const rows = Array.from({ length: 55 }, (_, index) => ({
      id: String(index),
      amount_fc: index === 54 ? 0 : 1,
      amount_xp: 0,
      amount_ep: 0,
    }));
    const entries = mapActivity(rows, 456);
    expect(entries).toHaveLength(49);
    expect(entries[0].id).toBe("0");
    expect(entries.every(entry => entry.createdAt === 456)).toBe(true);
  });

  it("uses the explicit currency for a generic amount", () => {
    const [entry] = mapActivity([{ id: "generic", currency: "XP", amount: -9 }], 789);
    expect(entry).toMatchObject({ amount: 9, currency: "XP", createdAt: 789 });
  });
});
