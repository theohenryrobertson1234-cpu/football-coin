import { createFileRoute } from "@tanstack/react-router";
import { Volume2, Accessibility, Award, Receipt, LifeBuoy, RotateCcw, Lock } from "lucide-react";
import { DemoBadge, PageTitle } from "@/components/game/ui";
import { Switch } from "@/components/ui/switch";
import { levelFor } from "@/game/logic";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [
    { title: "Profile — Football Coin" }, { name: "description", content: "Your Football Coin stats, achievements and settings." },
    { property: "og:title", content: "Profile — Football Coin" }, { property: "og:description", content: "Stats, achievements and settings." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Profile,
});

const ACHIEVEMENTS = ["First Touch", "Hat-trick", "Iron Lungs", "Captain's Armband"];

function Profile() {
  const { state, settings, setSettings, resetDemo } = useGame();
  const lvl = levelFor(state.xp);
  const stats = [
    { label: "FC", value: fmt(state.fc) }, { label: "XP", value: fmt(state.xp) },
    { label: "EP", value: fmt(state.ep) }, { label: "Taps", value: fmt(state.taps) },
  ];
  return (
    <div className="space-y-4">
      <PageTitle title="Profile" subtitle="Demo fan · stats stored on this device" />
      <section className="surface flex items-center gap-4 rounded-2xl p-4">
        <div className="bg-gold flex size-14 items-center justify-center rounded-2xl font-display text-2xl font-bold text-primary-foreground">{lvl.level}</div>
        <div><p className="font-semibold">Fan #0001</p><p className="text-xs text-muted-foreground">Level {lvl.level} · {lvl.rank}</p></div>
        <div className="ml-auto"><DemoBadge /></div>
      </section>
      <section className="grid grid-cols-4 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="surface rounded-xl p-3 text-center">
            <p className="font-display text-lg font-semibold tabular-nums">{s.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </section>
      <section className="surface rounded-2xl p-4">
        <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold"><Award className="size-4 text-primary" /> Achievements</h2>
        <ul className="grid grid-cols-4 gap-2">
          {ACHIEVEMENTS.map((a) => (
            <li key={a} className="flex flex-col items-center gap-1 text-center">
              <span className="flex size-11 items-center justify-center rounded-full border border-border bg-secondary"><Lock className="size-4 text-muted-foreground" /></span>
              <span className="text-[10px] leading-tight text-muted-foreground">{a}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="surface divide-y divide-border rounded-2xl">
        <Row icon={Volume2} label="Tap sound" desc="Subtle kick sound on each tap">
          <Switch checked={settings.sound} onCheckedChange={(v) => setSettings({ sound: v })} aria-label="Tap sound" />
        </Row>
        <Row icon={Accessibility} label="Reduced motion" desc="Calmer animations, lighter on older phones">
          <Switch checked={settings.reducedMotion} onCheckedChange={(v) => setSettings({ reducedMotion: v })} aria-label="Reduced motion" />
        </Row>
        <Row icon={Receipt} label="Activity history" desc="Coming soon"><DemoBadge>Soon</DemoBadge></Row>
        <Row icon={LifeBuoy} label="Support" desc="Coming soon"><DemoBadge>Soon</DemoBadge></Row>
        <Row icon={RotateCcw} label="Reset demo" desc="Restore starting demo balances">
          <button onClick={resetDemo} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold">Reset</button>
        </Row>
      </section>
      <p className="px-2 text-center text-[11px] text-muted-foreground">Prototype only. Balances here are not secure, not final and have no cash value.</p>
    </div>
  );
}

function Row({ icon: Icon, label, desc, children }: { icon: typeof Volume2; label: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <Icon className="size-5 shrink-0 text-primary" strokeWidth={1.7} />
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{label}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
      {children}
    </div>
  );
}
