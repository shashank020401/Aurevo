import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useAnimationControls,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { Renderer, Program, Mesh, Triangle } from "ogl";

/**
 * Aurevo loading page
 *   npm i framer-motion ogl
 *
 * Props
 * - message:  one fixed message (optional). Leave empty to cycle `messages`.
 * - messages: list of messages that rotate while loading.
 * - progress: 0-100 if you know the real progress. Leave undefined and the bar
 *             eases toward ~94% on its own until you unmount the page.
 *
 * Try it: move the mouse (the orange field bends and the mascot follows with
 * its eyes), hover the letters, click the mascot.
 */

const DEFAULT_MESSAGES = [
  "Unfolding your notes…",
  "Sharpening the pencils…",
  "Gathering the good ideas…",
  "Almost there…",
];

/* ------------------------- OGL: flowing contour field ------------------------- */

const vertex = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uProg;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  void main() {
    float asp = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(asp, 1.0) * 2.0;
    vec2 m = (uMouse - 0.5) * vec2(asp, 1.0) * 2.0;
    float t = uTime * 0.08;

    vec2 q = vec2(fbm(p * 1.2 + t), fbm(p * 1.2 - t + 4.0));
    float n = fbm(p * 1.1 + 2.2 * q + vec2(t * 0.6, -t * 0.4));

    float d = length(p - m);
    float glow = exp(-d * d * 2.2);
    n += glow * 0.12;

    // topographic contour lines that drift
    float l = abs(fract(n * 10.0 - uTime * 0.35) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.035, l);
    float soft = 1.0 - smoothstep(0.0, 0.12, l);

    vec3 orange = vec3(1.0, 0.322, 0.0);
    vec3 deep = vec3(0.62, 0.17, 0.0);
    vec3 yellow = vec3(0.992, 0.773, 0.122);
    vec3 ink = vec3(0.169, 0.078, 0.031);

    vec3 col = mix(orange, deep, smoothstep(0.35, 0.8, n) * 0.7);
    col = mix(col, yellow, line * (0.12 + 0.55 * glow + 0.25 * uProg));
    col += yellow * soft * glow * 0.12;

    // a soft pulse leaves the center as loading progresses
    float r = length(p);
    float ring = exp(-pow((r - uProg * 1.6) * 3.0, 2.0));
    col += yellow * ring * 0.10 * step(0.001, uProg);

    float vig = smoothstep(0.7, 1.9, length(p * vec2(0.8, 1.0)));
    col = mix(col, ink, vig * 0.5);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function FlowField({ pointer, progress }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;

    let renderer;
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
        alpha: false,
      });
    } catch {
      return undefined; // CSS background below is the fallback
    }
    const gl = renderer.gl;
    if (!gl) return undefined;

    const canvas = gl.canvas;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    wrap.appendChild(canvas);

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uProg: { value: 0 },
        uRes: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
      },
    });
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cur = [0.5, 0.5];
    let prog = 0;
    let raf = 0;
    const start = performance.now() - 8000;

    const draw = (now) => {
      cur[0] += (pointer.current.x - cur[0]) * 0.06;
      cur[1] += (pointer.current.y - cur[1]) * 0.06;
      prog += (progress.get() / 100 - prog) * 0.05;
      const u = program.uniforms;
      u.uTime.value = (now - start) / 1000;
      u.uProg.value = prog;
      u.uMouse.value = [cur[0], cur[1]];
      renderer.render({ scene: mesh });
    };
    const frame = (now) => {
      draw(now);
      raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const w = wrap.clientWidth || 1;
      const h = wrap.clientHeight || 1;
      renderer.setSize(w, h);
      program.uniforms.uRes.value = [w, h];
      if (reduce) draw(performance.now());
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    if (!reduce) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      if (canvas.parentNode === wrap) wrap.removeChild(canvas);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [pointer, progress]);

  return <div ref={wrapRef} className="al-field" aria-hidden="true" />;
}

/* ------------------------------ floating notes ------------------------------ */

