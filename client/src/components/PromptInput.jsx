import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { Renderer, Program, Mesh, Triangle } from "ogl";
import {
  ArrowUpIcon,
  Building2Icon,
  BriefcaseIcon,
  CalendarCheckIcon,
  FileIcon,
  FileTextIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  LayoutTemplateIcon,
  Loader2Icon,
  MegaphoneIcon,
  MicIcon,
  PaperclipIcon,
  PenLineIcon,
  ShoppingBagIcon,
  SparklesIcon,
  SquareIcon,
  UploadCloudIcon,
  UserIcon,
  XIcon,
} from "lucide-react";

/**
 * PromptInput v3 (black & white, 3D)
 *   npm i framer-motion ogl lucide-react
 *
 * Same props, behaviour and exports as before (default PromptInput and the
 * named CategoryMarquee): typing, Enter to send, voice input, file attach and
 * drag & drop, character ring, idea chips, both variants ("default" and
 * "glass").
 *
 * New in v3
 * - The box is a 3D slab with real thickness. It tilts toward the cursor and
 *   lifts; while you type it flattens so the text stays easy to read.
 * - Its layers sit at different depths (toolbar, mic, send), so they shift
 *   against the slab as it tilts.
 * - Send is a pressable white key with a pulse ring and a burst on submit.
 * - Idea chips and category pills are 3D keys that flip in, lift on hover
 *   and press down on click. The category rows lie on a tilted plane.
 */

const IDEAS = [
  "A landing page for my coffee shop",
  "A portfolio for a travel photographer",
  "A dashboard for my startup metrics",
  "A booking site for a yoga studio",
];

const CHIPS = [
  { label: "Landing page", icon: LayoutTemplateIcon, text: "A landing page for my coffee shop" },
  { label: "Portfolio", icon: BriefcaseIcon, text: "A portfolio for a travel photographer" },
  { label: "Dashboard", icon: LayoutDashboardIcon, text: "A dashboard for my startup metrics" },
  { label: "Booking site", icon: CalendarCheckIcon, text: "A booking site for a yoga studio" },
  { label: "Online store", icon: ShoppingBagIcon, text: "An online store for handmade candles" },
  { label: "Blog", icon: PenLineIcon, text: "A blog about street food around the world" },
  { label: "Course site", icon: GraduationCapIcon, text: "A course website for learning guitar" },
];

const MAX_CHARS = 600;

const formatSize = (b) =>
  b < 1024
    ? `${b} B`
    : b < 1048576
      ? `${(b / 1024).toFixed(0)} KB`
      : `${(b / 1048576).toFixed(1)} MB`;

/* ---------------------------- OGL: glass shader ---------------------------- */

const vertex = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uFocus;
  uniform float uPulse;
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
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    float asp = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(asp, 1.0) * 2.0;
    vec2 m = (uMouse - 0.5) * vec2(asp, 1.0) * 2.0;
    float t = uTime * 0.12;

    float n = fbm(p * 1.4 + vec2(t, -t * 0.6) + 1.8 * fbm(p * 1.1 - t));
    float lines = abs(sin((n * 6.0 + p.x * 1.2 - t * 2.0) * 3.14159));
    float line = 1.0 - smoothstep(0.0, 0.12, lines);
    float haze = pow(n, 2.4);
    float d = length(p - m);
    float glow = exp(-d * d * 5.0);

    float a = haze * mix(0.05, 0.14, uFocus)
            + line * mix(0.03, 0.14, uFocus) * (0.4 + 0.6 * haze)
            + glow * mix(0.05, 0.16, uFocus)
            + uPulse * (0.10 * haze + 0.08 * glow);
    a = clamp(a, 0.0, 0.5);

    gl_FragColor = vec4(vec3(a), a);
  }
