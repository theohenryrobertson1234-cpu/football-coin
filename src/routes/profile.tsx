import { createFileRoute, Link } from "@tanstack/react-router";
import { Accessibility, Award, Receipt, Lock, Check } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { BallPreview } from "@/components/game/Football";
import { Switch } from "@/components/ui/switch";
import { levelFor } from "@/game/logic";
import { fmt, useGame } from "@/game/state";
import { pick } from "@/game/backend";
import { BALL_SKINS } from "@/game/ballSkins";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Football Coin" },
      { name: "description", content: "Your Football Coin stats, achievements and settings." },
      { property: "og:title", content: "Profile — Football Coin" },
      { property: "og:description", content: "Stats, achievements and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { state, settings, setSettings, equipBallSkin, profile, playerData } = useGame();
  const lvl = levelFor(state.xp);
  const achievements = [
    {
      name: "First Touch",
      detail: "Make your first tap",
      progress: Math.min(state.taps, 1),
      target: 1,
    },
    { name: "Hat-trick", detail: "Make 3 taps", progress: Math.min(state.taps, 3), target: 3 },
    {
      name: "Iron Lungs",
      detail: "Reach 1,000 total taps",
      progress: Math.min(state.taps, 1000),
      target: 1000,
    },
    {
      name: "Champion's Armband",
      detail: "Reach Champion rank",
      progress: Math.min(state.xp, 9000),
      target: 9000,
    },
  ];
  const stats = [
    { label: "FC", value: fmt(state.fc) },
    { label: "XP", value: fmt(state.xp) },
    { label: "EP", value: fmt(state.ep) },
    { label: "Taps", value: fmt(state.taps) },
  ];
  return (
    <div className="space-y-4">
      <PageTitle title="Profile" subtitle="Your football journey" />
      <section className="gold-card flex items-center gap-4 rounded-2xl p-4">
        <div className="bg-gold flex size-14 items-center justify-center rounded-2xl font-display text-2xl font-bold text-primary-foreground">
          {lvl.level}
        </div>
        <div>
          <p className="font-semibold">{String(pick(profile ?? playerData.profile, "username", "display_name", "telegram_username") ?? "Verified Telegram player")}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Authenticated player profile · synced from Football Coin
          </p>
          <p className="text-xs text-muted-foreground">
            Level {lvl.level} · {lvl.rank}
          </p>
        </div>
      </section>
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="gold-card rounded-xl p-3 text-center">
            <p className="font-display text-lg font-semibold tabular-nums">{s.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </section>
      <section className="gold-card rounded-2xl p-4">
        <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold">
          <Award className="size-4 text-primary" /> Achievements
        </h2>
        <ul className="space-y-3">
          {achievements.map((achievement) => {
            const unlocked = achievement.progress >= achievement.target;
            const percent = (achievement.progress / achievement.target) * 100;
            return (
              <li key={achievement.name} className="flex items-center gap-3">
                <span
                  className={
                    "flex size-10 shrink-0 items-center justify-center rounded-full border " +
                    (unlocked
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-border bg-secondary text-muted-foreground")
                  }
                >
                  {unlocked ? <Check className="size-4" /> : <Lock className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{achievement.name}</span>
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {fmt(achievement.progress)} / {fmt(achievement.target)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {unlocked ? "Achievement unlocked" : achievement.detail}
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-500"
                      style={{ width: percent + "%" }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="surface rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Ball collection</h2>
            <p className="text-xs text-muted-foreground">Equip an unlocked design.</p>
          </div>
          <span className="text-xs font-semibold text-primary">
            {state.unlockedBallSkins.length} / {BALL_SKINS.length}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {BALL_SKINS.map((skin) => {
            const unlocked = state.unlockedBallSkins.includes(skin.id);
            const equipped = state.equippedBallSkin === skin.id;
            return (
              <div key={skin.id} className="gold-card rounded-xl p-3">
                <div className="mx-auto mb-2 flex size-20 items-center justify-center">
                  <BallPreview skin={skin} animate={false} />
                </div>
                <p className="text-center text-xs font-semibold">{skin.name}</p>
                <p className="mt-1 text-center text-[10px] text-muted-foreground">
                  {unlocked ? skin.description : skin.unlockLabel}
                </p>
                <button
                  type="button"
                  disabled={!unlocked || equipped}
                  onClick={() => equipBallSkin(skin.id)}
                  className="gold-button mt-3 min-h-9 w-full px-2 py-1.5 text-[10px] font-bold disabled:opacity-60"
                >
                  {equipped ? (
                    <>
                      <Check className="size-3" /> Equipped
                    </>
                  ) : unlocked ? (
                    "Equip"
                  ) : (
                    <>
                      <Lock className="size-3" /> Locked
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      <Link
        to="/welcome"
        className="gold-card flex items-center justify-between rounded-2xl p-4 text-sm font-semibold transition-transform active:scale-[0.99]"
      >
        <span>Replay welcome & tutorial</span>
        <span className="text-gold">Open →</span>
      </Link>
      <section className="surface divide-y divide-border rounded-2xl">
        <Row
          icon={Accessibility}
          label="Reduced motion"
          desc="Calmer animations, lighter on older phones"
        >
          <Switch
            checked={settings.reducedMotion}
            onCheckedChange={(v) => setSettings({ reducedMotion: v })}
            aria-label="Reduced motion"
          />
        </Row>
        <Row
          icon={Receipt}
          label="Activity history"
          desc="Recent taps, FC rewards and progression milestones"
        >
          <Link to="/activity" className="text-xs font-bold text-primary">
            Open →
          </Link>
        </Row>
        <Row icon={RotateCcw} label="Reset progress" desc="Start your football journey again">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="gold-button px-4 py-2 text-xs font-bold"
          >
            Reset
          </button>
        </Row>
      </section>
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent className="gold-card border-primary/25 sm:rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset your progress?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore your FC, XP, EP, energy, task progress, achievements and activity
              history on this device. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep my progress</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={resetDemo}
            >
              Reset progress
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  desc,
  children,
}: {
  icon: typeof Accessibility;
  label: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 p-4">
      <Icon className="size-5 shrink-0 text-primary" strokeWidth={1.7} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      {children}
    </div>
  );
}
