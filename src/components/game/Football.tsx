import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { GAME_CONFIG } from "@/game/config";
import { playTapSound } from "@/game/sound";
import { useGame } from "@/game/state";
import { BALL_SKINS, type BallSkin } from "@/game/ballSkins";

type Pop = { id: number; x: number; y: number };
const SPARKS = 6;

export function Football() {
  const { tap, state, settings } = useGame();
  const skin = BALL_SKINS.find((item) => item.id === state.equippedBallSkin) ?? BALL_SKINS[0]!;
  const [pops, setPops] = useState<Pop[]>([]);
  const [pressed, setPressed] = useState(false);
  const idRef = useRef(0);
  const popTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = popTimers.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);
  const empty = state.energy < GAME_CONFIG.energy.costPerTap;

  const fire = (x: number, y: number) => {
    if (!tap()) return;
    playTapSound();
    if (!settings.reducedMotion && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(8);
      } catch {
        // Haptics are optional; a device/browser error must never interrupt a tap.
      }
    }
    const id = ++idRef.current;
    setPops((p) => [...p.slice(-8), { id, x, y }]);
    const timer = setTimeout(() => {
      popTimers.current.delete(timer);
      setPops((p) => p.filter((item) => item.id !== id));
    }, 900);
    popTimers.current.add(timer);
  };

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
        onPointerDown={() => setPressed(true)}
        onClick={onActivate}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        onLostPointerCapture={() => setPressed(false)}
        className="relative size-[82%] touch-manipulation select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <span className={`block size-full ${empty ? "" : "animate-ball-idle"}`}>
          <span
            className={`block size-full transition-transform duration-100 ease-out ${pressed ? "scale-[0.92]" : "scale-100"} ${empty ? "opacity-50 grayscale" : ""}`}
          >
            <span className={`block size-full ${settings.reducedMotion ? "" : "animate-ball-rotate-3d"}`}>
              <span
                key={idRef.current}
                className={`block size-full ${settings.reducedMotion ? "" : "animate-ball-impact"}`}
              >
                <BallPreview skin={skin} />
              </span>
            </span>
          </span>
        </span>
        {pops.map((p) => (
          <span
            key={p.id}
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: p.x, top: p.y }}
          >
            {!settings.reducedMotion && (
              <span
                aria-hidden
                className="animate-impact-ring absolute left-0 top-0 size-12 rounded-full border-2 border-primary/80"
              />
            )}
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

/** Reusable skin artwork for the pitch and the player's collection. */
export function BallPreview({
  skin,
  className = "size-full",
}: {
  skin: BallSkin;
  className?: string;
}) {
  return (
    <BallSvg
      base={skin.base}
      panel={skin.panel}
      accent={skin.accent}
      pattern={skin.pattern}
      className={className}
    />
  );
}

function BallSvg({
  base,
  panel,
  accent,
  pattern,
  className,
}: {
  base: string;
  panel: string;
  accent: string;
  pattern: BallSkin["pattern"];
  className: string;
}) {
  const uid = useId().replace(/:/g, "");
  const leatherId = `leather-${uid}`;
  const panelId = `panel-${uid}`;
  const shadeId = `shade-${uid}`;
  const rimId = `rim-${uid}`;
  const clipId = `ball-clip-${uid}`;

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
      className={`size-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)] ${className}`}
      aria-hidden
    >
      <defs>
        <radialGradient id={leatherId} cx="36%" cy="28%" r="78%">
          <stop offset="0%" stopColor={base} />
          <stop offset="48%" stopColor={base} />
          <stop offset="100%" stopColor={panel} />
        </radialGradient>
        <radialGradient id={panelId} cx="36%" cy="28%" r="82%">
          <stop offset="0%" stopColor={accent} stopOpacity=".96" />
          <stop offset="38%" stopColor={panel} />
          <stop offset="100%" stopColor={panel} />
        </radialGradient>
        <radialGradient id={shadeId} cx="34%" cy="27%" r="82%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".66" />
          <stop offset="22%" stopColor="#fff" stopOpacity=".12" />
          <stop offset="58%" stopColor="#000" stopOpacity=".08" />
          <stop offset="82%" stopColor="#000" stopOpacity=".28" />
          <stop offset="100%" stopColor="#000" stopOpacity=".72" />
        </radialGradient>
        <linearGradient id={rimId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor={accent} stopOpacity=".95" />
          <stop offset="42%" stopColor={accent} stopOpacity=".08" />
          <stop offset="100%" stopColor="#fff" stopOpacity=".45" />
        </linearGradient>
        <clipPath id={clipId}>
          <circle cx="100" cy="100" r="92" />
        </clipPath>
      </defs>

      <circle cx="100" cy="100" r="92" fill={`url(#${leatherId})`} />
      <g clipPath={`url(#${clipId})`}>
        {pattern === "classic" && (
          <g
            fill={`url(#${panelId})`}
            stroke="#17191E"
            strokeOpacity=".52"
            strokeWidth="1.4"
            strokeLinejoin="round"
          >
            <polygon points={pent(100, 100, 26)} />
            {outer.map((o, i) => (
              <polygon key={i} points={pent(o.x, o.y, 24, o.rot)} />
            ))}
            <path
              d="M100 74 L100 44 M123 92 L154 82 M118 121 L138 151 M82 121 L62 151 M77 92 L46 82"
              fill="none"
              stroke={accent}
              strokeOpacity=".55"
              strokeWidth="2"
            />
          </g>
        )}
        {pattern === "aurora" && (
          <g fill="none" strokeLinecap="round">
            <path
              d="M-10 120 C28 38 93 18 158 48 S220 106 205 132"
              stroke={accent}
              strokeWidth="13"
              strokeOpacity=".9"
            />
            <path
              d="M-12 153 C42 80 95 67 149 88 S206 140 213 166"
              stroke="#E7FFF9"
              strokeWidth="5"
              strokeOpacity=".72"
            />
            <path
              d="M25 12 C70 62 88 111 126 151 S174 195 198 205"
              stroke={accent}
              strokeWidth="8"
              strokeOpacity=".72"
            />
            <circle cx="100" cy="100" r="57" stroke="#E7FFF9" strokeWidth="2" strokeOpacity=".55" />
            <circle cx="100" cy="100" r="72" stroke={panel} strokeWidth="3" strokeOpacity=".72" />
          </g>
        )}
        {pattern === "storm" && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M20 6 L78 66 L56 91 L111 130 L91 159 L177 208"
              stroke={accent}
              strokeWidth="15"
            />
            <path d="M160 -4 L118 54 L139 82 L91 119" stroke="#FFE8D7" strokeWidth="7" />
            <path
              d="M-8 102 L42 115 L24 144 L80 174"
              stroke={base}
              strokeWidth="8"
              strokeOpacity=".82"
            />
            <path
              d="M46 8 L68 38 M124 150 L155 177"
              stroke="#fff"
              strokeWidth="3"
              strokeOpacity=".65"
            />
          </g>
        )}
        {pattern === "eclipse" && (
          <g fill="none" strokeLinecap="round">
            <ellipse
              cx="100"
              cy="100"
              rx="78"
              ry="28"
              transform="rotate(-34 100 100)"
              stroke={accent}
              strokeWidth="8"
              strokeOpacity=".95"
            />
            <ellipse
              cx="100"
              cy="100"
              rx="58"
              ry="19"
              transform="rotate(42 100 100)"
              stroke="#F8EFFF"
              strokeWidth="4"
              strokeOpacity=".76"
            />
            <circle cx="100" cy="100" r="42" stroke={accent} strokeWidth="9" strokeOpacity=".9" />
            <circle
              cx="137"
              cy="61"
              r="18"
              fill={accent}
              fillOpacity=".85"
              stroke={panel}
              strokeWidth="5"
            />
            <circle cx="61" cy="143" r="9" fill="#fff" fillOpacity=".7" />
          </g>
        )}
      </g>

      <circle cx="100" cy="100" r="92" fill={`url(#${shadeId})`} />
      <circle cx="100" cy="100" r="91" fill="none" stroke={`url(#${rimId})`} strokeWidth="2.8" />
      <circle
        cx="100"
        cy="100"
        r="87"
        fill="none"
        stroke="#fff"
        strokeOpacity=".09"
        strokeWidth="1"
      />
      <ellipse
        className="animate-ball-gloss"
        cx="68"
        cy="55"
        rx="25"
        ry="13"
        fill="#fff"
        opacity=".34"
        transform="rotate(-30 68 55)"
      />
      <ellipse
        cx="137"
        cy="143"
        rx="35"
        ry="17"
        fill="#000"
        opacity=".08"
        transform="rotate(-32 137 143)"
      />
    </svg>
  );
}
