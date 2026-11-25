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

/**
 * Aurevo – HomePage v3 (black & white, 3D)
 *   npm i framer-motion lucide-react moment
 *
 * All data logic is unchanged (projects, generate, delete, navigate, logout).
 *
 * New in v3
 * - A glowing 3D grid floor rushes toward you at the bottom of the page.
 * - The floating cards live in one real 3D scene: the whole scene rotates
 *   with the cursor, and each card sits at its own depth (plus a spinning
 *   wireframe cube), so they truly shift against each other.
 * - The headline is extruded 3D lettering whose depth leans toward the
 *   cursor; the block tilts with the mouse and every letter still springs.
 * - The prompt box sits in a slab with a rotating light beam around it.
 * - The tag rows lie on a tilted plane, as 3D keys.
 * - Projects are a grid of tilting cards with a glare that follows the cursor.
 * The halftone dot field has been removed. Kept from v2: animated nav.
 */

/* ------------------------------ 3D grid floor ------------------------------ */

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
            "linear-gradient(rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.28) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
    </div>
  );
}

/* ------------------------------ Framer helpers ------------------------------ */

const stagger = (delay = 0, gap = 0.05) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
const fadeBlur = {
  hidden: { opacity: 0, y: 16, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: "easeOut" } },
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

const KEY_SHADOW = "0 3px 0 0 #3f3f46";

/** extruded lettering: the depth leans away from the cursor, so the text faces it */
const EXTRUDE = ["#e4e4e7", "#c4c4cb", "#a1a1aa", "#71717a", "#52525b", "#3f3f46", "#27272a"];
const buildShadow = (x, y) => {
  const dx = -x * 5;
  const dy = 2 - y * 3;
  const layers = EXTRUDE.map(
    (c, i) => `${(dx * (i + 1)).toFixed(1)}px ${(dy * (i + 1)).toFixed(1)}px 0 ${c}`,
  );
  layers.push("0 18px 40px rgba(255,255,255,0.18)");
  return layers.join(", ");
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

/** outline key that fills white from the left on hover */
function FillButton({ onClick, children }) {
  return (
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
        variants={{ rest: { color: "#ffffff" }, hover: { color: "#000000" } }}
        transition={{ duration: 0.25 }}
      >
        {children}
      </motion.span>
    </motion.button>
  );
}

/* ----------------------------- 3D floating scene ----------------------------- */

const FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

/** a card at its own depth (z) inside the rotating scene, with its own hover tilt */
function DepthCard({ z, tilt = 0, delay = 0, className = "", children }) {
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 26);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 26);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      style={{ z, transformStyle: "preserve-3d" }}
      className={`pointer-events-auto absolute ${className}`}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.2 + delay, duration: 0.8 }}
    >
      <motion.div
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 6 + delay * 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.div
          onMouseMove={onMove}
          onMouseLeave={onLeave}
          style={{ rotateX: rx, rotateY: ry, rotateZ: tilt, transformPerspective: 900 }}
          whileHover={{ scale: 1.07 }}
          className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/[0.06] shadow-[0_20px_60px_-20px_rgba(255,255,255,0.25),0_6px_0_0_#27272a] backdrop-blur-md transition-colors duration-300 hover:border-white/60 hover:bg-white/[0.12]"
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
          <p className="text-2xl font-semibold text-white">
            <Count to={12480} />
          </p>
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
          animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <span className="relative inline-flex size-2 rounded-full bg-white" />
      </span>
      Deployed in 12s
    </div>
  );
}

