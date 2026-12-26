import { describe, expect, it } from "vitest";
import { DEMO_TASKS } from "./config";
import {
  campaignForWeek,
  campaignStatus,
  campaignTasks,
  campaignsAvailableAt,
  validateCampaignCatalogue,
  WEEKLY_CAMPAIGNS,
  type TaskCampaign,
} from "./campaigns";

describe("weekly campaign catalogue", () => {
  it("contains only valid task references and objective groups", () => {
    expect(validateCampaignCatalogue(WEEKLY_CAMPAIGNS, DEMO_TASKS)).toEqual([]);
  });

  it("detects duplicate campaigns, repeated objectives and missing task references", () => {
    const invalid: TaskCampaign[] = [
      {
        ...WEEKLY_CAMPAIGNS[0]!,
        id: "duplicate",
        taskIds: ["daily-training-20", "daily-training-20", "unknown-task"],
      },
      { ...WEEKLY_CAMPAIGNS[1]!, id: "duplicate", taskIds: [] },
    ];
    expect(validateCampaignCatalogue(invalid, DEMO_TASKS).map((issue) => issue.code)).toEqual([
      "duplicate-campaign-task",
      "missing-task",
      "missing-group-task",
      "missing-group-task",
      "duplicate-campaign-id",
      "empty-campaign",
      "missing-group-task",
      "missing-group-task",
      "missing-group-task",
    ]);
  });

  it("rotates deterministically across consecutive Monday keys", () => {
    const first = campaignForWeek("2026-11-16");
    const second = campaignForWeek("2026-11-23");
    expect(campaignForWeek("2026-11-16")).toEqual(first);
    expect(second.id).not.toBe(first.id);
  });

  it("resolves only configured objectives in campaign order", () => {
    const campaign = WEEKLY_CAMPAIGNS[0]!;
    expect(campaignTasks(campaign, DEMO_TASKS).map((task) => task.id)).toEqual(campaign.taskIds);
  });

  it("classifies UTC event windows at their exact boundaries", () => {
    const scheduled: TaskCampaign = {
      ...WEEKLY_CAMPAIGNS[0]!,
      schedule: { startsAt: "2026-12-01T10:00:00Z", endsAt: "2026-12-03T10:00:00Z" },
    };
    expect(campaignStatus(scheduled, Date.parse("2026-12-01T09:59:59Z"))).toBe("scheduled");
    expect(campaignStatus(scheduled, Date.parse("2026-12-01T10:00:00Z"))).toBe("live");
    expect(campaignStatus(scheduled, Date.parse("2026-12-03T10:00:00Z"))).toBe("ended");
  });

  it("excludes ended and future scheduled events from the available list", () => {
    const make = (id: string, startsAt: string, endsAt: string): TaskCampaign => ({
      ...WEEKLY_CAMPAIGNS[0]!,
      id,
      schedule: { startsAt, endsAt },
    });
    const events = [
      make("future", "2026-12-02T00:00:00Z", "2026-12-03T00:00:00Z"),
      make("live", "2026-11-19T00:00:00Z", "2026-11-21T00:00:00Z"),
      make("ended", "2026-11-15T00:00:00Z", "2026-11-19T00:00:00Z"),
    ];
    expect(
      campaignsAvailableAt(events, Date.parse("2026-11-20T12:00:00Z")).map((event) => event.id),
    ).toEqual(["live"]);
  });

  it("rejects invalid schedule windows and bonus reward configuration", () => {
    const invalid: TaskCampaign[] = [
      {
        ...WEEKLY_CAMPAIGNS[0]!,
        schedule: { startsAt: "not-a-date", endsAt: "2026-12-01T00:00:00Z" },
        rewardPolicy: { mode: "task-claims-only", bonusEp: 10 },
      },
    ];
    expect(validateCampaignCatalogue(invalid, DEMO_TASKS).map((issue) => issue.code)).toEqual([
      "invalid-schedule",
      "invalid-reward",
    ]);
  });
});
