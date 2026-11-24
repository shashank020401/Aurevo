import { useSandpack } from "@codesandbox/sandpack-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  AlertTriangleIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  CopyIcon,
  MinusIcon,
  RotateCcwIcon,
  WifiOffIcon,
} from "lucide-react";

/**
 * SandpackErrorMonitor (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * Same behaviour: calls onErrorChange(false) for network errors and
 * onErrorChange(true) otherwise. Must render inside <SandpackProvider>.
 *
 * NEW: a floating 3D status card (bottom-left of the nearest positioned
 * parent). It tilts toward the cursor, shakes on a new error, flips to
 * show an event log, copies the error message and can shrink to a tile.
 * Pass hud={false} to get the old invisible monitor.
 */

const STATUS = {
  ok: {
    icon: CheckIcon,
    title: "All systems running",
    sub: "No errors in the preview",
  },
  network: {
    icon: WifiOffIcon,
    title: "Network hiccup",
    sub: "Bundler could not be reached. Error overlay hidden.",
  },
  error: {
    icon: AlertTriangleIcon,
    title: "Runtime error",
    sub: "",
  },
};

/** cursor-driven 3D tilt + glare */
function useTilt(max = 7, glareColor = "rgba(255,255,255,0.18)") {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 240, damping: 20 });
  const sry = useSpring(ry, { stiffness: 240, damping: 20 });
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, ${glareColor}, transparent 65%)`;

  return {
    style: { rotateX: srx, rotateY: sry, transformPerspective: 800 },
    glare,
    handlers: {
      onMouseMove: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * 2 * max);
        rx.set(-(py - 0.5) * 2 * max);
        gx.set(px * 100);
        gy.set(py * 100);
      },
      onMouseLeave: () => {
        rx.set(0);
        ry.set(0);
        gx.set(50);
        gy.set(50);
      },
    },
  };
}

/** small raised key */
function Key({ onClick, label, children, dark }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ y: 2, boxShadow: "0 1px 0 0 #52525b" }}
      style={{ boxShadow: dark ? "0 3px 0 0 #52525b" : "0 3px 0 0 #a1a1aa" }}
      className={`grid size-7 cursor-pointer place-items-center rounded-lg border ${
        dark
          ? "border-zinc-600 bg-zinc-900 text-white hover:border-white"
          : "border-zinc-300 bg-white text-black hover:border-black"
      }`}
    >
      {children}
    </motion.button>
  );
}

const SandpackErrorMonitor = ({ onErrorChange, hud = true }) => {
  const { sandpack } = useSandpack();
  const { error } = sandpack;

  // ---- original behaviour, unchanged ----
  useEffect(() => {
    if (error) {
      const msg = error.message || "";
      const isNetworkError =
        msg.includes("Failed To Fetch") ||
        msg.includes("col.csbops.io") ||
        msg.includes("ERR_CONNECTION_TIMED_OUT") ||
        msg.includes("net::ERR");

      if (isNetworkError) {
        onErrorChange(false);
        return;
      }
    }
    onErrorChange(true);
  }, [error, onErrorChange]);

  // ---- HUD state ----
  const message = error?.message || "";
  const status = useMemo(() => {
    if (!error) return "ok";
    const isNetworkError =
      message.includes("Failed To Fetch") ||
      message.includes("col.csbops.io") ||
      message.includes("ERR_CONNECTION_TIMED_OUT") ||
      message.includes("net::ERR");
    return isNetworkError ? "network" : "error";
  }, [error, message]);

  const [events, setEvents] = useState([]);
  const [errorCount, setErrorCount] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [copied, setCopied] = useState(false);
  const sigRef = useRef("ok:");
  const prevStatusRef = useRef("ok");

  useEffect(() => {
    const sig = `${status}:${message}`;
    if (sig === sigRef.current) return;
    const prev = prevStatusRef.current;
    sigRef.current = sig;
    prevStatusRef.current = status;
    if (status === "ok" && prev === "ok") return;

    setEvents((list) =>
      [
        {
          id: `${Date.now()}-${Math.random()}`,
          time: new Date(),
          status,
          message: message || "Recovered, preview is healthy again",
        },
        ...list,
      ].slice(0, 5),
    );
    if (status === "error") {
      setErrorCount((n) => n + 1);
      setMinimized(false);
      setFlipped(false);
    }
  }, [status, message]);

  const tilt = useTilt(7, status === "error" ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.08)");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message || STATUS[status].title);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard blocked */
    }
  };

  if (!hud) return null;

  const cfg = STATUS[status];
  const Icon = cfg.icon;
  const isError = status === "error";
  const front = isError
    ? "border-white/70 bg-black text-white"
    : status === "network"
      ? "border-dashed border-zinc-400 bg-white text-black"
      : "border-zinc-300 bg-white text-black";
  const edge = isError
    ? "0 5px 0 0 #a1a1aa, 0 22px 36px -14px rgba(255,255,255,0.35)"
    : "0 5px 0 0 #d4d4d8, 0 22px 36px -16px rgba(0,0,0,0.55)";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="pointer-events-none absolute bottom-6 left-6 z-30"
        style={{ perspective: 900 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {minimized ? (
            <motion.button
              key="mini"
              type="button"
              aria-label="Show status"
              onClick={() => setMinimized(false)}
              initial={{ opacity: 0, rotateY: -90, scale: 0.8 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: 90, scale: 0.8 }}
              whileHover={{ y: -3, rotateY: 18, rotateX: -10 }}
              whileTap={{ y: 3 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              style={{ boxShadow: edge, transformPerspective: 500 }}
              className={`pointer-events-auto relative grid size-11 cursor-pointer place-items-center rounded-xl border ${front}`}
            >
              <Icon size={18} />
              {isError && (
                <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-white text-[9px] font-bold text-black">
                  {errorCount}
                </span>
              )}
            </motion.button>
          ) : (
            <motion.div
              key={`card-${status}`}
              initial={{ opacity: 0, y: 24, rotateX: -35, scale: 0.94 }}
              animate={
                isError
                  ? { opacity: 1, y: 0, rotateX: 0, scale: 1, x: [0, -8, 8, -5, 5, 0] }
                  : { opacity: 1, y: 0, rotateX: 0, scale: 1 }
              }
              exit={{ opacity: 0, y: 16, rotateX: 20 }}
              transition={{ type: "spring", stiffness: 240, damping: 20 }}
              style={{ transformOrigin: "0% 100%" }}
              className="pointer-events-auto"
            >
              {/* tilt layer */}
              <motion.div
                {...tilt.handlers}
                style={{ ...tilt.style, transformStyle: "preserve-3d" }}
                className="relative h-[148px] w-[300px]"
              >
                {/* flip layer */}
                <motion.div
                  className="relative size-full"
                  style={{ transformStyle: "preserve-3d" }}
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 160, damping: 20 }}
                >
                  {/* FRONT */}
                  <div
                    className={`absolute inset-0 overflow-hidden rounded-2xl border p-3.5 ${front}`}
                    style={{ backfaceVisibility: "hidden", boxShadow: edge }}
                  >
                    {isError && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 opacity-70"
                        style={{
                          backgroundImage:
                            "repeating-linear-gradient(135deg, #fff 0 6px, transparent 6px 12px)",
                        }}
                      />
                    )}
                    <span className="pointer-events-none absolute inset-0">
                      <motion.span
                        className="absolute inset-0"
                        style={{ background: tilt.glare }}
                      />
                    </span>

                    <div className="relative flex items-start gap-3">
                      <motion.div
                        animate={
                          isError
                            ? { rotate: [0, -10, 10, -6, 0] }
                            : status === "ok"
                              ? { scale: [1, 1.08, 1] }
                              : {}
                        }
                        transition={{
                          duration: isError ? 0.6 : 2.4,
                          repeat: isError ? 0 : Infinity,
                        }}
                        className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                          isError
                            ? "bg-white text-black shadow-[0_3px_0_0_#a1a1aa]"
                            : "bg-black text-white shadow-[0_3px_0_0_#52525b]"
                        }`}
                      >
                        <Icon size={17} />
                      </motion.div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold leading-tight">
                          {cfg.title}
                        </p>
                        <p
                          className={`mt-1 text-[11px] leading-snug ${
                            isError ? "font-mono text-zinc-300" : "text-zinc-500"
                          }`}
                          style={{
                            display: "-webkit-box",
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                            wordBreak: "break-word",
                          }}
                        >
                          {isError ? message || "Something went wrong." : cfg.sub}
                        </p>
                      </div>
                    </div>

                    <div className="absolute inset-x-3.5 bottom-3 flex items-center justify-between">
                      <span
                        className={`text-[10px] font-semibold tabular-nums ${
                          isError ? "text-zinc-400" : "text-zinc-400"
                        }`}
                      >
                        {errorCount} error{errorCount === 1 ? "" : "s"} this session
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isError && (
                          <Key dark label="Copy error" onClick={copy}>
                            {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                          </Key>
                        )}
                        <Key dark={isError} label="Show log" onClick={() => setFlipped(true)}>
                          <ChevronsUpDownIcon size={12} />
                        </Key>
                        <Key dark={isError} label="Minimize" onClick={() => setMinimized(true)}>
                          <MinusIcon size={12} />
                        </Key>
                      </div>
                    </div>
                  </div>

                  {/* BACK: event log */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-2xl border border-white/70 bg-black p-3.5 text-white"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                      boxShadow: "0 5px 0 0 #a1a1aa, 0 22px 36px -14px rgba(255,255,255,0.3)",
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-[11px] font-semibold tracking-wide text-zinc-300">
                        Event log
                      </p>
                      <Key dark label="Back" onClick={() => setFlipped(false)}>
                        <RotateCcwIcon size={12} />
                      </Key>
                    </div>

                    {events.length === 0 ? (
                      <p className="mt-6 text-center text-[11px] text-zinc-500">
                        Nothing to report. The preview has been clean.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {events.slice(0, 4).map((ev) => {
                          const EvIcon = STATUS[ev.status].icon;
                          return (
                            <li
                              key={ev.id}
                              className="flex items-center gap-2 rounded-lg bg-white/10 px-2 py-1"
                            >
                              <EvIcon size={11} className="shrink-0" />
                              <span className="min-w-0 flex-1 truncate text-[10.5px] text-zinc-200">
                                {ev.message}
                              </span>
                              <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-zinc-500">
                                {ev.time.toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  second: "2-digit",
                                })}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default SandpackErrorMonitor;