/** free-standing spinning wireframe cube with a solid core */
function CubeWire({ z, className = "" }) {
  const S = 84;
  return (
    <motion.div
      aria-hidden="true"
      style={{ z, transformStyle: "preserve-3d", width: S, height: S }}
      className={`absolute ${className}`}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.8, duration: 0.9 }}
    >
      <div className="relative size-full" style={{ perspective: 700 }}>
        <motion.div
          className="relative size-full"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: 360, rotateX: [-25, 25, -25] }}
          transition={{
            rotateY: { duration: 12, repeat: Infinity, ease: "linear" },
            rotateX: { duration: 7, repeat: Infinity, ease: "easeInOut" },
          }}
        >
          {FACES.map((t) => (
            <div
              key={t}
              className="absolute inset-0 border border-white/60 bg-white/[0.06]"
              style={{ transform: `${t} translateZ(${S / 2}px)` }}
            />
          ))}
          <div
            className="absolute left-1/2 top-1/2 -ml-[14px] -mt-[14px] size-[28px]"
            style={{ transformStyle: "preserve-3d" }}
          >
            {FACES.map((t) => (
              <div
                key={t}
                className="absolute inset-0 bg-white"
                style={{ transform: `${t} translateZ(14px)`, boxShadow: "0 0 20px rgba(255,255,255,0.5)" }}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

/** the whole scene rotates with the cursor and lags behind on scroll */
function Scene({ mx, my, scrollY }) {
  const rotY = useTransform(mx, [-0.5, 0.5], [-11, 11]);
  const rotX = useTransform(my, [-0.5, 0.5], [8, -8]);
  const y = useTransform(scrollY, [0, 800], [0, 140]);
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[1] hidden xl:block"
      style={{ perspective: 1400, perspectiveOrigin: "50% 320px" }}
    >
      <motion.div
        className="absolute inset-0"
        style={{ rotateX: rotX, rotateY: rotY, y, transformStyle: "preserve-3d" }}
      >
        <DepthCard z={140} tilt={-6} className="left-[4%] top-[110px]">
          <BrowserWire />
        </DepthCard>
        <DepthCard z={-90} tilt={5} delay={0.3} className="right-[4%] top-[210px]">
          <DashWire />
        </DepthCard>
        <DepthCard z={210} tilt={4} delay={0.6} className="left-[11%] top-[430px]">
          <LivePill />
        </DepthCard>
        <CubeWire z={90} className="right-[11%] top-[520px]" />
      </motion.div>
    </div>
  );
}

/* ------------------------------- prompt frame ------------------------------- */

/** slab with a light beam running around its edge */
function BeamFrame({ children }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white/15 p-px shadow-[0_8px_0_0_#18181b,0_30px_70px_-25px_rgba(255,255,255,0.3)]">
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute aspect-square w-[300%]"
        style={{
          left: "50%",
          top: "50%",
          x: "-50%",
          y: "-50%",
          background:
            "conic-gradient(from 0deg, transparent 0%, transparent 62%, rgba(255,255,255,0.95) 90%, transparent 100%)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
      />
      <div className="relative rounded-[15px] bg-black/75 backdrop-blur-xl">{children}</div>
    </div>
  );
}

/* ----------------------------- hero marquee row ----------------------------- */

function MarqueeRow({ tags, reverse, onPick, disabled }) {
  const base = [...tags, ...tags];
  const full = [...base, ...base];
  return (
    <div
      className="hp-marq w-full overflow-hidden py-1.5"
      style={{
        WebkitMaskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
        maskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
      }}
    >
      <div className={`hp-track${reverse ? " rev" : ""}`}>
        {full.map((tag, i) => (
          <motion.button
            key={`${i}-${tag}`}
            onClick={() => onPick(tag)}
            disabled={disabled}
            whileHover={{ y: -4, scale: 1.07 }}
            whileTap={{ y: 2, scale: 0.96 }}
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

/* ------------------------------- project card ------------------------------- */

const ProjectCard = forwardRef(function ProjectCard({ p, index, onOpen, onDelete }, ref) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 260, damping: 20 });
  const sry = useSpring(ry, { stiffness: 260, damping: 20 });
  const glare = useMotionTemplate`radial-gradient(240px circle at ${gx}% ${gy}%, rgba(255,255,255,0.18), transparent 65%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 14);
    rx.set(-(py - 0.5) * 14);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    gx.set(50);
    gy.set(50);
  };

  return (
    <motion.div
      ref={ref}
      layout
      role="button"
      tabIndex={0}
      aria-label={`Open ${p.name}`}
      initial={{ opacity: 0, y: 26, rotateX: -35 }}
      animate={{
        opacity: 1,
        y: 0,
        rotateX: 0,
        transition: { delay: Math.min(index * 0.06, 0.5), type: "spring", stiffness: 200, damping: 22 },
      }}
      exit={{ opacity: 0, scale: 0.9, rotateX: 25 }}
      whileHover={{ scale: 1.03, z: 30 }}
      whileTap={{ scale: 0.985 }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      className="group relative flex cursor-pointer flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] p-4 shadow-[0_6px_0_0_#18181b] backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-300 hover:border-white/60 hover:bg-white/[0.1] hover:shadow-[0_6px_0_0_#3f3f46,0_25px_60px_-20px_rgba(255,255,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glare }}
      />

      <div className="relative flex items-start justify-between">
        <span className="grid size-10 place-items-center rounded-xl border border-white bg-white text-base font-bold text-black shadow-[0_3px_0_0_#a1a1aa] transition-transform duration-200 group-hover:-translate-y-0.5">
          {p.name?.[0]?.toUpperCase() ?? "P"}
        </span>
        <motion.button
          type="button"
          aria-label="Delete project"
          whileHover={{ scale: 1.2, rotate: -10 }}
          whileTap={{ scale: 0.85 }}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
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
          className="shrink-0 text-zinc-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white"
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
  const navBg = useTransform(scrollY, [0, 80], ["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]);
  const navBlur = useTransform(scrollY, [0, 80], ["blur(0px)", "blur(14px)"]);
  const navLine = useTransform(scrollY, [0, 80], ["rgba(255,255,255,0)", "rgba(255,255,255,0.12)"]);

  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 16 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 16 });

  // headline: whole block tilts with the cursor, extrusion leans toward it
  const titleRotY = useTransform(mx, [-0.5, 0.5], [-6, 6]);
  const titleRotX = useTransform(my, [-0.5, 0.5], [5, -5]);
  const titleShadow = useTransform([mx, my], ([x, y]) => buildShadow(x, y));

  const onMouseMove = (e) => {
    mxRaw.set(e.clientX / window.innerWidth - 0.5);
    myRaw.set(e.clientY / window.innerHeight - 0.5);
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

        {/* backgrounds: grayscale image -> 3D grid floor -> readability gradients */}
        <div
          className="absolute inset-0 bg-[url('/bg-img.png')] bg-cover bg-center bg-no-repeat opacity-30 grayscale"
          aria-hidden="true"
        />
        <GridFloor />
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
          <section className="relative flex flex-col items-center px-6 pb-20 pt-6 xl:pt-20">
            <Scene mx={mx} my={my} scrollY={scrollY} />

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
              {/* Promo badge */}
              <motion.div
                initial={{ opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                whileHover={{ scale: 1.05 }}
                style={{ boxShadow: KEY_SHADOW }}
                className="relative flex cursor-default items-center gap-2 overflow-hidden rounded-full border border-white/25 bg-black/50 p-1.5 pr-3 text-[13px] text-white/90 backdrop-blur-md"
              >
                <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold tracking-wider text-black">
                  <SparklesIcon size={11} />
                  PROMO
                </span>
                <span>Create Your First Project For Free.</span>
                <motion.span
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12"
                  style={{
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent)",
                  }}
                  animate={{ x: ["-150%", "450%"] }}
                  transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.8, ease: "easeInOut" }}
                />
              </motion.div>

              {/* Title: extruded 3D lettering that tilts with the cursor */}
              <motion.div
                style={{ rotateX: titleRotX, rotateY: titleRotY, transformPerspective: 1100 }}
                className="mt-5"
              >
                <motion.h1
                  variants={stagger(0.5, 0.035)}
                  initial="hidden"
                  animate="show"
                  style={{ textShadow: titleShadow }}
                  className="text-center text-5xl font-semibold leading-[1.05] tracking-tight text-white md:text-7xl"
                >
                  <span className="block">
                    <HoverText text="Let's Build" />
                  </span>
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
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="3"
                          strokeLinecap="round"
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
                className="mt-6 max-w-xl text-center text-sm leading-relaxed text-white/65 md:text-base"
              >
                Describe your idea and watch AI design, structure and launch your website instantly. No coding
                required.
              </motion.p>

              {/* Prompt Input */}
              <motion.div
                variants={fadeBlur}
                initial="hidden"
                animate="show"
                transition={{ delay: 1.65 }}
                className="mt-1 w-full"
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

              {/* Scrolling marquee tags, lying on a tilted plane */}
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
                  <MarqueeRow
                    tags={[...homeTags].reverse()}
                    reverse
                    onPick={handleGenerate}
                    disabled={generatingProject}
                  />
                </div>
              </motion.div>

              {/* All Projects */}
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
        </div>
      </div>
    </MotionConfig>
  );
};

export default HomePage;