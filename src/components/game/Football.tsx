import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { GAME_CONFIG } from "@/game/config";
import { playTapSound } from "@/game/sound";
import { useGame } from "@/game/state";
import { BALL_SKINS } from "@/game/ballSkins";

type Pop = { id: number; x: number; y: number };
const SPARKS = 6;

export function Football() {
  const { tap, state, settings } = useGame();
  const skin = BALL_SKINS.find((item) => item.id === state.equippedBallSkin) ?? BALL_SKINS[0]!;
  const [pops, setPops] = useState<Pop[]>([]);
  const [pressed, setPressed] = useState(false);
  const idRef = useRef(0);
  const empty = state.energy < GAME_CONFIG.energy.costPerTap;

  const fire = (x: number, y: number) => {
    if (!tap()) return;
    if (settings.sound) playTapSound();
    if (navigator.vibrate) navigator.vibrate(8);
    const id = ++idRef.current;
    setPops((p) => [...p.slice(-8), { id, x, y }]);
    setTimeout(() => setPops((p) => p.filter((i) => i.id !== id)), 900);
  };

  const onPointerDown = () => setPressed(true);
  const onActivate = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX > 0 ? e.clientX - r.left : r.width / 2;
    const y = e.clientY > 0 ? e.clientY - r.top : r.height / 2;
    fire(x, y);
  };

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[300px] items-center justify-center">
      <div aria-hidden className="absolute inset-[12%] rounded-full bg-primary/10 blur-3xl" />
      <div
        aria-hidden
        className="animate-shadow-idle absolute bottom-[4%] h-5 w-1/2 rounded-full bg-background blur-md"
      />
      <button
        type="button"
        aria-label={
          empty ? "Out of energy" : `Tap the football to earn ${GAME_CONFIG.rewards.fcPerTap} FC`
        }
        aria-disabled={empty}
        onPointerDown={onPointerDown}
        onClick={onActivate}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        className="relative size-[82%] touch-manipulation select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <span className={`block size-full ${empty ? "" : "animate-ball-idle"}`}>
          <span
            className={`block size-full transition-transform duration-100 ease-out ${pressed ? "scale-[0.92]" : "scale-100"} ${empty ? "opacity-50 grayscale" : ""}`}
          >
            <BallSvg base={skin.base} panel={skin.panel} accent={skin.accent} />
          </span>
        </span>
        {pops.map((p) => (
          <span
            key={p.id}
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: p.x, top: p.y }}
          >
            <span className="animate-float-up font-display text-gold absolute left-0 top-0 text-2xl font-bold">
              +{GAME_CONFIG.rewards.fcPerTap}
            </span>
            {!settings.reducedMotion &&
              Array.from({ length: SPARKS }).map((_, i) => {
                const a = (i / SPARKS) * Math.PI * 2;
                return (
                  <span
                    key={i}
                    className="animate-spark absolute size-1.5 rounded-full bg-accent"
                    style={{
                      ["--dx" as string]: `${Math.cos(a) * 34}px`,
                      ["--dy" as string]: `${Math.sin(a) * 34}px`,
                    }}
                  />
                );
              })}
          </span>
        ))}
      </button>
    </div>
  );
}

/** Original stylised football: panel pattern + spherical shading. No external assets. */
function BallSvg({ base, panel, accent }: { base: string; panel: string; accent: string }) {
  // pentagon helper
  const pent = (cx: number, cy: number, r: number, rot = -90) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = ((rot + i * 72) * Math.PI) / 180;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    }).join(" ");
  const outer = Array.from({ length: 5 }, (_, i) => {
    const a = ((-90 + 36 + i * 72) * Math.PI) / 180;
    return { x: 100 + 78 * Math.cos(a), y: 100 + 78 * Math.sin(a), rot: -90 + 36 + i * 72 + 180 };
  });
  return (
    <svg
      viewBox="0 0 200 200"
      className="size-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)]"
      aria-hidden
    >
      <defs>
        <radialGradient id="leather" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={base} />
          <stop offset="55%" stopColor={base} />
          <stop offset="100%" stopColor={panel} />
        </radialGradient>
        <radialGradient id="panel" cx="38%" cy="32%" r="80%">
          <stop offset="0%" stopColor={panel} />
          <stop offset="100%" stopColor={panel} />
        </radialGradient>
        <radialGradient id="shade" cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".55" />
          <stop offset="30%" stopColor="#fff" stopOpacity="0" />
          <stop offset="75%" stopColor="#000" stopOpacity=".15" />
          <stop offset="100%" stopColor="#000" stopOpacity=".65" />
        </radialGradient>
        <linearGradient id="rim" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor={accent} stopOpacity=".9" />
          <stop offset="40%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
        <clipPath id="ball">
          <circle cx="100" cy="100" r="92" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="92" fill="url(#leather)" />
      <g
        clipPath="url(#ball)"
        stroke="#1B1C20"
        strokeOpacity=".35"
        strokeWidth="1.2"
        strokeLinejoin="round"
      >
        <polygon points={pent(100, 100, 26)} fill="url(#panel)" />
        {outer.map((o, i) => (
          <polygon key={i} points={pent(o.x, o.y, 24, o.rot)} fill="url(#panel)" />
        ))}
      </g>
      <circle cx="100" cy="100" r="92" fill="url(#shade)" />
      <circle cx="100" cy="100" r="91" fill="none" stroke="url(#rim)" strokeWidth="2.5" />
      <ellipse
        cx="70"
        cy="58"
        rx="22"
        ry="12"
        fill="#fff"
        opacity=".35"
        transform="rotate(-30 70 58)"
      />
    </svg>
  );
}
