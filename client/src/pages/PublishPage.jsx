import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import api from "../api/api";
import FullPagePreview from "../components/FullPagePreview";

/**
 * PublishPage v2 (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * Data logic is unchanged: fetch /api/projects/public/:id, show the site with
 * FullPagePreview, or an error. (The unused `data` import from react-router-dom
 * was removed.)
 *
 * New
 * - Loading: a gyroscope of 3D rings around a spinning cube, on a dot grid
 *   with a 3D grid floor. The scene tilts with the cursor.
 * - Error: a wireframe cube that keeps blowing apart and pulling itself
 *   back together, with a flipping headline and a "Try again" key that
 *   re-runs the request.
 */

const KEY_SHADOW = "0 3px 0 0 #3f3f46";

const FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

/* ---------------------------------- stage ---------------------------------- */

/** black dot-grid page with a spotlight, a 3D floor and a cursor-driven tilt */
function Stage({ children }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useMotionValue(-400);
  const sy = useMotionValue(-400);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-16, 16]), { stiffness: 70, damping: 16 });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [12, -12]), { stiffness: 70, damping: 16 });
  const spot = useMotionTemplate`radial-gradient(380px circle at ${sx}px ${sy}px, rgba(255,255,255,0.10), transparent 70%)`;

  const onMove = (e) => {
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
    sx.set(e.clientX);
    sy.set(e.clientY);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        onMouseMove={onMove}
        className="relative grid h-screen w-screen place-items-center overflow-hidden bg-black px-4 text-white"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
          backgroundSize: "18px 18px, 100% 100%",
        }}
      >
        <style>{`
          @keyframes pp-floor { from { background-position: 0 0, 0 0; } to { background-position: 0 56px, 0 56px; } }
          .pp-floor { animation: pp-floor 2.4s linear infinite; }
          @media (prefers-reduced-motion: reduce) { .pp-floor { animation: none; } }
        `}</style>

        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: spot }} />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] overflow-hidden"
          style={{
            perspective: 420,
            WebkitMaskImage: "linear-gradient(to top, #000 15%, transparent 95%)",
            maskImage: "linear-gradient(to top, #000 15%, transparent 95%)",
          }}
        >
          <div
            className="pp-floor absolute -inset-x-[60%] bottom-[-12%] h-[220%]"
            style={{
              transform: "rotateX(68deg)",
              transformOrigin: "50% 100%",
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.28) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
        </div>

        <div className="relative z-10 flex flex-col items-center">{children({ rotX, rotY })}</div>

        <p className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
          Builder AI
        </p>
      </div>
    </MotionConfig>
  );
}

/* --------------------------------- loading --------------------------------- */

function Gyro({ size, axis, duration, reverse = false }) {
  const spin = axis === "y" ? { rotateY: reverse ? -360 : 360 } : { rotateX: reverse ? -360 : 360 };
  return (
    <motion.div
      aria-hidden="true"
      className="absolute left-1/2 top-1/2"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, transformStyle: "preserve-3d" }}
      animate={spin}
      transition={{ duration, repeat: Infinity, ease: "linear" }}
    >
      {[0, 60, 120].map((a) => (
        <div
          key={a}
          className="absolute inset-0 rounded-full border border-white/40"
          style={{ transform: `rotateX(${a}deg)` }}
        />
      ))}
    </motion.div>
  );
}

