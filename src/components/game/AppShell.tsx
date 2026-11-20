import { Link, useLocation } from "@tanstack/react-router";
import { Home, Users, CalendarDays, Trophy, Share2, UserRound, Zap } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { playGameSound } from "@/game/sound";
import { useGame } from "@/game/state";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/squad", label: "Squad", icon: Users },
  { to: "/boosters", label: "Boosters", icon: Zap },
  { to: "/matches", label: "Matches", icon: CalendarDays },
  { to: "/compete", label: "Compete", icon: Trophy },
  { to: "/referrals", label: "Referrals", icon: Share2 },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { settings } = useGame();
  const isIntro = pathname === "/welcome" || pathname === "/onboarding";

  const handleUiSound = (event: MouseEvent<HTMLDivElement>) => {
    if (!settings.sound) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>(
      "button, a[href], [role='button'], [data-game-sound]",
    );
    if (!control || control.matches(":disabled, [aria-disabled='true']")) return;
    // The pitch has its own success-gated touch sound; don't double-play it here.
    if (control.getAttribute("aria-label")?.startsWith("Tap the football")) return;
    const requested = control.dataset["gameSound"];
    if (requested === "off") return;
    if (requested === "reward" || requested === "warning" || requested === "confirm") {
      playGameSound(requested);
    } else {
      playGameSound(control.tagName === "A" ? "navigate" : "tap");
    }
  };

  return (
    <div
      className="gold-world mx-auto flex min-h-dvh w-full max-w-md flex-col"
      onClickCapture={handleUiSound}
    >
      <main
        key={pathname}
        className={`animate-page-in flex-1 px-4 ${isIntro ? "pb-5 pt-[max(env(safe-area-inset-top),1rem)]" : "pb-28 pt-[max(env(safe-area-inset-top),0.75rem)]"}`}
      >
        {children}
      </main>
      {!isIntro && (
        <nav
          aria-label="Primary"
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
        >
          <ul className="gold-nav grid grid-cols-7 rounded-2xl px-1 py-1.5">
            {NAV.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  activeOptions={{ exact: true }}
                  className="group flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[9px] font-semibold text-muted-foreground transition-colors data-[status=active]:text-primary"
                >
                  <Icon
                    className="size-5 transition-transform group-data-[status=active]:-translate-y-0.5"
                    strokeWidth={1.8}
                  />
                  <span>{label}</span>
                  <span className="h-0.5 w-4 rounded-full bg-transparent group-data-[status=active]:bg-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
