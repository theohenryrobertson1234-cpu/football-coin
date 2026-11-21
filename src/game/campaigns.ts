import type { TaskDefinition } from "./config";

/**
 * Curated campaign catalogue for the prototype.
 * Weekly spotlights rotate by Monday week key. Objectives reuse normal task
 * claims; campaign completion does not mint an additional reward.
 */
export type CampaignEventType = "weekly-spotlight" | "community" | "tournament" | "season";
export type CampaignStatus = "unscheduled" | "scheduled" | "live" | "ended";

export type CampaignObjectiveGroup = {
  id: string;
  title: string;
  taskIds: string[];
  completion: "all" | "any";
};

export type TaskCampaign = {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  eventLabel: string;
  eventType?: CampaignEventType;
  taskIds: string[];
  objectiveGroups?: CampaignObjectiveGroup[];
  /** Optional ISO-8601 UTC window. Omit for the rotating weekly prototype. */
  schedule?: { startsAt: string; endsAt: string };
  /** Current campaigns reuse task rewards and deliberately add no bonus. */
  rewardPolicy?: { mode: "task-claims-only" | "completion-bonus"; bonusEp: number };
};

export type CampaignCatalogueIssue = {
  code:
    | "duplicate-campaign-id"
    | "duplicate-task-id"
    | "empty-campaign"
    | "duplicate-campaign-task"
    | "missing-task"
    | "invalid-schedule"
    | "invalid-reward"
    | "duplicate-group-id"
    | "empty-objective-group"
    | "missing-group-task";
  message: string;
};

export const WEEKLY_CAMPAIGNS: TaskCampaign[] = [
  {
    id: "training-ground",
    title: "Training Ground Challenge",
    eyebrow: "Weekly spotlight",
    description: "Build consistency with focused sessions and steady progress on the pitch.",
    eventLabel: "Training",
    eventType: "weekly-spotlight",
    taskIds: ["daily-training-20", "daily-training-60", "weekly-training-250"],
    objectiveGroups: [
      {
        id: "daily-work",
        title: "Daily work",
        taskIds: ["daily-training-20", "daily-training-60"],
        completion: "all",
      },
      {
        id: "weekly-target",
        title: "Weekly target",
        taskIds: ["weekly-training-250"],
        completion: "all",
      },
    ],
    rewardPolicy: { mode: "task-claims-only", bonusEp: 0 },
  },
  {
    id: "matchday-preparation",
    title: "Matchday Preparation",
    eyebrow: "Weekly spotlight",
    description:
      "Build your club foundations, complete a starter objective and keep your weekly training consistent.",
    eventLabel: "Matchday",
    eventType: "weekly-spotlight",
    taskIds: ["task-first-touch", "task-first-contract", "weekly-training-250"],
    objectiveGroups: [
      {
        id: "matchday",
        title: "Club foundations",
        taskIds: ["task-first-touch", "task-first-contract"],
        completion: "all",
      },
      {
        id: "training",
        title: "Keep training",
        taskIds: ["weekly-training-250"],
        completion: "all",
      },
    ],
    rewardPolicy: { mode: "task-claims-only", bonusEp: 0 },
  },
  {
    id: "club-dedication",
    title: "Club Dedication Week",
    eyebrow: "Weekly spotlight",
    description: "Show up for your club with a mix of daily sessions and long-term milestones.",
    eventLabel: "Club",
    eventType: "weekly-spotlight",
    taskIds: ["task-first-touch", "daily-training-20", "weekly-training-250"],
    objectiveGroups: [
      {
        id: "club-start",
        title: "Club foundations",
        taskIds: ["task-first-touch"],
        completion: "all",
      },
      {
        id: "training",
        title: "Training commitment",
        taskIds: ["daily-training-20", "weekly-training-250"],
        completion: "all",
      },
    ],
    rewardPolicy: { mode: "task-claims-only", bonusEp: 0 },
  },
];

