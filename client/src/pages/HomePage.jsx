import React, { forwardRef, useEffect, useRef } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  animate,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Renderer, Program, Mesh, Triangle } from "ogl";
import { useNavigate } from "react-router-dom";
import {
  ArrowRightIcon,
  ClockIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import moment from "moment";
import { useAppContext } from "../context/AppContext";
import PromptInput from "../components/PromptInput";
import { homeTags } from "../assets/assets";

/**
 * Aurevo – animated HomePage (black & white)
 *   npm i framer-motion ogl lucide-react moment
 *
 * - OGL: full-screen halftone dot field that flows, bends around the cursor
 *   and sends a ripple out wherever you click
 * - Framer Motion: char-by-char hero headline (every letter reacts to hover),
 *   floating wireframe cards with 3D tilt, mouse parallax, animated nav,
 *   hover-everything tags and project rows
 */

/* ------------------------------ OGL background ------------------------------ */

const vertex = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform vec3 uRipple;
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
    float t = uTime * 0.1;

    float d = length(p - m);

    // click ripple
    vec2 rc = (uRipple.xy - 0.5) * vec2(asp, 1.0) * 2.0;
    float age = uTime - uRipple.z;
    float ring = exp(-pow((length(p - rc) - age * 1.6) * 7.0, 2.0)) * exp(-age * 1.1);

    // the cursor pushes the grid away
    vec2 q = p + normalize(p - m + 1e-4) * 0.10 * exp(-d * d * 4.0);

    // halftone dots: each cell reads a flowing noise field
    float density = 30.0;
    vec2 g = q * density;
    vec2 cell = fract(g) - 0.5;
    vec2 id = floor(g);
    float n = fbm(id / density * 1.6 + vec2(t, -t * 0.7));

    float glow = exp(-d * d * 5.0);
    float r = clamp(0.06 + 0.34 * pow(n, 1.8) + 0.28 * glow + 0.45 * ring, 0.0, 0.62);
    float dotv = 1.0 - smoothstep(r - 0.07, r, length(cell));
    float bright = clamp(0.25 + 0.75 * n + 0.6 * glow + ring, 0.0, 1.0);

    float a = dotv * bright;
    gl_FragColor = vec4(vec3(a), a);                       // premultiplied white
  }
