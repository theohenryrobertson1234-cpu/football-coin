import type { TaskDefinition } from "./config";

/**
 * Curated campaign catalogue for the prototype.
 * The active weekly spotlight rotates deterministically by Monday week key.
 * These campaigns reuse normal task claims; they do not mint extra rewards.
 */
export type TaskCampaign = {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  eventLabel: string;
  taskIds: string[];
};

export const WEEKLY_CAMPAIGNS: TaskCampaign[] = [
  {
    id: "training-ground",
    title: "Training Ground Challenge",
    eyebrow: "Weekly spotlight",
    description: "Build consistency with focused sessions and steady progress on the pitch.",
    eventLabel: "Training",
    taskIds: ["daily-training-20", "daily-training-60", "weekly-training-250"],
  },
  {
    id: "matchday-preparation",
    title: "Matchday Preparation",
    eyebrow: "Weekly spotlight",
    description:
      "Prepare for the fixtures, explore the Match Centre and complete your club objectives.",
    eventLabel: "Matchday",
    taskIds: ["task-match-centre", "task-first-contract", "weekly-training-250"],
  },
  {
    id: "club-dedication",
    title: "Club Dedication Week",
    eyebrow: "Weekly spotlight",
    description: "Show up for your club with a mix of daily sessions and long-term milestones.",
    eventLabel: "Club",
    taskIds: ["task-first-touch", "daily-training-20", "weekly-training-250"],
  },
];

export function campaignForWeek(weekStartKey: string) {
  const start = Date.parse(weekStartKey + "T00:00:00Z");
  const weekNumber = Number.isFinite(start) ? Math.floor(start / 604_800_000) : 0;
  const index =
    ((weekNumber % WEEKLY_CAMPAIGNS.length) + WEEKLY_CAMPAIGNS.length) % WEEKLY_CAMPAIGNS.length;
  return WEEKLY_CAMPAIGNS[index];
}

export function campaignTasks(campaign: TaskCampaign, tasks: TaskDefinition[]) {
  return campaign.taskIds
    .map((id) => tasks.find((task) => task.id === id))
    .filter((task): task is TaskDefinition => Boolean(task));
}
