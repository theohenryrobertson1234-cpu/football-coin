import { memo, useEffect, useId, useRef, type MouseEvent } from "react";
import { GAME_CONFIG } from "@/game/config";
import { playTapSound } from "@/game/sound";
import { useEnergy, useFootballGame } from "@/game/state";
import { BALL_SKINS, type BallSkin } from "@/game/ballSkins";

const SPARKS = 6;

export const Football = memo(function Football() {
  const { tap, settings, equippedBallSkin } = useFootballGame();
  const energy = useEnergy();
  const skin = BALL_SKINS.find((item) => item.id === equippedBallSkin) ?? BALL_SKINS[0]!;
  const empty = energy < GAME_CONFIG.energy.costPerTap;
  const popLayerRef = useRef<HTMLDivElement>(null);
  const popTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = popTimers.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      popLayerRef.current?.replaceChildren();
    };
  }, []);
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
    // Short-lived feedback is created outside React state so each tap does not
    // schedule another Football component render.
    const layer = popLayerRef.current;
    if (!layer) return;
    while (layer.childElementCount >= 8) {
      const oldest = layer.firstElementChild;
      if (!oldest) break;
      const oldTimer = Number(oldest.getAttribute("data-pop-timer"));
      if (oldTimer) {
        window.clearTimeout(oldTimer);
        popTimers.current.delete(oldTimer);
      }
      oldest.remove();
    }
    const pop = document.createElement("span");
    pop.className = "pointer-events-none absolute";
    pop.setAttribute("aria-hidden", "true");
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    if (!settings.reducedMotion) {
      const ring = document.createElement("span");
      ring.className = "animate-impact-ring absolute left-0 top-0 size-12 rounded-full border-2 border-primary/80";
      ring.setAttribute("aria-hidden", "true");
      pop.appendChild(ring);
    }
    const reward = document.createElement("span");
    reward.className = `${settings.reducedMotion ? "" : "animate-float-up"} font-display text-gold absolute left-0 top-0 text-2xl font-bold`;
    reward.textContent = `+${GAME_CONFIG.rewards.fcPerTap}`;
    pop.appendChild(reward);
    if (!settings.reducedMotion) {
      for (let i = 0; i < SPARKS; i++) {
        const angle = (i / SPARKS) * Math.PI * 2;
        const spark = document.createElement("span");
        spark.className = "animate-spark absolute size-1.5 rounded-full bg-accent";
        spark.style.setProperty("--dx", `${Math.cos(angle) * 34}px`);
        spark.style.setProperty("--dy", `${Math.sin(angle) * 34}px`);
        spark.setAttribute("aria-hidden", "true");
        pop.appendChild(spark);
      }
    }
    layer.appendChild(pop);
    const timer = window.setTimeout(() => {
      popTimers.current.delete(timer);
      pop.remove();
    }, 900);
    pop.setAttribute("data-pop-timer", String(timer));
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
        className={`${settings.reducedMotion ? "" : "animate-shadow-idle"} absolute bottom-[4%] h-5 w-1/2 rounded-full bg-background blur-md`}
      />
      <button
        type="button"
        aria-label={empty ? "Out of energy" : "Tap the football"}
        aria-disabled={empty}
        disabled={empty}
        onClick={onActivate}
        className="relative size-[82%] touch-manipulation select-none rounded-full outline-none transition-transform duration-100 ease-out active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <span className={`block size-full ${empty || settings.reducedMotion ? "" : "animate-ball-idle"}`}>
          <span
            className={`block size-full ${empty ? "opacity-50 grayscale" : ""}`}
          >
            <span
              className={`block size-full ${settings.reducedMotion ? "" : "animate-ball-impact"}`}
            >
              <MemoBallPreview skin={skin} animate={!settings.reducedMotion} />
            </span>
          </span>
        </span>
        <div ref={popLayerRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-visible" />
      </button>
    </div>
  );
});

/** Reusable skin artwork for the pitch and the player's collection. */
export function BallPreview({
  skin,
  className = "size-full",
  animate = true,
  staticMode = false,
}: {
  skin: BallSkin;
  className?: string;
  animate?: boolean;
  staticMode?: boolean;
}) {
  return (
    <Ball3D
      base={skin.base}
      panel={skin.panel}
      accent={skin.accent}
      pattern={skin.pattern}
      className={className}
      animate={animate}
      staticMode={staticMode}
    />
  );
}