`;

function HeroShader() {
  const wrapRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;

    let renderer;
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
        alpha: true,
        premultipliedAlpha: true,
      });
    } catch {
      return undefined;
    }
    const gl = renderer.gl;
    if (!gl) return undefined;

    const canvas = gl.canvas;
    canvas.style.cssText =
      "position:absolute;inset:0;opacity:0;transition:opacity 1.2s ease";
    wrap.appendChild(canvas);

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uRes: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
        uRipple: { value: [0.5, 0.55, 0.4] }, // a welcome ripple from the middle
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

    const host = wrap.parentElement;
    const target = [0.5, 0.5];
    const cur = [0.5, 0.5];
    const start = performance.now();
    const toUv = (e) => {
      const r = wrap.getBoundingClientRect();
      return [
        (e.clientX - r.left) / r.width,
        1 - (e.clientY - r.top) / r.height,
      ];
    };
    const onMove = (e) => {
      const [x, y] = toUv(e);
      target[0] = x;
      target[1] = y;
    };
    const onDown = (e) => {
      const [x, y] = toUv(e);
      program.uniforms.uRipple.value = [
        x,
        y,
        (performance.now() - start) / 1000,
      ];
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onDown);

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    const frame = (now) => {
      cur[0] += (target[0] - cur[0]) * 0.07;
      cur[1] += (target[1] - cur[1]) * 0.07;
      program.uniforms.uMouse.value = [cur[0], cur[1]];
      program.uniforms.uTime.value = (now - start) / 1000 + (reduce ? 20 : 0);
      renderer.render({ scene: mesh });
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    requestAnimationFrame(() => {
      canvas.style.opacity = "1";
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      if (canvas.parentNode === wrap) wrap.removeChild(canvas);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    />
  );
}

/* ------------------------------ Framer helpers ------------------------------ */

const stagger = (delay = 0, gap = 0.05) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
const fadeBlur = {
  hidden: { opacity: 0, y: 16, filter: "blur(10px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: "easeOut" },
  },
};
const charV = {
  hidden: { opacity: 0, y: 40, filter: "blur(12px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring", damping: 16, stiffness: 120 },
  },
};

/** every letter springs up when you hover it */
function HoverText({ text, className = "" }) {
  return text.split(" ").map((word, wi) => (
    <React.Fragment key={wi}>
      {wi > 0 && " "}
      <span className={`inline-block whitespace-nowrap ${className}`}>
        {word.split("").map((c, i) => (
          <motion.span
            key={i}
            variants={charV}
            whileHover={{
              y: -14,
              scale: 1.2,
              rotate: i % 2 ? 5 : -5,
              transition: { type: "spring", stiffness: 450, damping: 12 },
            }}
            className="inline-block cursor-default"
          >
            {c}
          </motion.span>
        ))}
      </span>
    </React.Fragment>
  ));
}

function Count({ to }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  useEffect(() => {
    const c = animate(mv, to, { duration: 0.9, ease: "easeOut" });
    return () => c.stop();
  }, [to, mv]);
  return <motion.span>{rounded}</motion.span>;
}

/** outline button that fills white from the left on hover */
function FillButton({ onClick, children }) {
  return (
    <motion.button
      onClick={onClick}
      initial="rest"
      whileHover="hover"
      whileTap={{ scale: 0.94 }}
      className="relative cursor-pointer overflow-hidden rounded-md border border-white/20 bg-transparent px-3 py-1.5 text-xs"
    >
      <motion.span
        className="absolute inset-0 origin-left bg-white"
        variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.span
        className="relative"
        variants={{ rest: { color: "#ffffff" }, hover: { color: "#000000" } }}
        transition={{ duration: 0.25 }}
      >
        {children}
      </motion.span>
    </motion.button>
  );
}

/* ---------------------------- floating wireframes ---------------------------- */

function FloatCard({
  mx,
  my,
  depth,
  tilt = 0,
  delay = 0,
  className = "",
  children,
}) {
  const x = useTransform(mx, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(my, [-0.5, 0.5], [-depth, depth]);
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 24);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 24);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      style={{ x, y }}
      className={`absolute z-[1] hidden xl:block ${className}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.2 + delay, duration: 0.8 }}
    >
      <motion.div
        animate={{ y: [0, -12, 0] }}
        transition={{
          duration: 6 + delay * 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <motion.div
          onMouseMove={onMove}
          onMouseLeave={onLeave}
          style={{
            rotateX: rx,
            rotateY: ry,
            rotateZ: tilt,
            transformPerspective: 900,
          }}
          whileHover={{ scale: 1.07 }}
          className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/[0.06] shadow-[0_20px_60px_-20px_rgba(255,255,255,0.25)] backdrop-blur-md transition-colors duration-300 hover:border-white/50 hover:bg-white/[0.12]"
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

function BrowserWire() {
  return (
    <div className="w-56 p-3">
      <motion.span
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/50"
        animate={{ y: [0, 150, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="mb-3 flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 rounded-full bg-white/30" />
        ))}
        <span className="ml-2 h-2 flex-1 rounded-full bg-white/10" />
      </div>
      <div className="h-14 rounded-lg bg-white/15 transition-colors group-hover:bg-white/30" />
      <div className="mt-3 space-y-1.5">
        <div className="h-2 w-3/4 rounded-full bg-white/25" />
        <div className="h-2 w-1/2 rounded-full bg-white/15" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-10 rounded-md bg-white/10 transition-colors group-hover:bg-white/25"
          />
        ))}
      </div>
    </div>
  );
}