const rand = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function FloatingNotes({ count = 16 }) {
  const notes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: rand(i, 1) * 100,
        size: 14 + rand(i, 2) * 26,
        dur: 11 + rand(i, 3) * 10,
        delay: -rand(i, 4) * 20,
        drift: (rand(i, 5) - 0.5) * 120,
        spin: (rand(i, 6) - 0.5) * 140,
        white: rand(i, 7) > 0.7,
      })),
    [count],
  );

  return (
    <div className="al-notes" aria-hidden="true">
      {notes.map((n) => (
        <motion.svg
          key={n.id}
          viewBox="0 0 40 46"
          width={n.size}
          height={n.size * 1.15}
          className="al-note"
          style={{ left: `${n.left}%` }}
          initial={{ y: "110vh", x: 0, rotate: 0, opacity: 0 }}
          animate={{
            y: "-20vh",
            x: n.drift,
            rotate: n.spin,
            opacity: [0, 0.55, 0.55, 0],
          }}
          transition={{
            duration: n.dur,
            delay: n.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <path d="M2 2 H26 L38 14 V44 H2 Z" fill={n.white ? "#fff" : "#FDC51F"} />
          <path d="M26 2 L38 14 H26 Z" fill={n.white ? "#FDC51F" : "#fff"} />
        </motion.svg>
      ))}
    </div>
  );
}

/* ------------------------------- click burst ------------------------------- */

function Burst({ onDone }) {
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + rand(i, 9);
    const dist = 110 + rand(i, 10) * 90;
    return {
      i,
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist - 30,
      rot: (rand(i, 11) - 0.5) * 540,
      size: 10 + rand(i, 12) * 14,
      white: i % 3 === 0,
    };
  });
  return (
    <div className="al-burst" aria-hidden="true">
      {sparks.map((s) => (
        <motion.svg
          key={s.i}
          viewBox="0 0 40 46"
          width={s.size}
          height={s.size * 1.15}
          className="al-spark"
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
          animate={{ x: s.x, y: s.y, scale: 1, opacity: 0, rotate: s.rot }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          onAnimationComplete={s.i === 0 ? onDone : undefined}
        >
          <path d="M2 2 H26 L38 14 V44 H2 Z" fill={s.white ? "#fff" : "#FDC51F"} />
          <path d="M26 2 L38 14 H26 Z" fill={s.white ? "#FDC51F" : "#fff"} />
        </motion.svg>
      ))}
    </div>
  );
}

/* --------------------------------- mascot --------------------------------- */

const STROKE = "#2B1408";

