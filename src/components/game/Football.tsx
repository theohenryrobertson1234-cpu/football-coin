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
        disabled={empty}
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
            <span
              className={`block size-full ${settings.reducedMotion ? "" : "animate-ball-impact"}`}
            >
              <BallPreview skin={skin} animate={!settings.reducedMotion} />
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
  animate = true,
}: {
  skin: BallSkin;
  className?: string;
  animate?: boolean;
}) {
  return (
    <Ball3D
      base={skin.base}
      panel={skin.panel}
      accent={skin.accent}
      pattern={skin.pattern}
      className={className}
      animate={animate}
    />
  );
}

function Ball3D({
  base,
  panel,
  accent,
  pattern,
  className,
  animate,
}: {
  base: string;
  panel: string;
  accent: string;
  pattern: BallSkin["pattern"];
  className: string;
  animate: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vertexSource = `
      attribute vec3 aPosition;
      attribute vec2 aUv;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main() {
        float a = uTime * 0.58;
        float ca = cos(a), sa = sin(a);
        vec3 p = vec3(aPosition.x * ca - aPosition.z * sa, aPosition.y, aPosition.x * sa + aPosition.z * ca);
        float tilt = -0.18;
        float ct = cos(tilt), st = sin(tilt);
        p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
        float perspective = 2.65 / (2.65 - p.z);
        gl_Position = vec4(p.xy * perspective * 0.91, p.z * 0.28, 1.0);
        vUv = aUv;
        vNormal = normalize(vec3(p.x, p.y, p.z));
        vPosition = p;
      }`;

    const fragmentSource = `
      precision mediump float;
      uniform vec3 uBase;
      uniform vec3 uPanel;
      uniform vec3 uAccent;
      uniform float uPattern;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main() {
        float longitude = vUv.x * 6.2831853;
        float latitude = (vUv.y - 0.5) * 6.2831853;
        float panelWave = longitude * 5.0 + sin(latitude) * 0.48;
        float panelSeam = 1.0 - smoothstep(0.018, 0.052, abs(sin(panelWave)));
        float crossSeam = 1.0 - smoothstep(0.018, 0.05, abs(sin(vUv.y * 12.56637 + cos(longitude * 5.0) * 0.18)));
        float panelIndex = mod(floor((longitude / 6.2831853) * 5.0 + 0.5), 5.0);
        float alternatePanel = step(3.5, mod(panelIndex + floor(vUv.y * 4.0), 5.0));
        vec3 panelTone = mix(uPanel, uAccent, 0.18 + 0.12 * uPattern);
        vec3 leather = mix(uBase, panelTone, alternatePanel * 0.88);
        float velocityMark = 1.0 - smoothstep(0.02, 0.085, abs(fract(vUv.x * 5.0 + vUv.y * 0.68) - 0.5));
        float flameMark = 1.0 - smoothstep(0.02, 0.09, abs(fract(vUv.x * 5.0 - vUv.y * 0.52) - 0.5));
        float eclipseMark = 1.0 - smoothstep(0.02, 0.09, abs(sin(longitude * 2.5 + sin(latitude * 1.5) * 0.55)));
        float styleMark = mix(velocityMark, flameMark, step(1.5, uPattern));
        styleMark = mix(styleMark, eclipseMark, step(2.5, uPattern));
        styleMark *= step(0.5, uPattern);
        leather = mix(leather, uAccent, styleMark * 0.32);
        leather = mix(leather, uPanel * 0.55, max(panelSeam, crossSeam) * 0.9);

        vec3 n = normalize(vNormal);
        vec3 lightDir = normalize(vec3(-0.48, 0.72, 0.92));
        float diffuse = max(dot(n, lightDir), 0.0);
        vec3 viewDir = vec3(0.0, 0.0, 1.0);
        vec3 halfDir = normalize(lightDir + viewDir);
        float specular = pow(max(dot(n, halfDir), 0.0), 34.0);
        float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 2.2);
          leather *= 0.42 + diffuse * 0.68;
        leather += vec3(0.10, 0.09, 0.07) * specular;
        leather += uAccent * (0.08 * rim);
        gl_FragColor = vec4(leather, 1.0);
      }`;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, vertexSource);
    const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const rings = 24,
      segments = 36;
    for (let y = 0; y <= rings; y++) {
      const v = y / rings;
      const phi = v * Math.PI;
      for (let x = 0; x <= segments; x++) {
        const u = x / segments;
        const theta = u * Math.PI * 2;
        positions.push(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta),
        );
        uvs.push(u, v);
      }
    }
    for (let y = 0; y < rings; y++) {
      for (let x = 0; x < segments; x++) {
        const i = y * (segments + 1) + x;
        indices.push(i, i + 1, i + segments + 1, i + 1, i + segments + 2, i + segments + 1);
      }
    }

    const positionBuffer = gl.createBuffer();
    const uvBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    if (!positionBuffer || !uvBuffer || !indexBuffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    const positionLocation = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    const uvLocation = gl.getAttribLocation(program, "aUv");
    gl.enableVertexAttribArray(uvLocation);
    gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const colour = (hex: string) => {
      const value = Number.parseInt(hex.replace("#", ""), 16);
      return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
    };
    const setColour = (name: string, value: string) => {
      const location = gl.getUniformLocation(program, name);
      if (location) gl.uniform3fv(location, colour(value));
    };
    setColour("uBase", base);
    setColour("uPanel", panel);
    setColour("uAccent", accent);
    const patternLocation = gl.getUniformLocation(program, "uPattern");
    if (patternLocation)
      gl.uniform1f(patternLocation, ["classic", "aurora", "storm", "eclipse"].indexOf(pattern));
    const timeLocation = gl.getUniformLocation(program, "uTime");
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);
    canvas.width = 320;
    canvas.height = 320;
    gl.viewport(0, 0, canvas.width, canvas.height);

    let frame = 0;
    let last = -1000;
    let running = true;
    let inView = true;
    const draw = (now: number) => {
      if (!running || !inView || document.visibilityState !== "visible") return;
      if (now - last >= 40) {
        last = now;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (timeLocation) gl.uniform1f(timeLocation, now / 1000);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
      if (animate) frame = requestAnimationFrame(draw);
    };
    const start = () => {
      if (animate && inView && document.visibilityState === "visible" && !frame) {
        frame = requestAnimationFrame(draw);
      }
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    const visibilityChange = () => {
      if (document.visibilityState === "visible") start();
      else stop();
    };
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) start();
              else stop();
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(canvas);
    document.addEventListener("visibilitychange", visibilityChange);
    if (animate) start();
    else draw(1000);
    return () => {
      running = false;
      stop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", visibilityChange);
      gl.deleteBuffer(positionBuffer);
      gl.deleteBuffer(uvBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [base, panel, accent, pattern, animate]);

  return (
    <span className={`relative block ${className}`}>
      <BallSvg
        base={base}
        panel={panel}
        accent={accent}
        pattern={pattern}
        className="absolute inset-0 size-full"
      />
      <canvas
        ref={canvasRef}
        className="relative z-10 block size-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.62)]"
        aria-hidden
      />
    </span>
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
  const shadeId = `shade-${uid}`;
  const rimId = `rim-${uid}`;
  const clipId = `ball-clip-${uid}`;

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
        {/* Traditional stitched football panels: a central pentagon surrounded by curved hexagonal sections. */}
        <g stroke={panel} strokeWidth="2.4" strokeLinejoin="round">
          <path
            d="M100 25 L128 38 L143 65 L132 91 L104 101 L77 88 L66 61 L78 36 Z"
            fill={accent}
            fillOpacity=".82"
          />
          <path
            d="M100 25 L128 38 L143 65 L132 91 L104 101 L77 88 L66 61 L78 36 Z"
            fill="none"
            stroke="#fff"
            strokeOpacity=".24"
            strokeWidth="1"
          />
          <path d="M-8 24 Q42 9 78 36 L66 61 L28 72 L-8 56 Z" fill={base} />
          <path d="M128 38 Q164 17 210 35 L208 83 L171 94 L143 65 Z" fill={panel} />
          <path d="M-10 56 L28 72 L37 112 L12 145 L-12 132 Z" fill={panel} />
          <path d="M28 72 L66 61 L77 88 L64 126 L37 112 Z" fill={base} />
          <path d="M143 65 L171 94 L164 132 L132 151 L118 122 L132 91 Z" fill={base} />
          <path d="M171 94 L208 83 L212 145 L181 164 L164 132 Z" fill={accent} fillOpacity=".68" />
          <path
            d="M37 112 L64 126 L78 164 L52 196 L12 174 L12 145 Z"
            fill={accent}
            fillOpacity=".62"
          />
          <path d="M64 126 L104 101 L118 122 L132 151 L112 184 L78 164 Z" fill={panel} />
          <path d="M132 151 L164 132 L181 164 L161 202 L112 184 Z" fill={base} />
        </g>
        {/* Fine seams and embossed panel grain make the finish read as stitched match-ball leather. */}
        <g fill="none" stroke="#101114" strokeOpacity=".72" strokeWidth="2.2" strokeLinecap="round">
          <path d="M78 36 Q45 31 28 72 M66 61 Q51 86 37 112 M77 88 Q72 112 64 126 M104 101 Q93 145 78 164 M132 91 Q146 111 164 132 M143 65 Q158 76 171 94 M118 122 Q125 139 132 151 M28 72 Q14 102 12 145 M164 132 Q175 150 181 164" />
        </g>
        <g fill="none" stroke={accent} strokeOpacity=".42" strokeWidth="1">
          <path d="M78 36 Q45 31 28 72 M66 61 Q51 86 37 112 M77 88 Q72 112 64 126 M104 101 Q93 145 78 164 M132 91 Q146 111 164 132 M143 65 Q158 76 171 94 M118 122 Q125 139 132 151" />
        </g>
        {pattern === "aurora" && (
          <g fill="none" stroke={accent} strokeLinecap="round" strokeWidth="7" opacity=".9">
            <path d="M-12 122 C28 80 46 170 92 121 S154 67 214 104" />
            <path
              d="M-8 145 C32 103 55 191 101 143 S162 91 211 126"
              stroke="#fff"
              strokeWidth="2.5"
              opacity=".85"
            />
          </g>
        )}
        {pattern === "storm" && (
          <g fill={accent} opacity=".9">
            <path d="M18 14 L76 36 L54 76 L91 91 L34 82 L51 51 Z" />
            <path d="M144 104 L188 88 L166 128 L194 144 L139 151 L158 126 Z" />
            <path d="M62 152 L99 133 L86 166 L113 180 L66 178 L79 161 Z" opacity=".72" />
          </g>
        )}
        {pattern === "eclipse" && (
          <g fill="none" stroke={accent} strokeWidth="5" opacity=".78">
            <ellipse cx="100" cy="100" rx="78" ry="31" transform="rotate(-38 100 100)" />
            <ellipse
              cx="100"
              cy="100"
              rx="60"
              ry="22"
              transform="rotate(-38 100 100)"
              stroke="#fff"
              strokeWidth="2"
              opacity=".7"
            />
          </g>
        )}
        <g fill="#fff" opacity=".09">
          {Array.from({ length: 24 }, (_, i) => (
            <circle key={i} cx={24 + ((i * 37) % 154)} cy={20 + ((i * 53) % 158)} r=".8" />
          ))}
        </g>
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