function DashWire() {
  const bars = [0.5, 0.8, 0.45, 0.95, 0.65, 0.85];
  return (
    <div className="w-52 p-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-white/50">
            Visitors
          </p>
          <p className="text-2xl font-semibold text-white">
            <Count to={12480} />
          </p>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-black">
          +24%
        </span>
      </div>
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            className="w-full origin-bottom rounded-sm bg-white/60 transition-colors group-hover:bg-white"
            style={{ height: `${h * 100}%` }}
            animate={{ scaleY: [0.35, 1, 0.55, 0.9, 0.35] }}
            transition={{
              duration: 4,
              repeat: Infinity,
              delay: i * 0.2,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function LivePill() {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white">
      <span className="relative flex size-2">
        <motion.span
          className="absolute inline-flex size-full rounded-full bg-white"
          animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <span className="relative inline-flex size-2 rounded-full bg-white" />
      </span>
      Deployed in 12s
    </div>
  );
}

/* ----------------------------- hero marquee row ----------------------------- */

function MarqueeRow({ tags, reverse, onPick, disabled }) {
  const base = [...tags, ...tags];
  const full = [...base, ...base];
  return (
    <div
      className="hp-marq w-full overflow-hidden py-1"
      style={{
        WebkitMaskImage:
          "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
        maskImage:
          "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
      }}
    >
      <div className={`hp-track${reverse ? " rev" : ""}`}>
        {full.map((tag, i) => (
          <motion.button
            key={`${i}-${tag}`}
            onClick={() => onPick(tag)}
            disabled={disabled}
            whileHover={{ y: -4, scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 400, damping: 16 }}
            className="mr-3 shrink-0 cursor-pointer rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm font-medium text-white transition-colors duration-200 hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            {tag}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- project row ------------------------------- */

const ProjectRow = forwardRef(function ProjectRow(
  { p, index, onOpen, onDelete },
  ref,
) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const bg = useMotionTemplate`radial-gradient(220px circle at ${x}px ${y}px, rgba(255,255,255,0.14), transparent 70%)`;

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 22 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: {
          delay: Math.min(index * 0.06, 0.5),
          type: "spring",
          stiffness: 260,
          damping: 26,
        },
      }}
      exit={{ opacity: 0, x: -40, scale: 0.95 }}
      whileHover={{ x: 6 }}
      whileTap={{ scale: 0.985 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left);
        y.set(e.clientY - r.top);
      }}
      onClick={onOpen}
      className="group relative flex cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/10"
    >
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: bg }}
      />

      <div className="relative flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-md border border-white/15 bg-white/10 text-sm font-semibold transition-colors duration-200 group-hover:bg-white group-hover:text-black">
          {p.name?.[0]?.toUpperCase() ?? "P"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{p.name}</p>
          <div className="mt-0.5 flex items-center gap-3">
            <span className="flex items-center gap-1 text-xs text-zinc-300">
              <ClockIcon size={12} />
              {moment(p.updatedAt || p.createdAt).fromNow()}
            </span>
            <span className="text-xs font-medium text-white/60">
              v{p.version}
            </span>
          </div>
        </div>
      </div>

      <div className="relative flex items-center gap-2">
        <motion.button
          aria-label="Delete project"
          whileHover={{ scale: 1.2, rotate: -10 }}
          whileTap={{ scale: 0.85 }}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="cursor-pointer rounded-md p-1.5 text-zinc-200 opacity-0 transition-[opacity,background-color,color] hover:bg-white hover:text-black focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Trash2Icon size={14} />
        </motion.button>
        <ArrowRightIcon
          size={14}
          className="text-zinc-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white"
        />
      </div>
    </motion.div>
  );
});

/* ---------------------------------- page ---------------------------------- */

const HomePage = () => {
  const {
    user,
    projects,
    loadProjects,
    generatingProject,
    loadingProjects,
    handleGenerate,
    handleDelete,
    logout,
  } = useAppContext();
  const navigate = useNavigate();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const scrollRef = useRef(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const navBg = useTransform(
    scrollY,
    [0, 80],
    ["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"],
  );
  const navBlur = useTransform(scrollY, [0, 80], ["blur(0px)", "blur(14px)"]);
  const navLine = useTransform(
    scrollY,
    [0, 80],
    ["rgba(255,255,255,0)", "rgba(255,255,255,0.12)"],
  );

  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 16 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 16 });

  const onMouseMove = (e) => {
    mxRaw.set(e.clientX / window.innerWidth - 0.5);
    myRaw.set(e.clientY / window.innerHeight - 0.5);
  };

  const initial = user?.name?.[0]?.toUpperCase();

  return (
    <MotionConfig reducedMotion="user">
      <div
        onMouseMove={onMouseMove}
        className="relative h-screen overflow-hidden bg-black font-sans text-white"
      >
        <style>{`
          @keyframes hp-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
          .hp-track { display: flex; width: max-content; animation: hp-marquee 45s linear infinite; }
          .hp-track.rev { animation-direction: reverse; }
          .hp-marq:hover .hp-track { animation-play-state: paused; }
          @media (prefers-reduced-motion: reduce) { .hp-track { animation: none; } }
        `}</style>

        {/* backgrounds: grayscale image fallback -> OGL dots -> readability gradients */}
        <div
          className="absolute inset-0 bg-[url('/bg-img.png')] bg-cover bg-center bg-no-repeat opacity-30 grayscale"
          aria-hidden="true"
        />
        <HeroShader />
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(ellipse 55% 38% at 50% 32%, rgba(0,0,0,.72), transparent 100%), radial-gradient(ellipse at 50% 40%, transparent 35%, rgba(0,0,0,.85) 100%)",
          }}
          aria-hidden="true"
        />

        <div ref={scrollRef} className="relative z-10 h-full overflow-y-scroll">
          {/* Nav */}
          <motion.nav
            style={{
              backgroundColor: navBg,
              backdropFilter: navBlur,
              WebkitBackdropFilter: navBlur,
              borderBottomColor: navLine,
            }}
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            className="sticky top-0 z-20 flex items-center justify-between border-b border-solid px-6 py-4"
          >
            <motion.img
              src="/logo.png"
              alt="Logo"
              className="h-16 w-auto cursor-pointer"
              whileHover={{ scale: 1.07, rotate: -3 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 300, damping: 14 }}
            />
            <div className="flex items-center gap-4 text-sm font-medium text-zinc-300">
              <motion.div
                className="flex cursor-default items-center gap-2"
                whileHover={{ scale: 1.05 }}
              >
                {initial && (
                  <span className="grid size-7 place-items-center rounded-full bg-white text-xs font-bold text-black">
                    {initial}
                  </span>
                )}
                <span>{user?.name}</span>
              </motion.div>
              <FillButton onClick={logout}>Sign Out</FillButton>
            </div>
          </motion.nav>

          {/* Hero */}
          <section className="relative flex flex-col items-center px-6 pb-20 pt-6 xl:pt-20">
            <FloatCard
              mx={mx}
              my={my}
              depth={34}
              tilt={-6}
              className="left-[4%] top-[110px]"
            >
              <BrowserWire />
            </FloatCard>
            <FloatCard
              mx={mx}
              my={my}
              depth={-42}
              tilt={5}
              delay={0.3}
              className="right-[4%] top-[210px]"
            >
              <DashWire />
            </FloatCard>
            <FloatCard
              mx={mx}
              my={my}
              depth={24}
              tilt={4}
              delay={0.6}
              className="left-[11%] top-[430px]"
            >
              <LivePill />
            </FloatCard>

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
              {/* Promo badge */}
              <motion.div
                initial={{ opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                whileHover={{ scale: 1.05 }}
                className="relative flex cursor-default items-center gap-2 overflow-hidden rounded-full border border-white/20 bg-white/10 p-1.5 pr-3 text-[13px] text-white/90 backdrop-blur-md"
              >
                <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold tracking-wider text-black">
                  <SparklesIcon size={11} />
                  PROMO
                </span>
                <span>Create Your First Project For Free.</span>
                <motion.span
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent)",
                  }}
                  animate={{ x: ["-150%", "450%"] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    repeatDelay: 2.8,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              {/* Title */}
              <motion.h1
                variants={stagger(0.5, 0.035)}
                initial="hidden"
                animate="show"
                className="mt-5 text-center text-5xl font-semibold leading-[1.05] tracking-tight text-white md:text-7xl"
              >
                <span className="block">
                  <HoverText text="Let's Build" />
                </span>
                <span className="block">
                  <HoverText text="Your" />{" "}
                  <span className="relative inline-block">
                    <HoverText
                      text="App"
                      className="font-serif font-normal italic"
                    />
                    <svg
                      className="pointer-events-none absolute -bottom-1 left-0 h-3 w-full"
                      viewBox="0 0 200 12"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M2 8 C 40 2, 80 12, 120 5 S 180 4, 198 8"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="3"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{
                          delay: 1.5,
                          duration: 0.9,
                          ease: "easeInOut",
                        }}
                      />
                    </svg>
                  </span>{" "}
                  <HoverText text="Together" />
                </span>
              </motion.h1>

              <motion.p
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.4 }}
                className="mt-5 max-w-xl text-center text-sm leading-relaxed text-white/65 md:text-base"
              >
                Describe your idea and watch AI design, structure and launch
                your website instantly. No coding required.
              </motion.p>

              {/* Prompt Input */}
              <motion.div
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.65 }}
                className="w-full"
              >
                <PromptInput
                  onSubmit={handleGenerate}
                  loading={generatingProject}
                  placeholder="Create a Portfolio Website..."
                  variant="glass"
                  autoFocus
                />
              </motion.div>

              {/* Scrolling Marquee Tags */}
              <motion.div
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.9 }}
                className="mt-5 w-full space-y-1"
              >
                <MarqueeRow
                  tags={homeTags}
                  onPick={handleGenerate}
                  disabled={generatingProject}
                />
                <MarqueeRow
                  tags={[...homeTags].reverse()}
                  reverse
                  onPick={handleGenerate}
                  disabled={generatingProject}
                />
              </motion.div>

              {/* All Projects */}
              {!loadingProjects && projects.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.1, duration: 0.7 }}
                  className="mt-12 w-full"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                    <p className="text-xs font-medium uppercase tracking-widest text-zinc-100">
                      All Projects
                    </p>
                    <span className="text-xs font-normal text-zinc-100">
                      <Count to={projects.length} />{" "}
                      {projects.length === 1 ? "Project" : "Projects"}
                    </span>
                  </div>

                  <div className="max-h-[80vh] space-y-2 overflow-y-auto pr-1">
                    <AnimatePresence initial={false} mode="popLayout">
                      {projects.map((p, i) => (
                        <ProjectRow
                          key={p._id}
                          p={p}
                          index={i}
                          onOpen={() => navigate(`/builder/${p._id}`)}
                          onDelete={() => handleDelete(p._id)}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </div>
          </section>
        </div>
      </div>
    </MotionConfig>
  );
};

export default HomePage;