function LoadingScene({ rotX, rotY }) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading website" className="flex flex-col items-center gap-12">
      <div className="relative" style={{ perspective: 900 }}>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -ml-[100px] -mt-[100px] size-[200px] rounded-full border border-white/30"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.6, 1.9], opacity: [0.5, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, delay: i * 1.2, ease: "easeOut" }}
          />
        ))}
        <motion.div
          className="relative size-[200px]"
          style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 70, damping: 12 }}
        >
          <Gyro size={200} axis="y" duration={16} />
          <Gyro size={140} axis="x" duration={12} reverse />
          <motion.div
            className="absolute left-1/2 top-1/2 -ml-8 -mt-8 size-16"
            style={{ transformStyle: "preserve-3d" }}
            animate={{ rotateY: 360, rotateX: [-24, 24, -24] }}
            transition={{
              rotateY: { duration: 9, repeat: Infinity, ease: "linear" },
              rotateX: { duration: 6, repeat: Infinity, ease: "easeInOut" },
            }}
          >
            {FACES.map((t) => (
              <div
                key={t}
                className="absolute inset-0 border border-white/70 bg-white/[0.07]"
                style={{ transform: `${t} translateZ(32px)` }}
              />
            ))}
            <motion.div
              className="absolute left-1/2 top-1/2 -ml-3 -mt-3 size-6"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ scale: [1, 1.45, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            >
              {FACES.map((t) => (
                <div
                  key={t}
                  className="absolute inset-0 bg-white"
                  style={{ transform: `${t} translateZ(12px)`, boxShadow: "0 0 22px rgba(255,255,255,0.55)" }}
                />
              ))}
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <p className="text-xs font-medium text-zinc-400">Opening the website</p>
        <div className="relative h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
          <motion.span
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent"
            animate={{ x: ["-100%", "300%"] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- error ---------------------------------- */

/** a cube that blows apart and pulls itself back together */
function BrokenCube() {
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 -ml-10 -mt-10 size-20"
      style={{ transformStyle: "preserve-3d" }}
      animate={{ rotateY: 360, rotateX: [-28, 28, -28] }}
      transition={{
        rotateY: { duration: 14, repeat: Infinity, ease: "linear" },
        rotateX: { duration: 7, repeat: Infinity, ease: "easeInOut" },
      }}
    >
      {FACES.map((t, i) => (
        <div key={t} className="absolute inset-0" style={{ transform: t, transformStyle: "preserve-3d" }}>
          <motion.div
            className="absolute inset-0 border border-white/60 bg-white/[0.05]"
            animate={{ z: [40, 78, 40], opacity: [1, 0.55, 1] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 }}
          />
        </div>
      ))}
    </motion.div>
  );
}

function ErrorScene({ rotX, rotY, message, onRetry }) {
  return (
    <div role="alert" className="flex max-w-sm flex-col items-center text-center">
      <div className="relative mb-10" style={{ perspective: 900 }}>
        <motion.div
          className="relative size-[200px]"
          style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 70, damping: 12 }}
        >
          <Gyro size={200} axis="y" duration={30} />
          <BrokenCube />
        </motion.div>
        {/* flat icon key floating over the cube */}
        <motion.span
          className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border border-white bg-white text-black shadow-[0_4px_0_0_#a1a1aa,0_0_30px_rgba(255,255,255,0.4)]"
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 14 }}
        >
          <AlertCircleIcon size={22} />
        </motion.span>
      </div>

      <div style={{ perspective: 700 }}>
        <motion.h1
          initial={{ opacity: 0, rotateX: -70, y: 10 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="mb-2 text-2xl font-semibold tracking-tight md:text-3xl"
        >
          Website unavailable
        </motion.h1>
      </div>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="mb-7 text-sm leading-relaxed text-zinc-400"
      >
        {message}
      </motion.p>

      <motion.button
        type="button"
        onClick={onRetry}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55 }}
        whileHover={{ y: -2 }}
        whileTap={{ y: 3, boxShadow: "0 0 0 0 #a1a1aa" }}
        style={{ boxShadow: "0 4px 0 0 #a1a1aa, 0 0 30px rgba(255,255,255,0.25)" }}
        className="relative flex cursor-pointer items-center gap-2 overflow-hidden rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        <motion.span
          aria-hidden="true"
          className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-black/10 to-transparent"
          animate={{ x: ["-120%", "380%"] }}
          transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }}
        />
        <span className="relative flex items-center gap-2">
          <RefreshCwIcon size={14} />
          Try again
        </span>
      </motion.button>
    </div>
  );
}

/* ---------------------------------- page ---------------------------------- */

const PublishPage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;

    const fetchPublishProject = async () => {
      try {
        const { data } = await api.get(`/api/projects/public/${id}`);
        if (!cancelled) setProject(data);
      } catch (err) {
        console.error("Failed To Load Public Project:", err);
        if (!cancelled) {
          setError(err?.response?.data?.error || "This website is not available or is not published yet.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPublishProject();
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const retry = () => {
    setError("");
    setLoading(true);
    setAttempt((n) => n + 1);
  };

  if (loading) {
    return <Stage>{(s) => <LoadingScene {...s} />}</Stage>;
  }

  if (error || !project) {
    return (
      <Stage>
        {(s) => <ErrorScene {...s} message={error || "This website is not available or is not published yet."} onRetry={retry} />}
      </Stage>
    );
  }

  return <FullPagePreview files={project.files} />;
};

export default PublishPage;