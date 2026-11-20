import { describe, expect, it } from "vitest";
import { DEMO_TASKS } from "./config";
import {
  campaignForWeek,
  campaignTasks,
  validateCampaignCatalogue,
  WEEKLY_CAMPAIGNS,
  type TaskCampaign,
} from "./campaigns";

describe("weekly campaign catalogue", () => {
  it("contains only valid task references", () => {
    expect(validateCampaignCatalogue(WEEKLY_CAMPAIGNS, DEMO_TASKS)).toEqual([]);
  });

  it("detects duplicate campaigns, repeated objectives and missing task references", () => {
    const invalid: TaskCampaign[] = [
      {
        ...WEEKLY_CAMPAIGNS[0],
        id: "duplicate",
        taskIds: ["daily-training-20", "daily-training-20", "unknown-task"],
      },
      { ...WEEKLY_CAMPAIGNS[1], id: "duplicate", taskIds: [] },
    ];

    expect(validateCampaignCatalogue(invalid, DEMO_TASKS).map((issue) => issue.code)).toEqual([
      "duplicate-campaign-task",
      "missing-task",
      "duplicate-campaign-id",
      "empty-campaign",
    ]);
  });

  it("rotates deterministically across consecutive Monday keys", () => {
    const first = campaignForWeek("2026-11-16");
    const second = campaignForWeek("2026-11-23");
    expect(campaignForWeek("2026-11-16")).toEqual(first);
    expect(second.id).not.toBe(first.id);
  });

  it("resolves only configured objectives in campaign order", () => {
    const campaign = WEEKLY_CAMPAIGNS[0];
    expect(campaignTasks(campaign, DEMO_TASKS).map((task) => task.id)).toEqual(
      campaign.taskIds,
    );
  });
});
