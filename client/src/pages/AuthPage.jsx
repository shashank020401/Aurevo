import { useState, useEffect, useMemo } from "react";
import LoginLeft from "../components/LoginLeft";
import { Link, useNavigate } from "react-router-dom";
import { EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import {
  motion,
  animate,
  AnimatePresence,
  MotionConfig,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  useTransform,
} from "framer-motion";

/* ------------------------------ constants ------------------------------ */

// The lamp intro plays once per browser. Delete this key to see it again.
const SEEN_KEY = "aurevo_lamp_seen";

const LAMP_W = 260;
const LAMP_H = 440;
const BULB_Y = 172; // bulb centre inside the lamp box
const BASE = 0.8; // card content waits for the light to arrive
const EASE = [0.22, 1, 0.36, 1];

/* ---------------------------- motion variants ---------------------------- */

const stagger = (delay = 0, gap = 0.08) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});

const rise = {
  hidden: { y: "115%", rotate: 5 },
  show: {
    y: 0,
    rotate: 0,
    transition: { type: "spring", damping: 18, stiffness: 110 },
  },
};

const fadeBlur = {
  hidden: { opacity: 0, y: 14, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

/* ------------------------------- helpers ------------------------------- */

const readSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

const writeSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage blocked – ignore */
  }
};

// tiny mechanical "click" so the switch feels real
const playClick = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(1400, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.04);
    g.gain.setValueAtTime(0.07, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.07);
    setTimeout(() => ctx.close(), 250);
  } catch {
    /* audio blocked – ignore */
  }
};

const useIsDesktop = () => {
  const query = "(min-width: 768px)";
  const [match, setMatch] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const m = window.matchMedia(query);
    const fn = () => setMatch(m.matches);
    m.addEventListener("change", fn);
    return () => m.removeEventListener("change", fn);
  }, []);
  return match;
};

/* -------------------------------- Lamp -------------------------------- */