/** Validate configuration before a future admin-published catalogue is activated. */
export function validateCampaignCatalogue(
  campaigns: TaskCampaign[],
  tasks: TaskDefinition[],
): CampaignCatalogueIssue[] {
  const issues: CampaignCatalogueIssue[] = [];
  const taskIds = new Set<string>();
  const campaignIds = new Set<string>();

  for (const task of tasks) {
    if (taskIds.has(task.id)) {
      issues.push({ code: "duplicate-task-id", message: `Duplicate task id: ${task.id}` });
    }
    taskIds.add(task.id);
  }

  for (const campaign of campaigns) {
    if (campaignIds.has(campaign.id)) {
      issues.push({
        code: "duplicate-campaign-id",
        message: `Duplicate campaign id: ${campaign.id}`,
      });
    }
    campaignIds.add(campaign.id);

    if (campaign.taskIds.length === 0) {
      issues.push({
        code: "empty-campaign",
        message: `Campaign ${campaign.id} has no objectives.`,
      });
    }

    const seenTaskIds = new Set<string>();
    for (const taskId of campaign.taskIds) {
      if (seenTaskIds.has(taskId)) {
        issues.push({
          code: "duplicate-campaign-task",
          message: `Campaign ${campaign.id} repeats task ${taskId}.`,
        });
      }
      seenTaskIds.add(taskId);
      if (!taskIds.has(taskId)) {
        issues.push({
          code: "missing-task",
          message: `Campaign ${campaign.id} references unknown task ${taskId}.`,
        });
      }
    }

    if (campaign.schedule) {
      const start = Date.parse(campaign.schedule.startsAt);
      const end = Date.parse(campaign.schedule.endsAt);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        issues.push({
          code: "invalid-schedule",
          message: `Campaign ${campaign.id} has an invalid UTC schedule window.`,
        });
      }
    }

    if (campaign.rewardPolicy) {
      const { mode, bonusEp } = campaign.rewardPolicy;
      if (
        !Number.isInteger(bonusEp) ||
        bonusEp < 0 ||
        (mode === "task-claims-only" && bonusEp !== 0)
      ) {
        issues.push({
          code: "invalid-reward",
          message: `Campaign ${campaign.id} has an invalid reward policy.`,
        });
      }
    }

    const groupIds = new Set<string>();
    for (const group of campaign.objectiveGroups ?? []) {
      if (groupIds.has(group.id)) {
        issues.push({
          code: "duplicate-group-id",
          message: `Campaign ${campaign.id} repeats group ${group.id}.`,
        });
      }
      groupIds.add(group.id);
      if (group.taskIds.length === 0) {
        issues.push({
          code: "empty-objective-group",
          message: `Campaign ${campaign.id} has an empty group ${group.id}.`,
        });
      }
      for (const taskId of group.taskIds) {
        if (!seenTaskIds.has(taskId)) {
          issues.push({
            code: "missing-group-task",
            message: `Group ${group.id} references task ${taskId} outside campaign ${campaign.id}.`,
          });
        }
      }
    }
  }

  return issues;
}

/** Resolve schedule state from a trusted caller-supplied clock (UTC milliseconds). */
export function campaignStatus(campaign: TaskCampaign, nowMs: number): CampaignStatus {
  if (!campaign.schedule) return "unscheduled";
  const start = Date.parse(campaign.schedule.startsAt);
  const end = Date.parse(campaign.schedule.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return "unscheduled";
  if (nowMs < start) return "scheduled";
  if (nowMs >= end) return "ended";
  return "live";
}

/** Return scheduled/live campaigns in chronological order; ended/invalid entries are excluded. */
export function campaignsAvailableAt(campaigns: TaskCampaign[], nowMs: number): TaskCampaign[] {
  return campaigns
    .filter((campaign) => {
      const status = campaignStatus(campaign, nowMs);
      return status === "live" || status === "unscheduled";
    })
    .sort((a, b) => {
      const aStart = a.schedule ? Date.parse(a.schedule.startsAt) : Number.NEGATIVE_INFINITY;
      const bStart = b.schedule ? Date.parse(b.schedule.startsAt) : Number.NEGATIVE_INFINITY;
      return aStart - bStart;
    });
}

export function campaignForWeek(weekStartKey: string): TaskCampaign {
  const start = Date.parse(weekStartKey + "T00:00:00Z");
  const weekNumber = Number.isFinite(start) ? Math.floor(start / 604_800_000) : 0;
  const index =
    ((weekNumber % WEEKLY_CAMPAIGNS.length) + WEEKLY_CAMPAIGNS.length) % WEEKLY_CAMPAIGNS.length;
  return WEEKLY_CAMPAIGNS[index] ?? WEEKLY_CAMPAIGNS[0]!;
}

export function campaignTasks(campaign: TaskCampaign, tasks: TaskDefinition[]) {
  return campaign.taskIds
    .map((id) => tasks.find((task) => task.id === id))
    .filter((task): task is TaskDefinition => Boolean(task));
}
