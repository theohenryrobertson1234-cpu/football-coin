import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function DemoBadge({ children = "Demo" }: { children?: ReactNode }) {
  return (
    <span className="rounded-full border border-primary/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
      {children}
    </span>
  );
}

export function Meter({
  value,
  className = "bg-gold",
  label,
}: {
  value: number;
  className?: string;
  label: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className={`gold-meter transition-[width] duration-300 ${className === "bg-ep" ? "ep-meter" : ""}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="mb-5 pt-2">
      <div className="mb-2 h-px w-16 bg-gradient-to-r from-primary via-accent to-transparent shadow-[0_0_10px_var(--gold-line)]" />
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </header>
  );
}

export function ComingSoon({
  icon: Icon,
  title,
  body,
  items,
  note,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  items: { icon: LucideIcon; label: string; desc: string }[];
  note: string;
}) {
  return (
    <div className="space-y-4">
      <section className="gold-card rounded-2xl p-6 text-center">
        <div className="gold-icon mx-auto flex size-16 items-center justify-center rounded-2xl">
          <Icon className="size-7 text-primary" strokeWidth={1.6} />
        </div>
        <h2 className="font-display mt-4 text-xl font-semibold uppercase tracking-wide">{title}</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">{body}</p>
        <div className="mt-3">
          <DemoBadge>Coming soon</DemoBadge>
        </div>
      </section>
      <ul className="space-y-2">
        {items.map(({ icon: I, label, desc }) => (
          <li key={label} className="gold-card flex items-center gap-3 rounded-xl p-3.5 opacity-90">
            <I className="size-5 shrink-0 text-primary" strokeWidth={1.7} />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{label}</p>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="px-2 text-center text-[11px] leading-relaxed text-muted-foreground">{note}</p>
    </div>
  );
}