const Lamp = ({ lit, onToggle, isDesktop }) => {
  const pull = useMotionValue(0);
  const chainH = useTransform(pull, (v) => 68 + v);

  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle();
    }
  };

  const flicker = lit ? { opacity: [0, 1, 0.3, 1, 0.55, 1] } : { opacity: 0 };

  return (
    <motion.div
      initial={false}
      animate={
        lit
          ? isDesktop
            ? { x: "34vw", y: "-31vh", scale: 0.5, opacity: 1 }
            : { x: "0vw", y: "-40vh", scale: 0.4, opacity: 0 }
          : { x: "0vw", y: "0vh", scale: 1, opacity: 1 }
      }
      transition={{ duration: 1.3, ease: EASE, delay: lit ? 0.45 : 0 }}
      style={{
        width: LAMP_W,
        height: LAMP_H,
        marginLeft: -LAMP_W / 2,
        marginTop: -LAMP_H / 2,
        pointerEvents: lit && !isDesktop ? "none" : "auto",
      }}
      className="fixed left-1/2 top-1/2 z-50"
    >
      {/* soft halo around the bulb */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={flicker}
        transition={{ duration: 0.7 }}
        className="pointer-events-none absolute rounded-full bg-white/30 blur-3xl"
        style={{
          width: 560,
          height: 560,
          left: LAMP_W / 2 - 280,
          top: BULB_Y - 280,
        }}
      />

      {/* cone of light */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ ...flicker, rotate: lit && isDesktop ? 16 : 0 }}
        transition={{
          opacity: { duration: 0.7 },
          rotate: { duration: 1.3, ease: EASE, delay: lit ? 0.45 : 0 },
        }}
        className="pointer-events-none absolute"
        style={{
          width: 560,
          height: 760,
          left: LAMP_W / 2 - 280,
          top: BULB_Y + 4,
          transformOrigin: "50% 0%",
          clipPath: "polygon(40% 0, 60% 0, 100% 100%, 0 100%)",
          background:
            "linear-gradient(to bottom, rgba(255,255,255,.6), rgba(255,255,255,.16) 55%, transparent 95%)",
          filter: "blur(16px)",
          mixBlendMode: "screen",
        }}
      />

      {/* shock rings when the light snaps on */}
      {lit &&
        [0, 1, 2].map((n) => (
          <motion.span
            key={n}
            aria-hidden="true"
            className="pointer-events-none absolute -ml-12 -mt-12 size-24 rounded-full border border-white/50"
            style={{ left: LAMP_W / 2, top: BULB_Y }}
            initial={{ scale: 0.2, opacity: 0.8 }}
            animate={{ scale: 11, opacity: 0 }}
            transition={{ duration: 1.8, delay: n * 0.2, ease: "easeOut" }}
          />
        ))}

      {/* lamp body */}
      <svg
        viewBox={`0 0 ${LAMP_W} ${LAMP_H}`}
        className="absolute inset-0 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aurevo-shade-lit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d4d4d8" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>

        {/* table shadow + base */}
        <ellipse cx="130" cy="414" rx="98" ry="10" fill="#000" opacity=".55" />
        <ellipse cx="130" cy="405" rx="66" ry="13" fill="#18181b" />
        <ellipse cx="130" cy="400" rx="66" ry="12" fill="#27272a" />
        <motion.ellipse
          cx="130"
          cy="400"
          rx="60"
          ry="9"
          fill="#ffffff"
          initial={false}
          animate={{ opacity: lit ? 0.22 : 0 }}
          transition={{ duration: 0.8 }}
        />

        {/* stem */}
        <rect x="124" y="190" width="12" height="210" rx="4" fill="#3f3f46" />
        <rect
          x="127"
          y="190"
          width="3"
          height="210"
          fill="#fff"
          opacity=".07"
        />
        <motion.rect
          x="133"
          y="190"
          width="2"
          height="210"
          fill="#ffffff"
          initial={false}
          animate={{ opacity: lit ? 0.6 : 0 }}
          transition={{ duration: 0.8 }}
        />

        {/* socket + bulb */}
        <rect x="118" y="176" width="24" height="16" rx="3" fill="#52525b" />
        <ellipse cx="130" cy={BULB_Y} rx="20" ry="14" fill="#3f3f46" />
        <motion.ellipse
          cx="130"
          cy={BULB_Y}
          rx="20"
          ry="14"
          fill="#ffffff"
          initial={false}
          animate={flicker}
          transition={{ duration: 0.7 }}
        />

        {/* shade */}
        <path
          d="M76 38 L184 38 L236 168 Q130 186 24 168 Z"
          fill="#18181b"
          stroke="#3f3f46"
          strokeWidth="1.5"
        />
        <motion.path
          d="M76 38 L184 38 L236 168 Q130 186 24 168 Z"
          fill="url(#aurevo-shade-lit)"
          initial={false}
          animate={flicker}
          transition={{ duration: 0.7 }}
        />
        {[100, 130, 160].map((x, i) => (
          <line
            key={x}
            x1={x}
            y1="38"
            x2={[62, 130, 198][i]}
            y2="176"
            stroke="#000"
            strokeOpacity=".16"
          />
        ))}
        <path
          d="M76 38 L184 38"
          stroke="#000"
          strokeOpacity=".35"
          strokeWidth="3"
        />
      </svg>

      {/* pull chain */}
      <div className="absolute" style={{ left: 206, top: 172 }}>
        <motion.div
          aria-hidden="true"
          style={{ height: chainH }}
          className="mx-auto w-px bg-gradient-to-b from-zinc-600 to-zinc-300"
        />
        <motion.div
          role="button"
          tabIndex={0}
          aria-label={lit ? "Switch the lamp off" : "Switch the lamp on"}
          onKeyDown={onKey}
          drag="y"
          dragConstraints={{ top: 0, bottom: 46 }}
          dragElastic={0.15}
          dragSnapToOrigin
          style={{ y: pull }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 22) onToggle();
          }}
          onTap={onToggle}
          whileHover={{ scale: 1.15 }}
          className="absolute -left-3.5 top-[54px] grid size-7 cursor-grab place-items-center focus:outline-none active:cursor-grabbing"
        >
          <span className="size-3.5 rounded-full bg-gradient-to-b from-white to-zinc-400 shadow-[0_0_10px_rgba(255,255,255,0.6)]" />
        </motion.div>
      </div>

      {/* hint */}
      <AnimatePresence>
        {!lit && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.35, 0.9, 0.35] }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1,
            }}
            className="pointer-events-none absolute left-0 right-0 text-center text-xs tracking-wide text-zinc-400"
            style={{ top: LAMP_H + 28 }}
          >
            Pull the chain to switch on the light
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* ------------------------------- Field ------------------------------- */