`;

function GlassShader({ stateRef }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let renderer;
    try {
      renderer = new Renderer({ dpr: 1, alpha: true, premultipliedAlpha: true });
    } catch {
      return undefined;
    }
    const gl = renderer.gl;
    if (!gl) return undefined;

    const canvas = gl.canvas;
    canvas.style.cssText = "position:absolute;inset:0;pointer-events:none";
    wrap.appendChild(canvas);

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uFocus: { value: 0 },
        uPulse: { value: 0 },
        uRes: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
      },
    });
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

    const resize = () => {
      const w = wrap.clientWidth || 1;
      const h = wrap.clientHeight || 1;
      renderer.setSize(w, h);
      program.uniforms.uRes.value = [w, h];
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const target = [0.5, 0.5];
    const cur = [0.5, 0.5];
    const host = wrap.parentElement;
    const onMove = (e) => {
      const r = wrap.getBoundingClientRect();
      target[0] = (e.clientX - r.left) / r.width;
      target[1] = 1 - (e.clientY - r.top) / r.height;
    };
    host.addEventListener("pointermove", onMove);

    let focus = 0;
    let pulse = 0;
    let raf = 0;
    const start = performance.now() - 15000;

    const frame = (now) => {
      const s = stateRef.current;
      focus += (s.focus - focus) * 0.08;
      if (s.pulse > pulse) pulse = s.pulse;
      s.pulse = 0;
      pulse *= 0.93;
      cur[0] += (target[0] - cur[0]) * 0.08;
      cur[1] += (target[1] - cur[1]) * 0.08;

      const u = program.uniforms;
      u.uTime.value = (now - start) / 1000;
      u.uFocus.value = focus;
      u.uPulse.value = pulse;
      u.uMouse.value = [cur[0], cur[1]];
      renderer.render({ scene: mesh });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      if (canvas.parentNode === wrap) wrap.removeChild(canvas);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [stateRef]);

  // the shader lives at the edges; the writing area in the middle stays clean
  return (
    <div
      ref={wrapRef}
      className="pointer-events-none absolute inset-0 z-0"
      style={{
        WebkitMaskImage: "linear-gradient(180deg, transparent 8%, rgba(0,0,0,.35) 45%, #000 100%)",
        maskImage: "linear-gradient(180deg, transparent 8%, rgba(0,0,0,.35) 45%, #000 100%)",
      }}
      aria-hidden="true"
    />
  );
}

/* ------------------------------ helpers ------------------------------ */

function useCycle(len, ms, on) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on || len < 2) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % len), ms);
    return () => clearInterval(id);
  }, [len, ms, on]);
  return i;
}

/** cursor spotlight + hover state */
function useSpotlight(color) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 28 });
  const sy = useSpring(y, { stiffness: 220, damping: 28 });
  const opacity = useSpring(0, { stiffness: 100, damping: 20 });
  const [hovered, setHovered] = useState(false);
  const background = useMotionTemplate`radial-gradient(260px circle at ${sx}px ${sy}px, ${color}, transparent 70%)`;

  const pos = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  return {
    hovered,
    style: { background, opacity },
    handlers: {
      onMouseEnter: (e) => {
        const [px, py] = pos(e);
        sx.jump(px);
        sy.jump(py);
        opacity.set(1);
        setHovered(true);
      },
      onMouseMove: (e) => {
        const [px, py] = pos(e);
        x.set(px);
        y.set(py);
      },
      onMouseLeave: () => {
        opacity.set(0);
        setHovered(false);
      },
    },
  };
}

/** a light that circles the border (border-only via mask) */
function Beam({ level, rgb, radius = "rounded-2xl", width = 1.5 }) {
  return (
    <motion.div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 ${radius}`}
      style={{
        padding: width,
        WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        WebkitMaskComposite: "xor",
        mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        maskComposite: "exclude",
      }}
      animate={{ opacity: level }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className="absolute aspect-square w-[220%]"
        style={{
          left: "50%",
          top: "50%",
          x: "-50%",
          y: "-50%",
          background: `conic-gradient(from 0deg, transparent 0%, transparent 60%, rgba(${rgb},.95) 88%, transparent 100%)`,
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}

function AnimatedPlaceholder({ text, className }) {
  return (
    <div className={`pointer-events-none absolute overflow-hidden ${className}`} aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text}
          className="block truncate"
          initial={{ y: 16, opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -16, opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.3 }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/** circular character counter */
function CharRing({ count, dark }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const ratio = Math.min(count / MAX_CHARS, 1);
  const warn = ratio > 0.9;
  return (
    <motion.svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      className={dark ? "text-white" : "text-zinc-900"}
      aria-label={`${count} of ${MAX_CHARS} characters`}
    >
      <circle cx="12" cy="12" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2" />
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={warn ? 3 : 2}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - ratio)}
        transform="rotate(-90 12 12)"
        style={{ transition: "stroke-dashoffset .2s ease" }}
      />
    </motion.svg>
  );
}

/** live waveform shown while listening */
function Wave() {
  return (
    <span className="flex h-4 items-center gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] origin-center rounded-full bg-current"
          style={{ height: "100%" }}
          animate={{ scaleY: [0.25, 1, 0.4, 0.8, 0.25] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

/** magnetic send key: pulse ring when ready, burst ring on submit, floats above the slab */
function SendButton({ dark, size, iconSize, loading, disabled, burst, onClick }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 300, damping: 18 });
  const sy = useSpring(my, { stiffness: 300, damping: 18 });
  const ready = !disabled;
  const pulse = dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)";
  const rest = dark ? "rgba(255,255,255,0)" : "rgba(0,0,0,0)";
  const edge = dark ? "#a1a1aa" : "#52525b";

  const onMove = (e) => {
    if (!ready) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - (r.left + r.width / 2)) * 0.35);
    my.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Generate website"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ x: sx, y: sy, z: 26, width: size, height: size }}
      whileHover={ready ? { scale: 1.12 } : undefined}
      whileTap={ready ? { scale: 0.88 } : undefined}
      animate={{
        boxShadow: ready
          ? [`0 4px 0 0 ${edge}, 0 0 0 0 ${pulse}`, `0 4px 0 0 ${edge}, 0 0 0 10px ${rest}`]
          : `0 4px 0 0 ${edge}, 0 0 0 0 ${rest}`,
        opacity: ready ? 1 : 0.35,
      }}
      transition={{
        boxShadow: ready ? { duration: 1.8, repeat: Infinity, ease: "easeOut" } : { duration: 0.2 },
        opacity: { duration: 0.2 },
        scale: { type: "spring", stiffness: 400, damping: 18 },
      }}
      className={`relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-not-allowed ${
        dark ? "bg-white text-black" : "bg-zinc-950 text-white"
      }`}
    >
      <AnimatePresence>
        {burst > 0 && (
          <motion.span
            key={burst}
            className={`pointer-events-none absolute inset-0 rounded-full border-2 ${
              dark ? "border-white" : "border-zinc-900"
            }`}
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{ scale: 3.2, opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>
      {loading ? (
        <Loader2Icon size={iconSize} className="animate-spin" />
      ) : (
        <motion.span className="grid place-items-center" whileHover={{ y: [0, -3, 0], transition: { duration: 0.5 } }}>
          <ArrowUpIcon size={iconSize} strokeWidth={2.4} />
        </motion.span>
      )}
    </motion.button>
  );
}

/** 3D key chip: flips in, lifts on hover, presses down on click */
const shine = {
  rest: { x: "-130%" },
  hover: { x: "260%", transition: { duration: 0.75, ease: "easeInOut" } },
};

function IdeaChip({ icon: Icon, label, onClick, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, rotateX: -70, y: 12 }}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      transition={{ delay: 0.06 * index, type: "spring", stiffness: 160, damping: 16 }}
      style={{ transformPerspective: 700 }}
      className="relative z-10"
    >
      <motion.button
        type="button"
        onClick={onClick}
        initial="rest"
        whileHover="hover"
        whileTap={{ y: 4, scale: 0.97 }}
        variants={{ rest: { y: 0 }, hover: { y: -4, scale: 1.06 } }}
        animate={{ y: [0, -2.5, 0] }}
        transition={{
          y: { delay: 0.4 + 0.15 * index, duration: 3.2, repeat: Infinity, ease: "easeInOut" },
          default: { type: "spring", stiffness: 380, damping: 20 },
        }}
        className="group relative inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-full border border-white/40 bg-[#0a0a0a] py-2 pl-2 pr-4 text-[15px] font-semibold text-white shadow-[0_0_0_5px_#050505,0_9px_0_0_#3f3f46,0_8px_24px_-8px_rgba(255,255,255,0.35)] transition-colors duration-200 hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        {/* light sweep on hover */}
        <motion.span
          variants={shine}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-zinc-400/50 to-transparent"
        />

        {/* icon badge: flips colors and tilts on hover */}
        <motion.span
          variants={{ rest: { rotate: 0, scale: 1 }, hover: { rotate: [0, -14, 10, 0], scale: 1.15 } }}
          transition={{ duration: 0.5 }}
          className="relative grid size-9 shrink-0 place-items-center rounded-full bg-white text-black transition-colors duration-200 group-hover:bg-black group-hover:text-white"
        >
          <Icon size={16} strokeWidth={2.2} />
        </motion.span>

        <span className="relative whitespace-nowrap">{label}</span>
      </motion.button>
    </motion.div>
  );
}

/* ------------------- scrolling category pills (marquee) ------------------- */
/**
 * Drop-in replacement for the two scrolling rows of pills on your page:
 *   import PromptInput, { CategoryMarquee } from "./PromptInput";
 *   <CategoryMarquee onPick={(text) => ...} />
 * Solid black 3D keys with a thick white border, a halo that wipes out the
 * background, icons, pause on hover, soft fade at both edges. The rows lie on
 * a tilted plane.
 */

const ROW_A = [
  { label: "Business Website", icon: Building2Icon },
  { label: "Marketing Website", icon: MegaphoneIcon },
  { label: "Educational Website", icon: GraduationCapIcon },
  { label: "Portfolio Website", icon: BriefcaseIcon },
  { label: "Personal Website", icon: UserIcon },
];

const ROW_B = [
  { label: "Resume Website", icon: FileTextIcon },
  { label: "Landing Page", icon: LayoutTemplateIcon },
  { label: "Blog", icon: PenLineIcon },
  { label: "E-commerce Website", icon: ShoppingBagIcon },
  { label: "Booking Website", icon: CalendarCheckIcon },
];

function Pill({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full border-2 border-white bg-black py-2 pl-2 pr-5 text-[15px] font-bold text-white shadow-[0_0_0_6px_#000,0_10px_0_0_#3f3f46,0_0_24px_rgba(255,255,255,0.25)] transition-all duration-200 hover:-translate-y-1 hover:scale-105 hover:bg-white hover:text-black active:translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-black transition-all duration-200 group-hover:rotate-12 group-hover:bg-black group-hover:text-white">
        <Icon size={17} strokeWidth={2.4} />
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

function MarqueeRow({ items, reverse = false, seconds = 40, onPick }) {
  const group = (suffix) => (
    <div key={suffix} className="flex shrink-0 items-center gap-4 pr-4" aria-hidden={suffix === "b" ? "true" : undefined}>
      {items.map((it) => (
        <Pill
          key={it.label}
          icon={it.icon}
          label={it.label}
          onClick={() => onPick?.(`Build me a ${it.label.toLowerCase()}`)}
        />
      ))}
    </div>
  );
  const fade = "linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)";
  return (
    <div className="overflow-hidden py-5" style={{ WebkitMaskImage: fade, maskImage: fade }}>
      <div
        className="flex w-max hover:[animation-play-state:paused] motion-reduce:[animation:none]"
        style={{
          animationName: "pi-marquee",
          animationDuration: `${seconds}s`,
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDirection: reverse ? "reverse" : "normal",
        }}
      >
        {group("a")}
        {group("b")}
      </div>
    </div>
  );
}

export function CategoryMarquee({ onPick, className = "" }) {
  return (
    <div className={`relative z-10 w-full ${className}`} style={{ perspective: 900 }}>
      <style>{`@keyframes pi-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
      <div style={{ transform: "rotateX(12deg)", transformOrigin: "50% 0%" }}>
        <MarqueeRow items={ROW_A} seconds={38} onPick={onPick} />
        <MarqueeRow items={ROW_B} seconds={44} reverse onPick={onPick} />
      </div>
    </div>
  );
}

/* -------------------------------- Component -------------------------------- */

const PromptInput = ({
  onSubmit,
  loading = false,
  placeholder = "Describe the website you want to build...",
  large = false,
  autoFocus = false,
  variant = "default",
  suggestions,
  onMicClick,
}) => {
  const [value, setValue] = useState("");
  const [file, setFile] = useState(null);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [listening, setListening] = useState(false);
  const [burst, setBurst] = useState(0);

  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const recRef = useRef(null);
  const fileId = useId();
  const stateRef = useRef({ focus: 0, pulse: 0 });

  const dark = variant === "glass";
  const ideas = suggestions ?? (dark ? [placeholder, ...IDEAS] : null);
  const idx = useCycle(ideas?.length ?? 0, 3000, !value && !loading);
  const spot = useSpotlight(dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.04)");

  /* 3D tilt: follows the cursor, flattens while you type */
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 22 });
  const sry = useSpring(ry, { stiffness: 200, damping: 22 });

  useEffect(() => {
    if (autoFocus && textareaRef.current) textareaRef.current.focus();
  }, [autoFocus]);

  /* auto-grow */
  const minH = dark ? 120 : large ? 92 : 28;
  const maxH = 220;
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, minH), maxH)}px`;
  }, [value, minH]);

  /* voice input */
  const toggleMic = useCallback(() => {
    onMicClick?.();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) text += e.results[i][0].transcript;
      }
      if (text) {
        setValue((v) => `${v ? `${v} ` : ""}${text.trim()}`.slice(0, MAX_CHARS));
        stateRef.current.pulse = 1;
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    recRef.current = rec;
    setListening(true);
  }, [listening, onMicClick]);

  useEffect(() => () => recRef.current?.abort?.(), []);

  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || loading) return;
    recRef.current?.stop();
    setBurst((n) => n + 1);
    onSubmit(trimmed, file);
    setValue("");
    clearFile();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const onChange = (e) => {
    setValue(e.target.value.slice(0, MAX_CHARS));
    stateRef.current.pulse = 1;
  };
  const onFocus = () => {
    setFocused(true);
    stateRef.current.focus = 1;
    rx.set(0);
    ry.set(0);
  };
  const onBlur = () => {
    setFocused(false);
    stateRef.current.focus = 0;
  };

  const fillIdea = (text) => {
    setValue(text);
    stateRef.current.pulse = 1;
    textareaRef.current?.focus();
  };

  /* tilt handlers, composed with the spotlight handlers */
  const handleMove = (e) => {
    spot.handlers.onMouseMove(e);
    if (focused || dragging) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 7);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 9);
  };
  const handleLeave = (e) => {
    spot.handlers.onMouseLeave(e);
    rx.set(0);
    ry.set(0);
  };

  /* drag & drop */
  const onDragOver = (e) => {
    e.preventDefault();
    if (!dragging) setDragging(true);
  };
  const onDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
  };
  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  };

  const beamLevel = loading ? 1 : focused ? 1 : spot.hovered ? 0.35 : 0;
  const canSubmit = !!value.trim() && !loading;
  const textSize = large || dark ? "text-base" : "text-sm";

  /* slab thickness + glow, by state */
  const slab = dark ? "#18181b" : "#d4d4d8";
  const glow = (a) => (dark ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`);
  const boxShadow = focused
    ? `0 8px 0 0 ${slab}, 0 30px 70px -25px ${glow(dark ? 0.35 : 0.35)}`
    : spot.hovered
      ? `0 8px 0 0 ${slab}, 0 24px 50px -24px ${glow(dark ? 0.22 : 0.25)}`
      : `0 8px 0 0 ${slab}, 0 0 0 0 ${glow(0)}`;

  /* tone classes */
  const T = dark
    ? {
        surface: "bg-[#050505] ring-1 ring-white/15",
        text: "text-white caret-white selection:bg-white selection:text-black",
        placeholder: "text-white/45",
        divider: "border-white/10",
        icon: "text-white/65 hover:bg-white/10 hover:text-white",
        file: "border-white/20 bg-white/10 text-white",
        fileX: "bg-white/20 hover:bg-white hover:text-black",
        hint: "text-white/40",
        listen: "bg-white text-black",
        bar: "bg-white",
      }
    : {
        surface: "bg-white border border-zinc-200 shadow-sm",
        text: "text-zinc-900 caret-zinc-900",
        placeholder: "text-zinc-400",
        divider: "border-zinc-200",
        icon: "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
        file: "border-zinc-200 bg-zinc-50 text-zinc-800",
        fileX: "bg-zinc-200 hover:bg-zinc-900 hover:text-white",
        hint: "text-zinc-400",
        listen: "bg-zinc-900 text-white",
        bar: "bg-zinc-900",
      };

  return (
    <MotionConfig reducedMotion="user">
      {/* relative z-10 keeps the whole prompt above the page's background */}
      <div className={`relative z-10 w-full ${dark ? "mt-6 max-w-[52.5rem]" : ""}`}>
        <motion.form
          onSubmit={handleSubmit}
          onMouseEnter={spot.handlers.onMouseEnter}
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          initial={{ opacity: 0, y: 20 }}
          animate={{
            opacity: 1,
            y: spot.hovered && !focused ? -3 : 0,
            scale: focused ? 1.01 : 1,
            boxShadow,
          }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }}
          transformTemplate={(_, generated) => (generated === "none" ? "none" : `perspective(1100px) ${generated}`)}
          className="relative w-full rounded-2xl"
        >
          {/* plate: surface, shader, spotlight and loading bar (clipped to the rounded corners) */}
          <div className={`absolute inset-0 overflow-hidden rounded-2xl ${T.surface}`}>
            {dark && <GlassShader stateRef={stateRef} />}
            <motion.div className="pointer-events-none absolute inset-0 z-[1]" style={spot.style} />

            {/* loading shimmer bar */}
            <AnimatePresence>
              {loading && (
                <motion.div
                  key="bar"
                  className="absolute inset-x-0 top-0 z-30 h-[2px] overflow-hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.span
                    className={`absolute inset-y-0 w-1/3 ${T.bar}`}
                    animate={{ x: ["-100%", "300%"] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* drop overlay */}
          <AnimatePresence>
            {dragging && (
              <motion.div
                key="drop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`absolute inset-2 z-40 grid place-items-center rounded-xl border-2 border-dashed ${
                  dark ? "border-white/60 bg-black/90 text-white" : "border-zinc-400 bg-white/95 text-zinc-900"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <motion.span animate={{ y: [0, -5, 0] }} transition={{ duration: 0.9, repeat: Infinity }}>
                    <UploadCloudIcon size={20} />
                  </motion.span>
                  Drop a file to attach
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* content layers */}
          <div className={`relative z-10 ${large ? "p-1" : ""}`} style={{ transformStyle: "preserve-3d" }}>
            {/* writing area */}
            <div className={`relative px-4 pt-4 ${large ? "px-5 pt-5" : ""}`}>
              <textarea
                ref={textareaRef}
                value={value}
                onChange={onChange}
                onKeyDown={handleKeyDown}
                onFocus={onFocus}
                onBlur={onBlur}
                aria-label={placeholder}
                placeholder={ideas ? "" : placeholder}
                disabled={loading}
                rows={1}
                maxLength={MAX_CHARS}
                className={`block w-full resize-none overflow-y-auto border-none bg-transparent outline-none ${
                  dark ? "placeholder:text-white/45" : "placeholder:text-zinc-400"
                } ${T.text} ${textSize}`}
                style={{ minHeight: minH, maxHeight: maxH }}
              />
              {ideas && !value && (
                <AnimatedPlaceholder
                  text={ideas[idx]}
                  className={`left-4 right-4 top-4 ${T.placeholder} ${textSize} ${
                    large ? "left-5 right-5 top-5" : ""
                  }`}
                />
              )}
            </div>

            {/* file chip */}
            <AnimatePresence initial={false}>
              {file && (
                <motion.div
                  key="file"
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden px-4"
                >
                  <div
                    className={`mb-1 mt-2 inline-flex max-w-full items-center gap-2 rounded-lg border py-1.5 pl-2.5 pr-1.5 text-xs ${T.file}`}
                  >
                    <FileIcon size={14} className="shrink-0" />
                    <span className="max-w-[200px] truncate font-medium">{file.name}</span>
                    <span className="shrink-0 opacity-60">{formatSize(file.size)}</span>
                    <motion.button
                      type="button"
                      aria-label="Remove file"
                      whileHover={{ rotate: 90, scale: 1.15 }}
                      whileTap={{ scale: 0.8 }}
                      onClick={clearFile}
                      className={`grid size-4 shrink-0 cursor-pointer place-items-center rounded-full ${T.fileX}`}
                    >
                      <XIcon size={10} />
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* toolbar: floats above the slab */}
            <div
              className={`mt-2 flex items-center justify-between gap-2 border-t px-3 py-2.5 ${T.divider}`}
              style={{ transform: "translateZ(16px)", transformStyle: "preserve-3d" }}
            >
              <div className="flex min-w-0 items-center gap-1">
                <motion.label
                  htmlFor={fileId}
                  aria-label="Attach a file"
                  whileHover={{ scale: 1.1, rotate: -8 }}
                  whileTap={{ scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 350, damping: 16 }}
                  className={`flex cursor-pointer items-center justify-center rounded-lg p-2 transition-colors ${T.icon}`}
                >
                  <input ref={fileRef} type="file" id={fileId} hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                  <PaperclipIcon size={17} />
                </motion.label>

                <AnimatePresence initial={false}>
                  {(focused || dark) && !listening && (
                    <motion.span
                      key="hint"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      className={`hidden truncate pl-1 text-[11px] sm:block ${T.hint}`}
                    >
                      Enter to send, Shift+Enter for a new line
                    </motion.span>
                  )}
                  {listening && (
                    <motion.span
                      key="listening"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      className={`flex items-center gap-2 pl-1 text-xs font-medium ${
                        dark ? "text-white" : "text-zinc-900"
                      }`}
                    >
                      <Wave /> Listening...
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2" style={{ transformStyle: "preserve-3d" }}>
                <AnimatePresence initial={false}>
                  {value.length > 0 && <CharRing key="ring" count={value.length} dark={dark} />}
                </AnimatePresence>

                <motion.button
                  type="button"
                  aria-label={listening ? "Stop voice input" : "Voice input"}
                  aria-pressed={listening}
                  onClick={toggleMic}
                  disabled={loading}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.85 }}
                  className={`relative grid cursor-pointer place-items-center rounded-full p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    listening ? T.listen : T.icon
                  }`}
                >
                  {listening && (
                    <motion.span
                      className={`absolute inset-0 rounded-full border ${
                        dark ? "border-white/60" : "border-zinc-900/50"
                      }`}
                      animate={{ scale: [1, 1.9], opacity: [0.7, 0] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                    />
                  )}
                  {listening ? <SquareIcon size={15} /> : <MicIcon size={17} />}
                </motion.button>

                <SendButton
                  dark={dark}
                  size={large ? 38 : 34}
                  iconSize={18}
                  loading={loading}
                  disabled={!canSubmit}
                  burst={burst}
                  onClick={() => handleSubmit()}
                />
              </div>
            </div>
          </div>

          <Beam level={beamLevel} rgb={dark ? "255,255,255" : "0,0,0"} />
        </motion.form>

        {/* idea chips: 3D keys, click to fill */}
        <AnimatePresence initial={false}>
          {dark && !value && !loading && (
            <motion.div
              key="chips"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              // overflow-hidden is safe: the padding below leaves room for the halo and key edge
              className="relative z-10 overflow-hidden"
            >
              <div className="flex items-center justify-center gap-1.5 pt-5 text-xs font-medium text-white/75">
                <SparklesIcon size={13} />
                Not sure where to start? Pick one.
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-4 px-2 pb-6 pt-3">
                {CHIPS.map((c, i) => (
                  <IdeaChip key={c.label} icon={c.icon} label={c.label} index={i} onClick={() => fillIdea(c.text)} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default PromptInput;