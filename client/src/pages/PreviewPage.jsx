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
import { RefreshCwIcon } from "lucide-react";
import FullPagePreview from "../components/FullPagePreview";
import { useAppContext } from "../context/AppContext";

/**
 * PreviewPage v2 (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * Data logic is unchanged: load the project by id from AppContext, show a
 * loader until it arrives, then render FullPagePreview. (The unused `data`,
 * `api` and `AlertCircleIcon` imports were removed.)
 *
 * New
 * - Loading: a gyroscope of 3D rings around a spinning cube, on a dot grid
 *   with a 3D grid floor. The scene tilts with the cursor.
 * - If the project takes more than 20 seconds, the loader says so and shows a
 *   "Try again" key that calls loadProject(id) again, so it never spins forever
 *   with no way out.
 */

const SLOW_AFTER_MS = 20000;

const FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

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

function ProjectLoader({ slow, onRetry }) {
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
        role="status"
        aria-live="polite"
        aria-label="Loading preview"
        onMouseMove={onMove}
        className="relative grid h-screen w-screen place-items-center overflow-hidden bg-black px-4 text-white"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
          backgroundSize: "18px 18px, 100% 100%",
        }}
      >
        <style>{`
          @keyframes pv-floor { from { background-position: 0 0, 0 0; } to { background-position: 0 56px, 0 56px; } }
          .pv-floor { animation: pv-floor 2.4s linear infinite; }
          @media (prefers-reduced-motion: reduce) { .pv-floor { animation: none; } }
        `}</style>

        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: spot }} />

        {/* 3D grid floor */}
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
            className="pv-floor absolute -inset-x-[60%] bottom-[-12%] h-[220%]"
            style={{
              transform: "rotateX(68deg)",
              transformOrigin: "50% 100%",
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.28) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-12">
          {/* scene */}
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

          {/* status + beam, or the slow-load notice */}
          <div className="flex min-h-[72px] flex-col items-center gap-4" style={{ perspective: 600 }}>
            <AnimatePresence mode="wait" initial={false}>
              {slow ? (
                <motion.div
                  key="slow"
                  initial={{ opacity: 0, rotateX: -70, y: 8 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: 70, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col items-center gap-4"
                >
                  <p className="text-center text-xs font-medium text-zinc-400">
                    This is taking longer than expected.
                  </p>
                  <motion.button
                    type="button"
                    onClick={onRetry}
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
                </motion.div>
              ) : (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, rotateX: -70, y: 8 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: 70, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col items-center gap-4"
                >
                  <p className="text-xs font-medium text-zinc-400">Loading your project</p>
                  <div className="relative h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
                    <motion.span
                      className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent"
                      animate={{ x: ["-100%", "300%"] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

/* ---------------------------------- page ---------------------------------- */

const PreviewPage = () => {
  const { id } = useParams();
  const { activeProject: project, loadingActiveProject: loading, loadProject } = useAppContext();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (id) {
      loadProject(id);
    }
  }, [id]);

  const waiting = loading || !project;

  // after a while, offer a retry instead of spinning forever
  useEffect(() => {
    if (!waiting) {
      setSlow(false);
      return undefined;
    }
    const t = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [waiting]);

  const retry = () => {
    setSlow(false);
    if (id) loadProject(id);
  };

  if (waiting) {
    return <ProjectLoader slow={slow} onRetry={retry} />;
  }

  return <FullPagePreview files={project.files} />;
};

export default PreviewPage;