function Mascot({ eyeX, eyeY }) {
  const hop = {
    y: [0, 0, -34, 0, 0],
    scaleX: [1.08, 0.96, 0.97, 1, 1.08],
    scaleY: [0.9, 1.05, 1.04, 1, 0.9],
    rotate: [0, 0, -2, 0, 0],
  };
  const hopT = {
    duration: 1.2,
    times: [0, 0.15, 0.5, 0.85, 1],
    repeat: Infinity,
    ease: "easeInOut",
  };

  return (
    <svg
      className="al-mascot"
      viewBox="0 0 220 250"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <motion.ellipse
        cx="110"
        cy="232"
        rx="58"
        ry="8"
        fill="#B33700"
        animate={{ scale: [1, 1, 0.65, 1, 1], opacity: [0.35, 0.35, 0.18, 0.35, 0.35] }}
        transition={hopT}
        style={{ originX: 0.5, originY: 0.5 }}
      />

      <motion.g animate={hop} transition={hopT} style={{ originX: 0.5, originY: 1 }}>
        {/* legs */}
        {[
          { x: 82, fx: 76, delay: 0 },
          { x: 138, fx: 144, delay: 0.6 },
        ].map((l) => (
          <motion.g
            key={l.x}
            animate={{ rotate: [8, -8, 8] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: l.delay }}
            style={{ originX: 0.5, originY: 0 }}
          >
            <line x1={l.x} y1="196" x2={l.x} y2="218" stroke={STROKE} strokeWidth="7" strokeLinecap="round" />
            <ellipse cx={l.fx} cy="224" rx="14" ry="7" fill={STROKE} />
          </motion.g>
        ))}

        {/* left arm */}
        <path d="M44 140 Q18 146 14 170" fill="none" stroke={STROKE} strokeWidth="7" strokeLinecap="round" />
        {/* right arm waves */}
        <motion.g
          animate={{ rotate: [-12, 14] }}
          transition={{ duration: 0.6, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
          style={{ originX: 0, originY: 1 }}
        >
          <path d="M176 140 Q204 128 208 100" fill="none" stroke={STROKE} strokeWidth="7" strokeLinecap="round" />
          <circle cx="208" cy="96" r="8" fill="#FDC51F" stroke={STROKE} strokeWidth="4" />
        </motion.g>

        {/* body: yellow note with folded corner */}
        <path d="M40 50 H130 L180 100 V200 H40 Z" fill="#FDC51F" />
        <path d="M130 50 L180 100 H130 Z" fill="#FFFFFF" />
        <path d="M130 50 L180 100" stroke="#E9A90C" strokeWidth="2" />

        {/* eyes follow the cursor, and blink */}
        <motion.g style={{ x: eyeX, y: eyeY }}>
          <motion.g
            animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{ duration: 3.6, times: [0, 0.9, 0.95, 0.99, 1], repeat: Infinity }}
            style={{ originX: 0.5, originY: 0.5 }}
          >
            <ellipse cx="82" cy="132" rx="8" ry="11" fill={STROKE} />
            <ellipse cx="132" cy="132" rx="8" ry="11" fill={STROKE} />
            <circle cx="85" cy="128" r="3" fill="#fff" />
            <circle cx="135" cy="128" r="3" fill="#fff" />
          </motion.g>
        </motion.g>

        <ellipse cx="66" cy="156" rx="9" ry="6" fill="#FF5200" opacity="0.55" />
        <ellipse cx="148" cy="156" rx="9" ry="6" fill="#FF5200" opacity="0.55" />
        <path d="M92 156 Q107 174 122 156" fill="none" stroke={STROKE} strokeWidth="5" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}

/* ---------------------------------- page ---------------------------------- */

export default function Loading({
  message,
  messages = DEFAULT_MESSAGES,
  progress,
}) {
  const list = message ? [message] : messages;
  const done = typeof progress === "number" && progress >= 100;

  /* pointer: shared with the shader (0..1) and the mascot (-1..1) */
  const pointer = useRef({ x: 0.5, y: 0.5 });
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const eyeX = useSpring(useTransform(px, [-1, 1], [-5, 5]), { stiffness: 140, damping: 16 });
  const eyeY = useSpring(useTransform(py, [-1, 1], [-4, 4]), { stiffness: 140, damping: 16 });
  const tilt = useSpring(useTransform(px, [-1, 1], [-8, 8]), { stiffness: 90, damping: 14 });

  useEffect(() => {
    const onMove = (e) => {
      const nx = e.clientX / window.innerWidth;
      const ny = e.clientY / window.innerHeight;
      pointer.current = { x: nx, y: 1 - ny };
      px.set(nx * 2 - 1);
      py.set(ny * 2 - 1);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [px, py]);

  /* progress: real if given, otherwise eases toward ~94% */
  const pv = useMotionValue(4);
  const sp = useSpring(pv, { stiffness: 60, damping: 20 });
  const width = useMotionTemplate`${sp}%`;
  const label = useTransform(sp, (v) => `${Math.round(v)}%`);

  useEffect(() => {
    if (typeof progress === "number") {
      pv.set(Math.min(100, Math.max(0, progress)));
      return undefined;
    }
    const id = setInterval(() => {
      const c = pv.get();
      pv.set(Math.min(94, c + (94 - c) * 0.07 + 0.3));
    }, 450);
    return () => clearInterval(id);
  }, [progress, pv]);

  /* rotating messages */
  const [mi, setMi] = useState(0);
  useEffect(() => {
    if (list.length < 2 || done) return undefined;
    const id = setInterval(() => setMi((n) => (n + 1) % list.length), 2400);
    return () => clearInterval(id);
  }, [list.length, done]);
  const shown = done ? "All set!" : list[mi % list.length];

  /* click the mascot */
  const jump = useAnimationControls();
  const [bursts, setBursts] = useState([]);
  const [hint, setHint] = useState(false);
  const [clicked, setClicked] = useState(false);
  const burstId = useRef(0);

  const celebrate = () => {
    const id = ++burstId.current;
    setBursts((b) => [...b, id]);
    jump.start({
      y: [0, -70, 0],
      rotate: [0, 360, 360],
      transition: { duration: 0.8, ease: "easeOut" },
    }).then(() => jump.set({ rotate: 0 }));
  };

  useEffect(() => {
    const id = setTimeout(() => setHint(true), 3000);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (done) celebrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const letters = "Aurevo".split("");

  return (
    <MotionConfig reducedMotion="user">
      <main className="aurevo-loading" role="status" aria-live="polite">
        <style>{css}</style>

        <FlowField pointer={pointer} progress={sp} />
        <div className="al-grain" aria-hidden="true" />
        <FloatingNotes />

        <div className="al-stage">
          {/* mascot */}
          <div className="al-mascot-wrap">
            <div className="al-glow" aria-hidden="true" />

            <motion.div
              className="al-orbit"
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            >
              <svg viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="48"
                  fill="none"
                  stroke="#FDC51F"
                  strokeOpacity="0.55"
                  strokeWidth="0.7"
                  strokeDasharray="1.5 3.5"
                  strokeLinecap="round"
                />
                <circle cx="50" cy="2" r="2.6" fill="#FDC51F" />
                <circle cx="98" cy="50" r="1.8" fill="#fff" />
                <circle cx="20" cy="90" r="2.2" fill="#FDC51F" />
              </svg>
            </motion.div>

            <motion.button
              type="button"
              className="al-mascot-btn"
              aria-label="Make the mascot jump"
              animate={jump}
              style={{ rotate: tilt }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setClicked(true);
                celebrate();
              }}
            >
              <Mascot eyeX={eyeX} eyeY={eyeY} />
            </motion.button>

            {bursts.map((id) => (
              <Burst key={id} onDone={() => setBursts((b) => b.filter((x) => x !== id))} />
            ))}
          </div>

          {/* wordmark */}
          <h1 className="al-wordmark" aria-label="Aurevo">
            {letters.map((ch, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className="al-letter"
                initial={{ y: 70, opacity: 0, rotate: -14 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.3 + i * 0.07 }}
                whileHover={{ y: -12, rotate: i % 2 ? 7 : -7, scale: 1.15 }}
              >
                <motion.span
                  className="al-letter-inner"
                  animate={{ y: [0, -8, 0] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    repeatDelay: 0.5,
                    delay: 1.4 + i * 0.12,
                    ease: "easeInOut",
                  }}
                >
                  {ch}
                </motion.span>
              </motion.span>
            ))}
          </h1>

          {/* progress */}
          <div className="al-progress">
            <div
              className="al-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <motion.div className="al-fill" style={{ width }}>
                <span className="al-shine" />
              </motion.div>
            </div>

            <div className="al-meta">
              <div className="al-message-slot">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={shown}
                    className="al-message"
                    initial={{ y: 14, opacity: 0, filter: "blur(4px)" }}
                    animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                    exit={{ y: -14, opacity: 0, filter: "blur(4px)" }}
                    transition={{ duration: 0.3 }}
                  >
                    {shown}
                  </motion.p>
                </AnimatePresence>
              </div>
              <motion.span className="al-percent">{label}</motion.span>
            </div>
          </div>

          <div className="al-hint-slot" aria-hidden="true">
            <AnimatePresence>
              {hint && !clicked && (
                <motion.p
                  className="al-hint"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                >
                  Psst… give the note a click
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </MotionConfig>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Alata&display=swap');

.aurevo-loading {
  --al-orange: #FF5200;
  --al-yellow: #FDC51F;
  --al-ink: #2B1408;
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  overflow: hidden;
  background: var(--al-orange);
  color: #fff;
  font-family: "Alata", "Segoe UI", system-ui, -apple-system, sans-serif;
  box-sizing: border-box;
}
.aurevo-loading *, .aurevo-loading *::before, .aurevo-loading *::after { box-sizing: border-box; }

.aurevo-loading .al-field { position: absolute; inset: 0; z-index: 0; }
.aurevo-loading .al-grain {
  position: absolute; inset: 0; z-index: 1; pointer-events: none;
  opacity: 0.18; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}

.aurevo-loading .al-notes { position: absolute; inset: 0; z-index: 1; pointer-events: none; overflow: hidden; }
.aurevo-loading .al-note { position: absolute; top: 0; will-change: transform; }

.aurevo-loading .al-stage {
  position: relative; z-index: 2;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  width: 100%; max-width: 460px;
}

/* mascot */
.aurevo-loading .al-mascot-wrap {
  position: relative;
  width: clamp(170px, 36vw, 250px);
  display: grid; place-items: center;
}
.aurevo-loading .al-glow {
  position: absolute; width: 190%; aspect-ratio: 1; border-radius: 50%;
  background: radial-gradient(circle, rgba(253,197,31,0.55) 0%, rgba(253,197,31,0.18) 38%, transparent 68%);
  animation: al-pulse 2.4s ease-in-out infinite;
  pointer-events: none;
}
.aurevo-loading .al-orbit { position: absolute; width: 150%; aspect-ratio: 1; pointer-events: none; }
.aurevo-loading .al-orbit svg { width: 100%; height: 100%; display: block; overflow: visible; }
.aurevo-loading .al-mascot-btn {
  position: relative; width: 100%;
  padding: 0; border: 0; background: none; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  border-radius: 24px;
}
.aurevo-loading .al-mascot-btn:focus-visible { outline: 3px solid #fff; outline-offset: 6px; }
.aurevo-loading .al-mascot { width: 100%; height: auto; display: block; overflow: visible; }

.aurevo-loading .al-burst { position: absolute; left: 50%; top: 45%; width: 0; height: 0; pointer-events: none; z-index: 3; }
.aurevo-loading .al-spark { position: absolute; left: -10px; top: -10px; }

/* wordmark */
.aurevo-loading .al-wordmark {
  display: flex; justify-content: center;
  margin: 22px 0 0;
  font-size: clamp(2.75rem, 9vw, 4.5rem);
  font-weight: 700; letter-spacing: -0.02em; line-height: 1;
}
.aurevo-loading .al-letter {
  display: inline-block; cursor: default;
  text-shadow: 0 4px 0 var(--al-ink), 0 10px 22px rgba(43,20,8,0.35);
}
.aurevo-loading .al-letter-inner { display: inline-block; }
.aurevo-loading .al-letter:hover { color: var(--al-yellow); }

/* progress */
.aurevo-loading .al-progress { width: min(360px, 82vw); margin-top: 26px; }
.aurevo-loading .al-track {
  height: 18px; border-radius: 999px; overflow: hidden;
  background: rgba(43,20,8,0.4);
  border: 3px solid var(--al-ink);
  box-shadow: 0 6px 0 rgba(43,20,8,0.45);
}
.aurevo-loading .al-fill {
  position: relative; height: 100%; border-radius: 999px;
  background: var(--al-yellow);
  background-image: repeating-linear-gradient(-45deg, rgba(255,255,255,0.32) 0 10px, transparent 10px 20px);
  background-size: 28px 28px;
  animation: al-stripes 0.8s linear infinite;
  min-width: 14px;
}
.aurevo-loading .al-shine {
  position: absolute; left: 6px; right: 6px; top: 2px; height: 4px;
  border-radius: 999px; background: rgba(255,255,255,0.65);
}
.aurevo-loading .al-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  margin-top: 16px;
}
.aurevo-loading .al-message-slot { min-height: 1.6em; display: flex; align-items: center; }
.aurevo-loading .al-message { margin: 0; font-size: 1.05rem; font-weight: 600; text-align: left; text-shadow: 0 2px 0 rgba(43,20,8,0.35); }
.aurevo-loading .al-percent {
  font-size: 1.05rem; font-weight: 700; font-variant-numeric: tabular-nums;
  color: var(--al-ink); background: var(--al-yellow);
  padding: 2px 12px; border-radius: 999px;
}

.aurevo-loading .al-hint-slot { height: 28px; margin-top: 14px; }
.aurevo-loading .al-hint { margin: 0; font-size: 0.9rem; opacity: 0.9; text-shadow: 0 2px 0 rgba(43,20,8,0.35); }

@keyframes al-pulse {
  0%, 100% { transform: scale(0.92); opacity: 0.8; }
  50%      { transform: scale(1.06); opacity: 1; }
}
@keyframes al-stripes { to { background-position: 28px 0; } }

@media (prefers-reduced-motion: reduce) {
  .aurevo-loading .al-glow,
  .aurevo-loading .al-fill { animation: none; }
}
`;