const Field = ({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  right,
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <motion.div
      variants={fadeBlur}
      whileHover={{ x: 3 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="pb-6"
    >
      <motion.label
        animate={{
          color: focused ? "#ffffff" : "#71717a",
          x: focused ? 4 : 0,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="mb-2 block text-[11px] font-semibold uppercase tracking-widest"
      >
        {label}
      </motion.label>

      <div className="relative">
        <input
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          required
          placeholder={placeholder}
          className={`w-full border-b border-white/15 bg-transparent py-2 pl-2 text-sm text-white placeholder-zinc-600 focus:outline-none ${
            right ? "pr-8" : ""
          }`}
        />

        <motion.span
          className="absolute bottom-0 left-0 h-px w-full origin-left bg-white shadow-[0_0_12px_2px_rgba(255,255,255,0.6)]"
          initial={false}
          animate={{ scaleX: focused ? 1 : 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 26 }}
        />

        {right}
      </div>
    </motion.div>
  );
};

/* --------------------------- Animated background --------------------------- */

const Blob = ({ mx, my, depth, className, color, dur, drift }) => {
  const x = useTransform(mx, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(my, [-0.5, 0.5], [-depth, depth]);

  return (
    <motion.div
      style={{ x, y }}
      className={`pointer-events-none absolute rounded-full blur-3xl ${className}`}
    >
      <motion.div
        className={`size-full rounded-full ${color}`}
        animate={{
          x: [0, drift, -drift * 0.6, 0],
          y: [0, -drift * 0.8, drift, 0],
          scale: [1, 1.18, 0.92, 1],
        }}
        transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
};

// deterministic pseudo-random so motes don't jump between renders
const makeMotes = (count) =>
  Array.from({ length: count }, (_, i) => {
    const s = (n) => {
      const v = Math.sin(i * 97.13 + n * 31.7) * 10000;
      return v - Math.floor(v);
    };
    return {
      left: s(1) * 100,
      top: 20 + s(2) * 80,
      size: 1 + s(3) * 2.4,
      dur: 7 + s(4) * 9,
      delay: s(5) * 6,
      sway: (s(6) - 0.5) * 50,
    };
  });

const DustMotes = () => {
  const motes = useMemo(() => makeMotes(34), []);
  return (
    <>
      {motes.map((m, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${m.left}%`,
            top: `${m.top}%`,
            width: m.size,
            height: m.size,
            boxShadow: "0 0 8px 1px rgba(255,255,255,0.5)",
          }}
          animate={{
            y: [0, -160],
            x: [0, m.sway, 0],
            opacity: [0, 0.85, 0],
          }}
          transition={{
            duration: m.dur,
            repeat: Infinity,
            ease: "easeInOut",
            delay: m.delay,
          }}
        />
      ))}
    </>
  );
};

const AuroraBackground = ({ mx, my, px, py, spot }) => {
  const revealMask = useMotionTemplate`radial-gradient(260px circle at ${px}px ${py}px, black, transparent 70%)`;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* night-room base */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-950 to-black" />

      {/* lamp-lit aurora blobs */}
      <Blob
        mx={mx}
        my={my}
        depth={40}
        dur={14}
        drift={60}
        className="-right-16 -top-24 size-[460px]"
        color="bg-white/15"
      />
      <Blob
        mx={mx}
        my={my}
        depth={-30}
        dur={18}
        drift={70}
        className="top-[40%] -left-24 size-[380px]"
        color="bg-zinc-400/15"
      />
      <Blob
        mx={mx}
        my={my}
        depth={55}
        dur={16}
        drift={50}
        className="-bottom-28 right-[15%] size-[420px]"
        color="bg-white/10"
      />

      {/* faint dot grid */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.35) 1px, transparent 1.5px)",
          backgroundSize: "28px 28px",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 80%)",
          maskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 80%)",
        }}
      />

      {/* cursor reveals a brighter grid */}
      <motion.div
        className="absolute inset-0"
        style={{
          opacity: spot,
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.9) 1.4px, transparent 2px)",
          backgroundSize: "28px 28px",
          WebkitMaskImage: revealMask,
          maskImage: revealMask,
        }}
      />

      {/* drifting dust caught in the light */}
      <DustMotes />

      {/* slow pulse rings */}
      <div className="absolute -bottom-40 -right-40 size-[420px]">
        {[0, 1, 2].map((n) => (
          <motion.span
            key={n}
            className="absolute inset-0 rounded-full border border-white/20"
            animate={{ scale: [0.4, 2.2], opacity: [0.6, 0] }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeOut",
              delay: n * 2,
            }}
          />
        ))}
      </div>

      {/* vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.6) 100%)",
        }}
      />
    </div>
  );
};

/* ------------------------------- Page ------------------------------- */

const AuthPage = ({ mode }) => {
  const { login, register } = useAppContext();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [lit, setLit] = useState(readSeen);
  const isDesktop = useIsDesktop();

  const navigate = useNavigate();
  const isLogin = mode === "login";

  /* ---- lamp switch: a circle of light grows from the bulb ---- */
  const reveal = useMotionValue(lit ? 2600 : -140);
  const revealEdge = useTransform(reveal, (v) => v + 150);
  const roomMask = useMotionTemplate`radial-gradient(circle at 50% calc(50% - ${
    LAMP_H / 2 - BULB_Y
  }px), transparent ${reveal}px, #000 ${revealEdge}px)`;

  useEffect(() => {
    const controls = animate(reveal, lit ? 2600 : -140, {
      duration: lit ? 1.8 : 0.9,
      delay: lit ? 0.15 : 0,
      ease: EASE,
    });
    return () => controls.stop();
  }, [lit, reveal]);

  const toggleLamp = () => {
    playClick();
    setLit((v) => {
      if (!v) writeSeen();
      return !v;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }

      navigate("/");
    } catch (err) {
      setError(
        err.message ||
          (mode === "login"
            ? "Invalid Email or Password !!!"
            : "Registration Failed !!"),
      );
    } finally {
      setLoading(false);
    }
  };

  // Cursor spotlight
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const px = useSpring(rawX, { stiffness: 140, damping: 22 });
  const py = useSpring(rawY, { stiffness: 140, damping: 22 });

  const spot = useSpring(0, { stiffness: 80, damping: 20 });

  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);

  const mx = useSpring(mxRaw, { stiffness: 60, damping: 16 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 16 });

  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${px}px ${py}px, rgba(255,255,255,0.09), transparent 65%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();

    rawX.set(e.clientX - r.left);
    rawY.set(e.clientY - r.top);

    mxRaw.set((e.clientX - r.left) / r.width - 0.5);
    myRaw.set((e.clientY - r.top) / r.height - 0.5);
  };

  const onLeave = () => {
    spot.set(0);
    mxRaw.set(0);
    myRaw.set(0);
  };

  const onEnter = (e) => {
    const r = e.currentTarget.getBoundingClientRect();

    px.jump(e.clientX - r.left);
    py.jump(e.clientY - r.top);

    spot.set(1);
  };

  const heading = (isLogin ? "Sign In" : "Create An Account").split(" ");

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-black font-sans text-white">
        {/* Page content – locked until the light is on */}
        <div
          className="flex min-h-screen flex-1"
          aria-hidden={!lit}
          {...(!lit ? { inert: "" } : {})}
        >
          {/* Left Panel */}
          <LoginLeft />

          {/* Right Panel */}
          <div
            onMouseMove={onMove}
            onMouseEnter={onEnter}
            onMouseLeave={onLeave}
            className="relative flex flex-1 items-center justify-center overflow-hidden p-8"
          >
            <AuroraBackground mx={mx} my={my} px={px} py={py} spot={spot} />

            <motion.div
              className="pointer-events-none absolute inset-0"
              style={{ background: spotlight, opacity: spot }}
            />

            {/* Auth Card */}
            <AnimatePresence>
              {lit && (
                <motion.div
                  key="card"
                  initial={{
                    opacity: 0,
                    y: 60,
                    scale: 0.94,
                    filter: "blur(12px)",
                  }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={{
                    opacity: 0,
                    scale: 0.96,
                    transition: { duration: 0.3 },
                  }}
                  transition={{
                    delay: BASE,
                    type: "spring",
                    stiffness: 90,
                    damping: 18,
                  }}
                  className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white/10 p-px shadow-[0_30px_120px_-30px_rgba(255,255,255,0.25)]"
                >
                  {/* light travelling around the card edge */}
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 size-[220%]"
                    style={{
                      x: "-50%",
                      y: "-50%",
                      background:
                        "conic-gradient(from 0deg, transparent 0 62%, rgba(255,255,255,0.95) 80%, transparent 100%)",
                    }}
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 7,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />

                  <div className="relative rounded-[calc(1.5rem-1px)] bg-zinc-950/85 p-10 backdrop-blur-2xl">
                    {/* Heading */}
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={mode}
                        variants={stagger(BASE + 0.1, 0.07)}
                        initial="hidden"
                        animate="show"
                        exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
                        transition={{ duration: 0.2 }}
                        className="mb-10"
                      >
                        <h1 className="mb-1.5 font-sans text-3xl font-medium tracking-tight text-white">
                          {heading.map((w, n) => (
                            <span
                              key={n}
                              className="mr-[0.25em] inline-block overflow-hidden pb-[0.12em] align-bottom"
                            >
                              <motion.span
                                variants={rise}
                                className="inline-block"
                              >
                                {w}
                              </motion.span>
                            </span>
                          ))}
                        </h1>

                        <motion.p
                          variants={fadeBlur}
                          className="text-sm text-zinc-400"
                        >
                          {isLogin
                            ? "Enter your credentials to access Aurevo."
                            : "Register now to access your Aurevo experience."}
                        </motion.p>
                      </motion.div>
                    </AnimatePresence>

                    {/* Error */}
                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{
                            opacity: 0,
                            height: 0,
                            y: -8,
                            filter: "blur(6px)",
                          }}
                          animate={{
                            opacity: 1,
                            height: "auto",
                            y: 0,
                            filter: "blur(0px)",
                          }}
                          exit={{
                            opacity: 0,
                            height: 0,
                            y: -8,
                            filter: "blur(6px)",
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 260,
                            damping: 22,
                          }}
                          className="overflow-hidden"
                        >
                          <div className="mb-6 rounded border border-white/25 bg-white/5 p-3 text-xs text-white">
                            {error}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Form */}
                    <motion.form
                      onSubmit={handleSubmit}
                      variants={stagger(BASE + 0.45, 0.1)}
                      initial="hidden"
                      animate="show"
                      className="flex flex-col"
                    >
                      {/* Full Name */}
                      <AnimatePresence initial={false}>
                        {!isLogin && (
                          <motion.div
                            key="name"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{
                              type: "spring",
                              stiffness: 220,
                              damping: 26,
                            }}
                            className="overflow-hidden"
                          >
                            <Field
                              label="Full Name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="John Doe"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Email */}
                      <Field
                        label="Email Address"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />

                      {/* Password */}
                      <Field
                        label="Password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="●●●●●●●●●●"
                        right={
                          <motion.button
                            type="button"
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            onClick={() => setShowPassword(!showPassword)}
                            whileHover={{ scale: 1.2, rotate: 8 }}
                            whileTap={{ scale: 0.85, rotate: -8 }}
                            transition={{
                              type: "spring",
                              stiffness: 400,
                              damping: 15,
                            }}
                            className="absolute right-2 top-1/2 flex -translate-y-1/2 cursor-pointer items-center justify-center text-zinc-500 transition-colors hover:text-white"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.span
                                key={showPassword ? "off" : "on"}
                                initial={{
                                  opacity: 0,
                                  scale: 0.5,
                                  rotate: -45,
                                }}
                                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                                exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
                                transition={{ duration: 0.15 }}
                                className="flex"
                              >
                                {showPassword ? (
                                  <EyeOffIcon size={16} />
                                ) : (
                                  <EyeIcon size={16} />
                                )}
                              </motion.span>
                            </AnimatePresence>
                          </motion.button>
                        }
                      />

                      {/* Submit Button */}
                      <motion.button
                        variants={fadeBlur}
                        type="submit"
                        disabled={loading}
                        whileHover={
                          loading
                            ? undefined
                            : {
                                y: -4,
                                scale: 1.03,
                                boxShadow:
                                  "0 14px 40px -8px rgba(255,255,255,0.5)",
                              }
                        }
                        whileTap={loading ? undefined : { scale: 0.96, y: 0 }}
                        className="relative mt-2 flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-white via-zinc-200 to-zinc-400 py-2.5 font-semibold text-black shadow-[0_8px_30px_-10px_rgba(255,255,255,0.45)] disabled:opacity-40"
                      >
                        {/* Sheen */}
                        <motion.span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/70"
                          initial={{ x: "-150%" }}
                          whileHover={{ x: "450%" }}
                          transition={{ duration: 0.8, ease: "easeInOut" }}
                        />

                        <AnimatePresence>
                          {loading && (
                            <motion.span
                              initial={{ width: 0, opacity: 0, marginRight: 0 }}
                              animate={{
                                width: 16,
                                opacity: 1,
                                marginRight: 8,
                              }}
                              exit={{ width: 0, opacity: 0, marginRight: 0 }}
                              className="flex overflow-hidden"
                            >
                              <Loader2Icon className="h-4 w-4 shrink-0 animate-spin" />
                            </motion.span>
                          )}
                        </AnimatePresence>

                        <span className="relative">
                          {isLogin ? "Sign In" : "Sign Up"}
                        </span>
                      </motion.button>
                    </motion.form>

                    {/* Footer */}
                    <motion.p
                      initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        delay: BASE + 1.1,
                        duration: 0.6,
                        ease: "easeOut",
                      }}
                      className="mt-8 border-t border-white/10 pt-6 font-sans text-sm text-zinc-400"
                    >
                      {isLogin
                        ? "New To Aurevo ? "
                        : "Already Have An Account ? "}

                      <motion.span
                        className="inline-block"
                        whileHover={{ y: -2, scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 15,
                        }}
                      >
                        <Link
                          to={isLogin ? "/register" : "/login"}
                          className="font-semibold text-white hover:underline"
                        >
                          {isLogin ? "Create An Account" : "Sign In Here"}
                        </Link>
                      </motion.span>
                    </motion.p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* White light cast across the room once the lamp is on */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ opacity: lit ? 1 : 0 }}
          transition={{ duration: 1.4, delay: lit ? 0.6 : 0 }}
          className="pointer-events-none fixed inset-0 z-30"
          style={{
            mixBlendMode: "screen",
            background: isDesktop
              ? "radial-gradient(ellipse 55vw 70vh at 84vw 19vh, rgba(255,255,255,0.16), transparent 70%)"
              : "radial-gradient(ellipse 90vw 50vh at 50% 0%, rgba(255,255,255,0.14), transparent 70%)",
          }}
        />

        {/* Dark room – a hole of light opens from the bulb */}
        <motion.div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black"
          style={{
            maskImage: roomMask,
            WebkitMaskImage: roomMask,
            pointerEvents: lit ? "none" : "auto",
          }}
        />

        {/* The lamp itself */}
        <Lamp lit={lit} onToggle={toggleLamp} isDesktop={isDesktop} />
      </div>
    </MotionConfig>
  );
};

export default AuthPage;
