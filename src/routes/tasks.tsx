import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  AtSign,
  Check,
  ExternalLink,
  MessageCircle,
  Radio,
  RefreshCw,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { SOCIAL_TASKS } from "@/game/config";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — Football Coin" },
      {
        name: "description",
        content: "Verify official community tasks and claim eligible FC rewards.",
      },
    ],
  }),
  component: Tasks,
});

function CommunityIcon({ platform }: { platform: string }) {
  if (platform === "YouTube") return <Youtube className="size-5 text-primary" />;
  if (platform === "X") return <AtSign className="size-5 text-primary" />;
  if (platform === "WhatsApp") return <MessageCircle className="size-5 text-primary" />;
  return <Radio className="size-5 text-primary" />;
}

function Tasks() {
  const { claimTask, actionError } = useGame();
  const [claimingTask, setClaimingTask] = useState<string | null>(null);
  const [taskNotice, setTaskNotice] = useState("");
  const verifyCommunityTask = async (taskId: string) => {
    setClaimingTask(taskId);
    setTaskNotice("");
    try {
      await claimTask(taskId);
      setTaskNotice("The backend accepted the claim and refreshed your wallet.");
    } catch (error) {
      setTaskNotice(
        error instanceof Error ? error.message : "The server could not verify this task.",
      );
    } finally {
      setClaimingTask(null);
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Task centre"
        subtitle="Community actions. Verified membership. Server-authoritative rewards."
      />

      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="text-sm font-bold">How community rewards work</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Join the official Telegram destination first, then use Verify & claim. The backend
              checks your Telegram membership before it credits FC. Opening a link alone never
              grants a reward.
            </p>
          </div>
        </div>
      </section>

      <div className="space-y-3">
        {SOCIAL_TASKS.map((task) => {
          const reward =
            task.id === "community-telegram-channel"
              ? 50
              : task.id === "community-telegram-group"
                ? 100
                : 0;
          const eligibleForReward = reward > 0;
          return (
            <section key={task.id} className="gold-card rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="gold-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <CommunityIcon platform={task.platform} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold">{task.title}</p>
                    <span className="rounded-full border border-primary/25 px-2 py-0.5 text-[9px] font-bold uppercase text-primary">
                      {task.platform}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                    {task.description}
                  </p>
                  {eligibleForReward ? (
                    <p className="mt-2 font-display text-lg font-bold text-gold">+{reward} FC</p>
                  ) : (
                    <p className="mt-2 text-[10px] text-muted-foreground">
                      Community link only · no FC reward is attached to this action.
                    </p>
                  )}
                </div>
              </div>
              <a
                href={task.url}
                target="_blank"
                rel="noreferrer"
                className="gold-button mt-3 flex min-h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold"
              >
                {task.actionLabel} <ExternalLink className="size-3.5" />
              </a>
              {eligibleForReward && (
                <button
                  type="button"
                  disabled={claimingTask === task.id}
                  onClick={() => void verifyCommunityTask(task.id)}
                  className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/40 px-3 text-xs font-bold text-primary disabled:opacity-50"
                >
                  <RefreshCw
                    className={`size-3.5 ${claimingTask === task.id ? "animate-spin" : ""}`}
                  />
                  {claimingTask === task.id ? "Checking membership…" : "Verify membership & claim"}
                </button>
              )}
              {!eligibleForReward && (
                <p className="surface mt-2 rounded-lg p-2 text-[10px] leading-relaxed text-muted-foreground">
                  {task.verification}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {(taskNotice || actionError) && (
        <section role="status" className="surface rounded-xl p-3 text-xs text-muted-foreground">
          {taskNotice || actionError}
        </section>
      )}

      <section className="surface rounded-2xl p-4">
        <div className="flex items-start gap-2">
          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Daily and weekly in-game task lists are withheld until the backend supplies their live
            catalogue, progress and period keys. The app will not show invented objectives or
            locally award FC.
          </p>
        </div>
      </section>
    </div>
  );
}