const MemoBallPreview = memo(BallPreview);

function Ball3D({
  base,
  panel,
  accent,
  pattern,
  className,
  animate,
  staticMode,
}: {
  base: string;
  panel: string;
  accent: string;
  pattern: BallSkin["pattern"];
  className: string;
  animate: boolean;
  staticMode: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (staticMode) return;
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
        // Each catalogue skin has its own panel geometry, not just a colour swap.
        float waveA = sin(longitude * 2.0 + sin(latitude * 2.7) * 0.92);
        float waveB = sin(longitude * 3.0 - sin(latitude * 2.1) * 0.62 + 1.25);
        float seamA = 0.0;
        float seamB = 0.0;
        float panelFill = 0.0;
        float accentBand = 0.0;
        float secondaryBand = 0.0;
        if (uPattern < 0.5) {
          panelFill = smoothstep(-0.2, 0.35, waveA + 0.2 * cos(latitude * 3.0));
          seamA = 1.0 - smoothstep(0.025, 0.075, abs(waveA));
          seamB = 1.0 - smoothstep(0.03, 0.085, abs(waveB));
          accentBand = 1.0 - smoothstep(0.04, 0.15, abs(sin(longitude * 2.0 + sin(latitude * 2.0))));
        } else if (uPattern < 1.5) {
          float prism = sin(longitude * 4.0 + latitude * 1.6);
          panelFill = step(0.12, prism);
          accentBand = 1.0 - smoothstep(0.04, 0.13, abs(sin(longitude * 4.0 - latitude * 1.3)));
          seamA = 1.0 - smoothstep(0.02, 0.06, abs(prism));
        } else if (uPattern < 2.5) {
          float flame = sin(longitude * 3.0 + sin(latitude * 5.0) * 1.8);
          panelFill = smoothstep(-0.15, 0.3, flame);
          accentBand = 1.0 - smoothstep(0.03, 0.12, abs(sin(longitude * 5.0 + latitude * 2.0)));
          seamA = 1.0 - smoothstep(0.02, 0.07, abs(flame));
        } else if (uPattern < 3.5) {
          float orbit = sin(longitude * 1.2 + latitude * 2.8);
          panelFill = smoothstep(-0.3, 0.25, orbit);
          accentBand = 1.0 - smoothstep(0.035, 0.12, abs(sin(longitude * 1.4 + latitude * 3.0)));
          seamA = 1.0 - smoothstep(0.02, 0.065, abs(orbit));
        } else if (uPattern < 4.5) {
          float shard = sin(longitude * 5.0 + latitude * 2.0) * cos(latitude * 3.0);
          panelFill = step(0.18, shard);
          accentBand = 1.0 - smoothstep(0.035, 0.13, abs(sin(longitude * 5.0 - latitude * 1.7)));
          seamA = 1.0 - smoothstep(0.02, 0.06, abs(shard));
        } else if (uPattern < 5.5) {
          float crown = cos(longitude * 6.0) * cos(latitude * 2.0);
          panelFill = smoothstep(-0.05, 0.35, crown);
          accentBand = 1.0 - smoothstep(0.04, 0.15, abs(sin(longitude * 6.0)));
          seamA = 1.0 - smoothstep(0.02, 0.07, abs(crown));
        } else if (uPattern < 6.5) {
          float chevron = sin(longitude * 3.0 + abs(sin(latitude * 2.0)) * 2.0);
          panelFill = step(0.0, chevron);
          accentBand = 1.0 - smoothstep(0.04, 0.14, abs(sin(longitude * 3.0 - abs(sin(latitude * 2.0)) * 2.0)));
          seamA = 1.0 - smoothstep(0.02, 0.06, abs(chevron));
        } else if (uPattern < 7.5) {
          float solar = sin(longitude * 2.0) * cos(latitude * 4.0);
          panelFill = smoothstep(-0.1, 0.45, solar);
          accentBand = 1.0 - smoothstep(0.035, 0.12, abs(sin(longitude * 2.0 + latitude * 0.6)));
          seamA = 1.0 - smoothstep(0.02, 0.07, abs(solar));
        } else if (uPattern < 8.5) {
          float carbon = sin(longitude * 12.0) * sin(latitude * 12.0);
          panelFill = step(0.0, carbon);
          accentBand = 1.0 - smoothstep(0.025, 0.08, abs(sin(longitude * 12.0)));
          secondaryBand = 1.0 - smoothstep(0.025, 0.08, abs(sin(latitude * 12.0)));
          seamA = 1.0 - smoothstep(0.02, 0.06, abs(carbon));
        } else {
          float tempest = sin(longitude * 1.8 + sin(latitude * 4.0) * 1.8);
          panelFill = smoothstep(-0.2, 0.25, tempest);
          accentBand = 1.0 - smoothstep(0.035, 0.13, abs(sin(longitude * 1.8 + sin(latitude * 4.0) * 2.0)));
          seamA = 1.0 - smoothstep(0.02, 0.07, abs(tempest));
        }
        vec3 leather = mix(uBase, uPanel, panelFill * 0.82);
        leather = mix(leather, uAccent, accentBand * 0.9);
        leather = mix(leather, uBase, secondaryBand * 0.2);
        leather = mix(leather, uPanel * 0.42, max(seamA, seamB) * 0.92);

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
      gl.uniform1f(patternLocation, ["continental", "prism", "inferno", "orbit", "glacier", "royal", "emerald", "solar", "carbon", "tempest"].indexOf(pattern));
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
      // A queued frame has fired; clear its handle before any early return.
      // Otherwise a hidden-tab frame can leave a stale handle and block restart.
      frame = 0;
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
  }, [base, panel, accent, pattern, animate, staticMode]);

  return (
    <span className={`relative block ${className}`}>
      <MemoBallSvg
        base={base}
        panel={panel}
        accent={accent}
        pattern={pattern}
        className="absolute inset-0 size-full"
      />
      {!staticMode && (
        <canvas
          ref={canvasRef}
          className="relative z-10 block size-full"
          aria-hidden
        />
      )}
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
      className={`size-full ${className}`}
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
        {/* Original flowing multi-panel match-ball artwork with embossed curved seams. */}
        <g stroke={panel} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M-18 38 C18 3 55 15 83 43 C112 72 151 76 218 24 L218 62 C165 116 126 107 91 79 C54 49 24 51 -18 91 Z"
            fill={panel}
          />
          <path
            d="M-18 115 C25 76 57 88 88 116 C119 145 157 153 218 102 L218 143 C165 191 120 177 82 151 C47 126 21 130 -18 164 Z"
            fill={accent}
          />
          <path
            d="M18 10 C49 1 73 20 96 44 C120 69 148 75 181 57 C157 92 120 101 87 77 C59 57 42 37 18 10 Z"
            fill={base}
          />
          <path
            d="M22 175 C57 145 80 147 106 168 C132 188 158 190 184 174 L171 211 L30 211 Z"
            fill={panel}
          />
          <path
            d="M-10 76 C22 53 48 58 70 78 M91 101 C121 128 151 132 190 105 M-5 151 C29 119 53 123 78 142 M115 162 C143 181 169 179 197 160"
            fill="none"
            stroke="#fff"
            strokeOpacity=".72"
            strokeWidth="2"
          />
        </g>
        <g fill="none" stroke={accent} strokeOpacity=".72" strokeWidth="1.4">
          <path d="M-18 38 C18 3 55 15 83 43 C112 72 151 76 218 24" />
          <path d="M-18 115 C25 76 57 88 88 116 C119 145 157 153 218 102" />
        </g>
        {pattern === "prism" && (
          <g fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="5" opacity=".92">
            <path d="M-12 99 C32 61 61 75 92 103 S155 142 214 91" />
            <path
              d="M-8 111 C35 75 62 89 95 116 S158 154 211 105"
              stroke={accent}
              strokeWidth="2.5"
            />
          </g>
        )}
        {pattern === "inferno" && (
          <g fill={accent} opacity=".92">
            <path d="M18 17 L72 37 L45 70 L93 91 L29 82 L50 51 Z" />
            <path d="M143 106 L190 87 L164 126 L201 145 L136 150 L160 124 Z" />
            <path d="M62 151 L104 132 L86 168 L120 184 L64 178 L79 159 Z" opacity=".78" />
          </g>
        )}
        {pattern === "orbit" && (
          <g fill="none" stroke={accent} strokeWidth="6" opacity=".9">
            <path d="M-12 143 C34 68 83 43 131 56 S186 102 215 43" />
            <path d="M-7 158 C39 83 86 60 133 72 S185 117 210 59" stroke="#fff" strokeWidth="2.4" />
          </g>
        )}
        {pattern === "continental" && (
          <g stroke={accent} strokeWidth="3" fill="none" opacity=".96">
            <path d="M100 20 L130 39 L137 73 L112 94 L78 82 L66 49 Z" />
            <path d="M28 112 L57 93 L82 108 L78 140 L48 158 L20 140 Z" />
            <path d="M132 116 L160 96 L187 113 L181 148 L151 166 L126 148 Z" />
            <path d="M100 20 L112 94 M28 112 L78 140 M132 116 L181 148" />
          </g>
        )}
        {pattern === "glacier" && (
          <g fill="none" strokeLinecap="round">
            <path d="M-8 38 L42 74 L70 48 L106 94 L145 57 L211 21" stroke="#fff" strokeWidth="8" opacity=".9" />
            <path d="M-5 53 L45 89 L73 63 L109 109 L148 72 L214 36" stroke={accent} strokeWidth="3.5" />
            <path d="M18 170 L64 130 L91 153 L132 111 L182 147" stroke={accent} strokeWidth="5" />
          </g>
        )}
        {pattern === "royal" && (
          <g fill="none" stroke={accent} strokeWidth="4" strokeLinejoin="round">
            <path d="M100 27 L118 57 L151 47 L145 82 L175 101 L145 120 L151 154 L118 144 L100 174 L82 144 L49 154 L55 120 L25 101 L55 82 L49 47 L82 57 Z" />
            <circle cx="100" cy="101" r="29" stroke="#fff" strokeWidth="2.5" />
          </g>
        )}
        {pattern === "emerald" && (
          <g fill={accent} opacity=".94">
            <path d="M-8 32 L45 50 L68 91 L31 105 Z" />
            <path d="M208 40 L156 58 L135 99 L174 111 Z" />
            <path d="M-4 160 L51 137 L78 158 L40 194 Z" />
            <path d="M205 168 L151 137 L125 160 L164 198 Z" />
            <path d="M91 65 L111 65 L126 100 L111 135 L91 135 L76 100 Z" fill="none" stroke="#fff" strokeWidth="3" />
          </g>
        )}
        {pattern === "solar" && (
          <g fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round">
            <circle cx="100" cy="100" r="35" />
            <circle cx="100" cy="100" r="49" strokeWidth="2" opacity=".7" />
            {Array.from({ length: 12 }, (_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              const x1 = 100 + Math.cos(angle) * 57;
              const y1 = 100 + Math.sin(angle) * 57;
              const x2 = 100 + Math.cos(angle) * 82;
              const y2 = 100 + Math.sin(angle) * 82;
              return <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} />;
            })}
          </g>
        )}
        {pattern === "carbon" && (
          <g fill="none" stroke={accent} strokeWidth="2.2" opacity=".92">
            <path d="M-10 35 L210 165 M-10 65 L210 195 M-10 5 L180 120 M20 -5 L210 110 M-10 95 L150 195" />
            <path d="M-10 165 L210 35 M-10 135 L180 25 M20 205 L210 75" stroke="#fff" strokeWidth="1.2" opacity=".7" />
          </g>
        )}
        {pattern === "tempest" && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-5 90 C30 30 70 30 95 84 C120 138 164 144 210 76" stroke={accent} strokeWidth="12" opacity=".9" />
            <path d="M-5 105 C30 45 70 45 95 99 C120 153 164 159 210 91" stroke="#fff" strokeWidth="3" />
            <path d="M-5 120 C30 60 70 60 95 114 C120 168 164 174 210 106" stroke={accent} strokeWidth="2.5" />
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

// The vector fallback is unchanged across ordinary energy/tap updates; memoizing it
// avoids rebuilding its gradients and decorative paths on every game-state render.
const MemoBallSvg = memo(BallSvg);

