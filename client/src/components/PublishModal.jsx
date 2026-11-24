import React, { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  LockIcon,
  XIcon,
} from "lucide-react";

/**
 * PublishModal v2 (black & white, 3D)
 *   npm i framer-motion lucide-react react-hot-toast
 *
 * Same props: publishUrl, onClose. Still positioned with `absolute inset-0`
 * (change to `fixed` if the parent is not `relative`).
 *
 * - Opens with one burst: a 3D wireframe globe spins up, pulse rings spread
 *   out and a ring of particles flies toward you.
 * - The card tilts toward the cursor; the globe, link bar and buttons sit at
 *   different depths so they parallax.
 * - The link sits in a browser-style bar. Copy turns into a pressed white key
 *   that confirms with a check.
 * - Click the backdrop or press Esc to close.
 */

const KEY_SHADOW = "0 3px 0 0 #3f3f46";

/* ------------------------------ hero pieces ------------------------------ */

const MERIDIANS = [0, 30, 60, 90, 120, 150];
const LATS = [-60, -30, 0, 30, 60];

/** wireframe globe built from CSS 3D rings */
function Globe() {
  const R = 44;
  return (
    <div className="relative size-[88px]" style={{ perspective: 700 }}>
      <div
        className="absolute inset-0"
        style={{ transformStyle: "preserve-3d", transform: "rotateX(-22deg)" }}
      >
        <motion.div
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d" }}
          initial={{ rotateY: -200, scale: 0.2, opacity: 0 }}
          animate={{ rotateY: 360, scale: 1, opacity: 1 }}
          transition={{
            rotateY: { duration: 14, repeat: Infinity, ease: "linear" },
            scale: { type: "spring", stiffness: 90, damping: 12 },
            opacity: { duration: 0.3 },
          }}
        >
          {MERIDIANS.map((a) => (
            <div
              key={a}
              className="absolute inset-0 rounded-full border border-white/55"
              style={{ transform: `rotateY(${a}deg)` }}
            />
          ))}
          {LATS.map((l) => {
            const rad = (l * Math.PI) / 180;
            const r = R * Math.cos(rad);
            const y = R * Math.sin(rad);
            return (
              <div
                key={l}
                className={`absolute left-1/2 top-1/2 rounded-full border ${
                  l === 0 ? "border-white/80" : "border-white/30"
                }`}
                style={{
                  width: r * 2,
                  height: r * 2,
                  marginLeft: -r,
                  marginTop: -r,
                  transform: `translateY(${y}px) rotateX(90deg)`,
                }}
              />
            );
          })}
          <div className="absolute left-1/2 top-1/2 size-3 -ml-1.5 -mt-1.5 rounded-full bg-white shadow-[0_0_28px_8px_rgba(255,255,255,0.55)]" />
        </motion.div>
      </div>
    </div>
  );
}

/** rings that spread out from the globe */
function Pulses() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-[88px] -ml-11 -mt-11 rounded-full border border-white/40"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, 3.2], opacity: [0.5, 0] }}
          transition={{
            duration: 3.6,
            repeat: Infinity,
            delay: i * 1.2,
            ease: "easeOut",
          }}
        />
      ))}
    </>
  );
}

