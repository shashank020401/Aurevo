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
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon, ClockIcon, SparklesIcon, Trash2Icon } from "lucide-react";
import moment from "moment";
import { useAppContext } from "../context/AppContext";
import PromptInput from "../components/PromptInput";
import { homeTags } from "../assets/assets";
import Features from "../components/Features";
import CTA from "../components/CTA";
import Gallery from "../components/Gallery";
import Promotional from "../components/Promotional";
import Testimonial from "../components/Testimonial";
import Brand from "../components/Brand";
import Footer from "../components/Footer";

/* ============================ 3D CANVAS ORB ============================ */
/* A living wireframe sphere of particles + torus rings. Rotates with the
   cursor, explodes outward near it, and pulses. Pure canvas, no extra deps. */

function HeroOrb({ mx, my }) {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf, t = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // fibonacci sphere points
    const N = 520;
    const pts = Array.from({ length: N }, (_, i) => {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = Math.PI * (3 - Math.sqrt(5)) * i;
      return { x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });
    // rings
    const ring = (tilt, R) =>
      Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * Math.PI * 2;
        const x = Math.cos(a) * R, y = Math.sin(a) * R;
        return { x, y: y * Math.cos(tilt), z: y * Math.sin(tilt) };
      });
    const rings = [ring(0.3, 1.45), ring(1.2, 1.7), ring(-0.7, 1.95)];

    let rx = 0, ry = 0, pulse = 0;
    const draw = () => {
      t += reduce ? 0 : 0.006;
      const tx = my.get() * 1.4, ty = mx.get() * 2.2;
      rx += (tx - rx) * 0.05; ry += (ty - ry) * 0.05;
      pulse = 1 + Math.sin(t * 3) * 0.025;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, S = Math.min(w, h) * 0.3 * pulse;

      const proj = (p, s = 1, a = 0) => {
        let x = p.x * s, y = p.y * s, z = p.z * s;
        const ay = t + ry + a, ax = rx + t * 0.3;
        let x1 = x * Math.cos(ay) + z * Math.sin(ay);
        let z1 = -x * Math.sin(ay) + z * Math.cos(ay);
        let y1 = y * Math.cos(ax) - z1 * Math.sin(ax);
        let z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
        const f = 3.2 / (3.2 + z2);
        return { x: cx + x1 * S * f, y: cy + y1 * S * f, z: z2, f };
      };

      // sphere dots + near-neighbour lines
      const P = pts.map((p) => proj(p));
      ctx.lineWidth = 0.6;
      for (let i = 0; i < P.length; i += 2) {
        for (let j = i + 1; j < Math.min(i + 14, P.length); j += 3) {
          const a = P[i], b = P[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < S * 0.2) {
            ctx.strokeStyle = `rgba(255,255,255,${0.16 * a.f * (1 - d / (S * 0.2))})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const p of P) {
        const a = Math.max(0.08, (1 - p.z) * 0.5) * p.f;
        ctx.fillStyle = `rgba(255,255,255,${Math.min(a, 1)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.1 * p.f + (p.z < -0.5 ? 0.8 : 0), 0, 7); ctx.fill();
      }
      // orbiting rings with a bright head
      rings.forEach((r, k) => {
        const Pr = r.map((p) => proj(p, 1, t * (k % 2 ? -0.8 : 0.6)));
        ctx.beginPath();
        Pr.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.strokeStyle = `rgba(255,255,255,${0.12 + k * 0.04})`;
        ctx.lineWidth = 1; ctx.stroke();
        const head = Pr[Math.floor(((t * (0.6 + k * 0.25)) % 1) * Pr.length)];
        const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 16);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(head.x, head.y, 16, 0, 7); ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [mx, my]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-[-6%] z-[1] h-[900px] w-[1100px] max-w-[160vw] -translate-x-1/2 opacity-80"
      style={{
        WebkitMaskImage: "radial-gradient(closest-side, #000 55%, transparent 100%)",
        maskImage: "radial-gradient(closest-side, #000 55%, transparent 100%)",
      }}
    />
  );
}

function GridFloor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[50%] overflow-hidden"
      style={{
        perspective: 420,
        WebkitMaskImage: "linear-gradient(to top, #000 15%, transparent 95%)",
        maskImage: "linear-gradient(to top, #000 15%, transparent 95%)",
      }}
    >
      <div
        className="hp-floor absolute -inset-x-[60%] bottom-[-12%] h-[220%]"
        style={{
          transform: "rotateX(68deg)",
          transformOrigin: "50% 100%",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
    </div>
  );
}

/* ============================ motion helpers ============================ */

const stagger = (delay = 0, gap = 0.05) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
const fadeBlur = {
  hidden: { opacity: 0, y: 16, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: "easeOut" } },
};
const charV = {
  hidden: { opacity: 0, y: 50, rotateX: -80, filter: "blur(12px)" },
  show: {
    opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)",
    transition: { type: "spring", damping: 14, stiffness: 110 },
  },
};
const KEY_SHADOW = "0 3px 0 0 #3f3f46";

const EXTRUDE = ["#f4f4f5", "#d4d4d8", "#a1a1aa", "#71717a", "#52525b", "#3f3f46", "#27272a", "#18181b"];
const buildShadow = (x, y) => {
  const dx = -x * 6, dy = 2 - y * 3.5;
  const layers = EXTRUDE.map(
    (c, i) => `${(dx * (i + 1)).toFixed(1)}px ${(dy * (i + 1)).toFixed(1)}px 0 ${c}`,
  );
  layers.push("0 24px 50px rgba(255,255,255,0.22)");
  return layers.join(", ");
};

function HoverText({ text, className = "" }) {
  return text.split(" ").map((word, wi) => (
    <React.Fragment key={wi}>
      {wi > 0 && " "}
      <span className={`inline-block whitespace-nowrap ${className}`} style={{ perspective: 600 }}>
        {word.split("").map((c, i) => (
          <motion.span
            key={i}
            variants={charV}
            whileHover={{
              y: -16, scale: 1.25, rotateY: 180, rotate: i % 2 ? 6 : -6,
              transition: { type: "spring", stiffness: 380, damping: 11 },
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

/** button that is pulled toward the cursor */
function Magnetic({ children, strength = 0.35 }) {
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 14 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 14 });
  return (
    <motion.div
      style={{ x, y, display: "inline-block" }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onMouseLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.div>
  );
}

function FillButton({ onClick, children }) {
  return (
    <Magnetic>
      <motion.button
        onClick={onClick}
        initial="rest"
        whileHover="hover"
        whileTap={{ y: 2, boxShadow: "0 0 0 0 #3f3f46" }}
        style={{ boxShadow: KEY_SHADOW }}
        className="relative cursor-pointer overflow-hidden rounded-md border border-white/25 bg-black/60 px-3 py-1.5 text-xs"
      >
        <motion.span
          className="absolute inset-0 origin-left bg-white"
          variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.span
          className="relative"
          variants={{ rest: { color: "#fff" }, hover: { color: "#000" } }}
          transition={{ duration: 0.25 }}
        >
          {children}
        </motion.span>
      </motion.button>
    </Magnetic>
  );
}

/* ========================= floating 3D depth cards ========================= */

function DepthCard({ z, tilt = 0, delay = 0, className = "", children }) {
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  return (
    <motion.div
      style={{ z, transformStyle: "preserve-3d" }}
      className={`pointer-events-auto absolute ${className}`}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.2 + delay, duration: 0.8 }}
    >
      <motion.div
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 6 + delay * 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.div
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            ry.set(((e.clientX - r.left) / r.width - 0.5) * 30);
            rx.set(-((e.clientY - r.top) / r.height - 0.5) * 30);
          }}
          onMouseLeave={() => { rx.set(0); ry.set(0); }}
          style={{ rotateX: rx, rotateY: ry, rotateZ: tilt, transformPerspective: 900 }}
          whileHover={{ scale: 1.1 }}
          className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/[0.06] shadow-[0_20px_60px_-20px_rgba(255,255,255,0.3),0_6px_0_0_#27272a] backdrop-blur-md transition-colors duration-300 hover:border-white/70 hover:bg-white/[0.14]"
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
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/60"
        animate={{ y: [0, 150, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="mb-3 flex items-center gap-1.5">
        {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-white/30" />)}
        <span className="ml-2 h-2 flex-1 rounded-full bg-white/10" />
      </div>
      <div className="h-14 rounded-lg bg-white/15 transition-colors group-hover:bg-white/35" />
      <div className="mt-3 space-y-1.5">
        <div className="h-2 w-3/4 rounded-full bg-white/25" />
        <div className="h-2 w-1/2 rounded-full bg-white/15" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 rounded-md bg-white/10 transition-colors group-hover:bg-white/25" />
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
          <p className="text-[10px] uppercase tracking-widest text-white/50">Visitors</p>
          <p className="text-2xl font-semibold text-white"><Count to={12480} /></p>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-black">+24%</span>
      </div>
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            className="w-full origin-bottom rounded-sm bg-white/60 transition-colors group-hover:bg-white"
            style={{ height: `${h * 100}%` }}
            animate={{ scaleY: [0.35, 1, 0.55, 0.9, 0.35] }}
            transition={{ duration: 4, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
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
          animate={{ scale: [1, 2.6], opacity: [0.7, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <span className="relative inline-flex size-2 rounded-full bg-white" />
      </span>
      Deployed in 12s
    </div>
  );
}

function Scene({ mx, my, scrollY }) {
  const rotY = useTransform(mx, [-0.5, 0.5], [-14, 14]);
  const rotX = useTransform(my, [-0.5, 0.5], [10, -10]);
  const y = useTransform(scrollY, [0, 800], [0, 160]);
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[2] hidden xl:block"
      style={{ perspective: 1400, perspectiveOrigin: "50% 320px" }}
    >
      <motion.div
        className="absolute inset-0"
        style={{ rotateX: rotX, rotateY: rotY, y, transformStyle: "preserve-3d" }}
      >
        <DepthCard z={160} tilt={-6} className="left-[4%] top-[110px]"><BrowserWire /></DepthCard>
        <DepthCard z={-110} tilt={5} delay={0.3} className="right-[4%] top-[210px]"><DashWire /></DepthCard>
        <DepthCard z={230} tilt={4} delay={0.6} className="left-[11%] top-[430px]"><LivePill /></DepthCard>
      </motion.div>
    </div>
  );
}

/* ============================ prompt frame ============================ */

/** slab with a beam running around its edge; tilts in 3D toward the cursor */
function BeamFrame({ children }) {
  const rx = useSpring(useMotionValue(0), { stiffness: 140, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 140, damping: 18 });
  return (
    <motion.div
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 6);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * 8);
      }}
      onMouseLeave={() => { rx.set(0); ry.set(0); }}
      className="relative overflow-hidden rounded-2xl bg-white/15 p-px shadow-[0_8px_0_0_#18181b,0_40px_90px_-25px_rgba(255,255,255,0.4)]"
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute aspect-square w-[300%]"
        style={{
          left: "50%", top: "50%", x: "-50%", y: "-50%",
          background:
            "conic-gradient(from 0deg, transparent 0%, transparent 55%, rgba(255,255,255,1) 90%, transparent 100%)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
      />
      <div className="relative rounded-[15px] bg-black/80 backdrop-blur-xl">{children}</div>
    </motion.div>
  );
}

function MarqueeRow({ tags, reverse, onPick, disabled }) {
  const base = [...tags, ...tags];
  const full = [...base, ...base];
  const mask = "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)";
  return (
    <div className="hp-marq w-full overflow-hidden py-1.5" style={{ WebkitMaskImage: mask, maskImage: mask }}>
      <div className={`hp-track${reverse ? " rev" : ""}`}>
        {full.map((tag, i) => (
          <motion.button
            key={`${i}-${tag}`}
            onClick={() => onPick(tag)}
            disabled={disabled}
            whileHover={{ y: -5, scale: 1.1 }}
            whileTap={{ y: 2, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 16 }}
            style={{ boxShadow: KEY_SHADOW }}
            className="mr-3 shrink-0 cursor-pointer rounded-full border border-white/25 bg-black/50 px-4 py-1.5 text-sm font-medium text-white transition-colors duration-200 hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            {tag}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/* ============================ project card ============================ */

const ProjectCard = forwardRef(function ProjectCard({ p, index, onOpen, onDelete }, ref) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const gx = useMotionValue(50), gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 260, damping: 20 });
  const sry = useSpring(ry, { stiffness: 260, damping: 20 });
  const glare = useMotionTemplate`radial-gradient(260px circle at ${gx}% ${gy}%, rgba(255,255,255,0.22), transparent 65%)`;

  return (
    <motion.div
      ref={ref}
      layout
      role="button"
      tabIndex={0}
      aria-label={`Open ${p.name}`}
      initial={{ opacity: 0, y: 30, rotateX: -45 }}
      animate={{
        opacity: 1, y: 0, rotateX: 0,
        transition: { delay: Math.min(index * 0.06, 0.5), type: "spring", stiffness: 200, damping: 22 },
      }}
      exit={{ opacity: 0, scale: 0.85, rotateX: 30 }}
      whileHover={{ scale: 1.045, z: 40 }}
      whileTap={{ scale: 0.98 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * 18); rx.set(-(py - 0.5) * 18);
        gx.set(px * 100); gy.set(py * 100);
      }}
      onMouseLeave={() => { rx.set(0); ry.set(0); gx.set(50); gy.set(50); }}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); }
      }}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      className="group relative flex cursor-pointer flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] p-4 shadow-[0_6px_0_0_#18181b] backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-300 hover:border-white/70 hover:bg-white/[0.1] hover:shadow-[0_6px_0_0_#3f3f46,0_30px_70px_-20px_rgba(255,255,255,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glare }}
      />
      <div className="relative flex items-start justify-between">
        <span className="grid size-10 place-items-center rounded-xl border border-white bg-white text-base font-bold text-black shadow-[0_3px_0_0_#a1a1aa] transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-6">
          {p.name?.[0]?.toUpperCase() ?? "P"}
        </span>
        <motion.button
          type="button"
          aria-label="Delete project"
          whileHover={{ scale: 1.2, rotate: -10 }}
          whileTap={{ scale: 0.85 }}
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="cursor-pointer rounded-lg border border-white/15 bg-black/40 p-1.5 text-zinc-200 opacity-0 transition-[opacity,background-color,color] hover:bg-white hover:text-black focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Trash2Icon size={14} />
        </motion.button>
      </div>
      <div className="relative flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{p.name}</p>
          <div className="mt-1 flex items-center gap-2.5">
            <span className="flex items-center gap-1 text-xs text-zinc-300">
              <ClockIcon size={12} />
              {moment(p.updatedAt || p.createdAt).fromNow()}
            </span>
            <span className="rounded-full border border-white/25 px-1.5 text-[10px] font-semibold text-white/70">
              v{p.version}
            </span>
          </div>
        </div>
        <ArrowRightIcon
          size={15}
          className="shrink-0 text-zinc-300 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-white"
        />
      </div>
    </motion.div>
  );
});

/* ================================= page ================================= */

const HomePage = () => {
  const { user, projects, loadProjects, generatingProject, loadingProjects, handleGenerate, handleDelete, logout } =
    useAppContext();
  const navigate = useNavigate();

  useEffect(() => { loadProjects(); }, [loadProjects]);

  const scrollRef = useRef(null);
  const promptRef = useRef(null);
  const { scrollY, scrollYProgress } = useScroll({ container: scrollRef });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const navBg = useTransform(scrollY, [0, 80], ["rgba(0,0,0,0)", "rgba(0,0,0,0.6)"]);
  const navBlur = useTransform(scrollY, [0, 80], ["blur(0px)", "blur(14px)"]);
  const navLine = useTransform(scrollY, [0, 80], ["rgba(255,255,255,0)", "rgba(255,255,255,0.14)"]);

  const mxRaw = useMotionValue(0), myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 16 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 16 });
  const cx = useMotionValue(-400), cy = useMotionValue(-400);
  const spot = useMotionTemplate`radial-gradient(420px circle at ${cx}px ${cy}px, rgba(255,255,255,0.09), transparent 70%)`;

  const titleRotY = useTransform(mx, [-0.5, 0.5], [-8, 8]);
  const titleRotX = useTransform(my, [-0.5, 0.5], [6, -6]);
  const titleShadow = useTransform([mx, my], ([x, y]) => buildShadow(x, y));

  const onMouseMove = (e) => {
    mxRaw.set(e.clientX / window.innerWidth - 0.5);
    myRaw.set(e.clientY / window.innerHeight - 0.5);
    cx.set(e.clientX); cy.set(e.clientY);
  };

  const initial = user?.name?.[0]?.toUpperCase();

  return (
    <MotionConfig reducedMotion="user">
      <div onMouseMove={onMouseMove} className="relative h-screen overflow-hidden bg-black font-sans text-white">
        <style>{`
          @keyframes hp-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
          @keyframes hp-floor { from { background-position: 0 0, 0 0; } to { background-position: 0 56px, 0 56px; } }
          .hp-track { display: flex; width: max-content; animation: hp-marquee 45s linear infinite; }
          .hp-track.rev { animation-direction: reverse; }
          .hp-marq:hover .hp-track { animation-play-state: paused; }
          .hp-floor { animation: hp-floor 2.4s linear infinite; }
          @media (prefers-reduced-motion: reduce) { .hp-track, .hp-floor { animation: none; } }
        `}</style>

        {/* layers: photo -> floor -> orb -> vignette -> cursor spotlight */}
        <div
          className="absolute inset-0 bg-[url('/bg-img.png')] bg-cover bg-center bg-no-repeat opacity-25 grayscale"
          aria-hidden="true"
        />
        <GridFloor />
        <HeroOrb mx={mx} my={my} />
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(ellipse 50% 30% at 50% 32%, rgba(0,0,0,.7), transparent 100%), radial-gradient(ellipse at 50% 40%, transparent 35%, rgba(0,0,0,.9) 100%)",
          }}
          aria-hidden="true"
        />
        <motion.div
          className="pointer-events-none absolute inset-0 z-[3] hidden md:block"
          style={{ background: spot }}
          aria-hidden="true"
        />
        <motion.div
          className="absolute left-0 top-0 z-50 h-[2px] w-full origin-left bg-white"
          style={{ scaleX: progress }}
          aria-hidden="true"
        />

        <div ref={scrollRef} className="relative z-10 h-full overflow-y-scroll">
          <motion.nav
            style={{ backgroundColor: navBg, backdropFilter: navBlur, WebkitBackdropFilter: navBlur, borderBottomColor: navLine }}
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            className="sticky top-0 z-20 flex items-center justify-between border-b border-solid px-6 py-4"
          >
            <motion.img
              src="/logo.png"
              alt="Logo"
              className="h-16 w-auto cursor-pointer"
              whileHover={{ scale: 1.1, rotateY: 360 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
            />
            <div className="flex items-center gap-4 text-sm font-medium text-zinc-300">
              <motion.div className="flex cursor-default items-center gap-2" whileHover={{ scale: 1.05 }}>
                {initial && (
                  <span className="grid size-7 place-items-center rounded-full bg-white text-xs font-bold text-black shadow-[0_2px_0_0_#a1a1aa]">
                    {initial}
                  </span>
                )}
                <span>{user?.name}</span>
              </motion.div>
              <FillButton onClick={logout}>Sign Out</FillButton>
            </div>
          </motion.nav>

          {/* Hero */}
          <section className="relative flex flex-col items-center px-6 pb-24 pt-6 xl:pt-24">
            <Scene mx={mx} my={my} scrollY={scrollY} />

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
              <motion.div
                initial={{ opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                whileHover={{ scale: 1.06 }}
                style={{ boxShadow: KEY_SHADOW }}
                className="relative flex cursor-default items-center gap-2 overflow-hidden rounded-full border border-white/25 bg-black/50 p-1.5 pr-3 text-[13px] text-white/90 backdrop-blur-md"
              >
                <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold tracking-wider text-black">
                  <SparklesIcon size={11} /> PROMO
                </span>
                <span>Create Your First Project For Free.</span>
                <motion.span
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12"
                  style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent)" }}
                  animate={{ x: ["-150%", "450%"] }}
                  transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.8, ease: "easeInOut" }}
                />
              </motion.div>

              {/* Title: extruded 3D lettering */}
              <motion.div
                style={{ rotateX: titleRotX, rotateY: titleRotY, transformPerspective: 1100 }}
                className="mt-6"
              >
                <motion.h1
                  variants={stagger(0.5, 0.035)}
                  initial="hidden"
                  animate="show"
                  style={{ textShadow: titleShadow }}
                  className="text-center text-5xl font-semibold leading-[1.05] tracking-tight text-white md:text-7xl"
                >
                  <span className="block"><HoverText text="Let's Build" /></span>
                  <span className="block">
                    <HoverText text="Your" />{" "}
                    <span className="relative inline-block">
                      <HoverText text="App" className="font-serif font-normal italic" />
                      <svg
                        className="pointer-events-none absolute -bottom-1 left-0 h-3 w-full"
                        viewBox="0 0 200 12"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <motion.path
                          d="M2 8 C 40 2, 80 12, 120 5 S 180 4, 198 8"
                          fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ delay: 1.5, duration: 0.9, ease: "easeInOut" }}
                        />
                      </svg>
                    </span>{" "}
                    <HoverText text="Together" />
                  </span>
                </motion.h1>
              </motion.div>

              <motion.p
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.4 }}
                className="mt-6 max-w-xl text-center text-sm leading-relaxed text-white/70 md:text-base"
              >
                Describe your idea and watch AI design, structure and launch your website instantly. No coding required.
              </motion.p>

              <motion.div
                ref={promptRef}
                id="prompt-input"
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.65 }}
                className="mt-2 w-full"
              >
                <BeamFrame>
                  <PromptInput
                    onSubmit={handleGenerate}
                    loading={generatingProject}
                    placeholder="Create a Portfolio Website..."
                    variant="glass"
                    autoFocus
                  />
                </BeamFrame>
              </motion.div>

              <motion.div
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.9 }}
                className="mt-6 w-full"
                style={{ perspective: 900 }}
              >
                <div className="space-y-1" style={{ transform: "rotateX(14deg)", transformOrigin: "50% 0%" }}>
                  <MarqueeRow tags={homeTags} onPick={handleGenerate} disabled={generatingProject} />
                  <MarqueeRow tags={[...homeTags].reverse()} reverse onPick={handleGenerate} disabled={generatingProject} />
                </div>
              </motion.div>

              {!loadingProjects && projects.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.1, duration: 0.7 }}
                  className="mt-12 w-full"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                    <p className="text-xs font-medium uppercase tracking-widest text-zinc-100">All Projects</p>
                    <span className="text-xs font-normal text-zinc-100">
                      <Count to={projects.length} /> {projects.length === 1 ? "Project" : "Projects"}
                    </span>
                  </div>
                  <div
                    className="grid max-h-[80vh] grid-cols-1 gap-3 overflow-y-auto p-1 sm:grid-cols-2"
                    style={{ perspective: 1200 }}
                  >
                    <AnimatePresence initial={false} mode="popLayout">
                      {projects.map((p, i) => (
                        <ProjectCard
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

          <Features />
          <CTA
            onGetStarted={() => {
              promptRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              window.setTimeout(() => promptRef.current?.querySelector("textarea")?.focus(), 500);
            }}
          />
          <Gallery />
          <Promotional />
          <Testimonial />
          <Brand />
          <Footer />
        </div>
      </div>
    </MotionConfig>
  );
};

export default HomePage;