/** one-time burst when the modal opens */
function Burst() {
  const parts = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const ang = (i / 22) * Math.PI * 2;
        const dist = 90 + (i % 4) * 26;
        return {
          i,
          x: Math.cos(ang) * dist,
          y: Math.sin(ang) * dist * 0.7,
          z: ((i * 53) % 160) - 40,
          s: 3 + (i % 3) * 2,
          rot: (i * 47) % 360,
        };
      }),
    [],
  );
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2"
      style={{ transformStyle: "preserve-3d" }}
    >
      {parts.map((p) => (
        <motion.span
          key={p.i}
          className="absolute bg-white"
          style={{ width: p.s, height: p.s }}
          initial={{ x: 0, y: 0, z: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{
            x: p.x,
            y: p.y,
            z: p.z,
            opacity: 0,
            scale: 0.3,
            rotate: p.rot,
          }}
          transition={{ duration: 1.3, delay: 0.25, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

/* --------------------------------- bits --------------------------------- */

function Tile({ label, children }) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      style={{ boxShadow: KEY_SHADOW }}
      className="rounded-xl border border-white/20 bg-[#0a0a0a] px-3 py-2.5 text-center"
    >
      <p className="flex items-center justify-center gap-1.5 text-sm font-semibold leading-none text-white">
        {children}
      </p>
      <p className="mt-1.5 text-[10px] text-zinc-500">{label}</p>
    </motion.div>
  );
}

/* ------------------------------ main component ------------------------------ */

const PublishModal = ({ publishUrl, onClose }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  const cardRef = useRef(null);
  const copyRef = useRef(null);

  // cursor tilt + spotlight
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useMotionValue(-300);
  const sy = useMotionValue(-300);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), {
    stiffness: 120,
    damping: 18,
  });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), {
    stiffness: 120,
    damping: 18,
  });
  const spot = useMotionTemplate`radial-gradient(240px circle at ${sx}px ${sy}px, rgba(255,255,255,0.11), transparent 70%)`;

  const onMove = (e) => {
    const r = cardRef.current?.getBoundingClientRect();
    if (!r) return;
    mx.set(Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)));
    my.set(Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)));
    sx.set(e.clientX - r.left);
    sy.set(e.clientY - r.top);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
    sx.set(-300);
    sy.set(-300);
  };

  // Esc closes, focus lands on the main action, timer is cleaned up
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    copyRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer.current);
    };
  }, [onClose]);

  const handleCopyLink = async () => {
    if (!publishUrl) return;
    try {
      await navigator.clipboard.writeText(publishUrl);
      toast.success("Public link copied to clipboard");
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy the link. Select it and copy manually.");
    }
  };

  const host = (() => {
    try {
      return new URL(publishUrl).host;
    } catch {
      return publishUrl || "";
    }
  })();

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-4 backdrop-blur-sm"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
          backgroundSize: "18px 18px, 100% 100%",
          perspective: 1400,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        onClick={onClose}
      >
        <motion.div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-title"
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, rotateX: 32, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 80, damping: 15 }}
          style={{
            rotateX: rotX,
            rotateY: rotY,
            transformStyle: "preserve-3d",
          }}
          className="relative w-full max-w-md"
        >
          {/* glass panel, separate so the floating layers are not clipped */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-3xl border border-white/20 bg-[#050505]/95 shadow-[0_30px_80px_-20px_rgba(255,255,255,0.14),0_8px_0_0_#27272a]"
          >
            <motion.div
              className="absolute inset-0"
              style={{ background: spot }}
            />
          </div>

          <div
            className="relative p-6 md:p-7"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* close */}
            <motion.button
              type="button"
              aria-label="Close"
              onClick={onClose}
              whileHover={{ y: -1 }}
              whileTap={{ y: 2, boxShadow: "0 0 0 0 #3f3f46" }}
              style={{ z: 90, boxShadow: "0 2px 0 0 #3f3f46" }}
              className="absolute right-4 top-4 grid size-7 cursor-pointer place-items-center rounded-lg border border-white/20 bg-[#0a0a0a] text-zinc-300 transition-colors hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <XIcon size={14} />
            </motion.button>

            {/* hero: globe floats furthest forward */}
            <motion.div
              style={{ z: 60, transformStyle: "preserve-3d" }}
              className="pointer-events-none relative mb-6 flex h-36 items-center justify-center"
            >
              <Pulses />
              <Burst />
              <Globe />
            </motion.div>

            {/* title */}
            <motion.div style={{ z: 34 }} className="mb-6 text-center">
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-white" />
                </span>
                Live
              </span>
              <h3
                id="publish-title"
                className="text-2xl font-semibold tracking-tight md:text-[28px]"
              >
                Your website is live
              </h3>
              <p className="mx-auto mt-1.5 max-w-xs text-sm text-zinc-500">
                Anyone with the link below can view your published site.
              </p>
            </motion.div>

            {/* link bar */}
            <motion.div style={{ z: 26 }} className="mb-3">
              <label
                htmlFor="publish-link"
                className="mb-1.5 block text-[11px] font-medium text-zinc-500"
              >
                Published link
              </label>
              <div
                style={{ boxShadow: KEY_SHADOW }}
                className="flex items-center gap-2 rounded-xl border border-white/25 bg-[#0a0a0a] py-1.5 pl-3 pr-1.5 transition-colors focus-within:border-white"
              >
                <LockIcon size={13} className="shrink-0 text-zinc-500" />
                <input
                  id="publish-link"
                  type="text"
                  readOnly
                  value={publishUrl || ""}
                  title={host}
                  onFocus={(e) => e.target.select()}
                  className="min-w-0 flex-1 bg-transparent py-1 text-sm text-white caret-white outline-none"
                />
                <motion.button
                  type="button"
                  aria-label="Copy link"
                  onClick={handleCopyLink}
                  whileTap={{ scale: 0.9 }}
                  className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg bg-white/10 text-zinc-300 transition-colors hover:bg-white hover:text-black"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={copied ? "ok" : "copy"}
                      initial={{ scale: 0.4, rotate: -40, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      exit={{ scale: 0.4, rotate: 40, opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      className="grid"
                    >
                      {copied ? (
                        <CheckIcon size={13} strokeWidth={3} />
                      ) : (
                        <CopyIcon size={13} />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </div>
            </motion.div>

            {/* actions */}
            <motion.div style={{ z: 38 }} className="mb-5 flex gap-2.5">
              <motion.button
                ref={copyRef}
                type="button"
                onClick={handleCopyLink}
                whileHover={{ y: -2 }}
                whileTap={{ y: 3, boxShadow: "0 0 0 0 #a1a1aa" }}
                style={{
                  boxShadow:
                    "0 4px 0 0 #a1a1aa, 0 0 30px rgba(255,255,255,0.25)",
                }}
                className="relative flex flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-white py-2.5 text-xs font-semibold text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-black/10 to-transparent"
                  animate={{ x: ["-120%", "380%"] }}
                  transition={{
                    duration: 2.4,
                    repeat: Infinity,
                    repeatDelay: 1.6,
                    ease: "easeInOut",
                  }}
                />
                <span className="relative flex items-center gap-2">
                  {copied ? (
                    <CheckIcon size={14} strokeWidth={3} />
                  ) : (
                    <CopyIcon size={14} />
                  )}
                  {copied ? "Copied" : "Copy link"}
                </span>
              </motion.button>
              <motion.button
                type="button"
                onClick={() =>
                  publishUrl &&
                  window.open(publishUrl, "_blank", "noopener,noreferrer")
                }
                whileHover={{ y: -2 }}
                whileTap={{ y: 3, boxShadow: "0 0 0 0 #3f3f46" }}
                style={{ boxShadow: "0 4px 0 0 #3f3f46" }}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#0a0a0a] py-2.5 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ExternalLinkIcon size={14} />
                Open site
              </motion.button>
            </motion.div>

            {/* info tiles */}
            <motion.div style={{ z: 18 }} className="grid grid-cols-3 gap-2.5">
              <Tile label="Status">Live</Tile>
              <Tile label="Visibility">Public</Tile>
              <Tile label="Access">Anyone</Tile>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </MotionConfig>
  );
};

export default PublishModal;
