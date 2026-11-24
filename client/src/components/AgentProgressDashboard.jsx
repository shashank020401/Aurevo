import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { CheckIcon, ClockIcon, FileCodeIcon, LayersIcon, XIcon } from "lucide-react";

/**
 * AgentProgressDashboard v2 (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * Same prop: project { status, error, filesPlanned[{path, description}],
 *                      filesGenerated[path], currentFile }
 *
 * - The whole panel tilts toward the cursor; header, list and tiles sit at
 *   different depths, so it parallaxes as you move.
 * - A spinning 3D core cube sits inside a progress ring. The inner cube grows
 *   as files are finished.
 * - One segment per planned file in the progress bar.
 * - File rows lift and tilt toward the cursor. The file being written is a
 *   glowing white key with a moving shine and a live equalizer.
 * - Planning shows a gyroscope. Failure shakes the core and shows a striped
 *   error panel. Completion locks the ring.
 */

/* --------------------------------- utils --------------------------------- */

const fmtTime = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

const KEY_SHADOW = "0 3px 0 0 #3f3f46";

/* ------------------------------- 3D pieces ------------------------------- */

function Counter({ value }) {
  const mv = useSpring(0, { stiffness: 90, damping: 20 });
  const text = useTransform(mv, (v) => Math.round(v));
  useEffect(() => {
    mv.set(value);
  }, [value, mv]);
  return <motion.span>{text}</motion.span>;
}

/** spinning cube + inner cube that grows with progress, inside a progress ring */
function Core({ pct, state }) {
  const R = 54;
  const C = 2 * Math.PI * R;
  const failed = state === "failed";
  const done = state === "done";

  return (
    <div className="relative grid size-[120px] shrink-0 place-items-center" style={{ perspective: 520 }}>
      {/* slow dashed outer ring */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-dashed border-white/25"
        animate={{ rotate: failed || done ? 0 : 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
      />
      {/* progress ring */}
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
        <motion.circle
          cx="60"
          cy="60"
          r={R}
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={C}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: C * (1 - pct / 100) }}
          transition={{ type: "spring", stiffness: 60, damping: 18 }}
          style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,0.7))" }}
        />
      </svg>

      {/* cube */}
      <motion.div
        className="relative size-[52px]"
        style={{ transformStyle: "preserve-3d" }}
        animate={
          failed
            ? { rotateY: [0, -14, 14, -9, 9, 0], rotateX: -20 }
            : { rotateY: 360, rotateX: [-22, 22, -22] }
        }
        transition={
          failed
            ? { duration: 0.7, repeat: Infinity, repeatDelay: 1.6 }
            : {
                rotateY: { duration: done ? 18 : 9, repeat: Infinity, ease: "linear" },
                rotateX: { duration: 6, repeat: Infinity, ease: "easeInOut" },
              }
        }
      >
        {FACES.map((t, i) => (
          <div
            key={t}
            className={`absolute inset-0 grid place-items-center border ${
              failed ? "border-white/40 bg-white/5" : "border-white/70 bg-white/10"
            }`}
            style={{ transform: `${t} translateZ(26px)` }}
          >
            {i === 0 && failed && <XIcon size={18} />}
            {i === 0 && done && <CheckIcon size={18} />}
          </div>
        ))}
        {/* inner cube: grows with progress */}
        <motion.div
          className="absolute left-1/2 top-1/2 -ml-[13px] -mt-[13px] size-[26px]"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ scale: failed ? 0.35 : 0.25 + (pct / 100) * 0.75 }}
          transition={{ type: "spring", stiffness: 80, damping: 14 }}
        >
          {FACES.map((t) => (
            <div
              key={t}
              className="absolute inset-0 bg-white"
              style={{
                transform: `${t} translateZ(13px)`,
                opacity: failed ? 0.25 : 0.9,
                boxShadow: "0 0 18px rgba(255,255,255,0.5)",
              }}
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

/** gyroscope shown while the plan is still being made */
function Gyro() {
  return (
    <div className="relative size-28" style={{ perspective: 600 }}>
      <motion.div
        className="absolute inset-0"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: 360 }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
      >
        {[0, 60, 120].map((a) => (
          <div
            key={a}
            className="absolute inset-0 rounded-full border border-white/50"
            style={{ transform: `rotateX(${a}deg)` }}
          />
        ))}
      </motion.div>
      <motion.div
        className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_24px_6px_rgba(255,255,255,0.6)]"
        animate={{ scale: [1, 1.5, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

/** three bars that bounce, shown on the file being written */
function Equalizer() {
  return (
    <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      {[0, 0.18, 0.36].map((d) => (
        <motion.span
          key={d}
          className="w-[3px] rounded-sm bg-black"
          animate={{ height: ["25%", "100%", "40%", "85%", "25%"] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: d, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

/* -------------------------------- file row -------------------------------- */

const ROW = {
  hidden: { opacity: 0, rotateX: -70, y: -8 },
  show: { opacity: 1, rotateX: 0, y: 0 },
};

function FileRow({ file, status }) {
  const isActive = status === "active";
  const isDone = status === "done";
  const isFailed = status === "failed";

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 300, damping: 22 });
  const sry = useSpring(ry, { stiffness: 300, damping: 22 });
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, ${
    isActive ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.16)"
  }, transparent 60%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 9);
    rx.set(-(py - 0.5) * 12);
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
    <motion.li
      variants={ROW}
      data-status={status}
      style={{ transformPerspective: 700, transformOrigin: "50% 0%" }}
      className="mb-2"
    >
      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        whileHover={{ scale: 1.025, x: 4 }}
        style={{ rotateX: srx, rotateY: sry, transformPerspective: 700, transformOrigin: "left center" }}
        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
          isActive
            ? "text-black"
            : isFailed
              ? "border border-white/60 text-white"
              : isDone
                ? "border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-white/40"
                : "border border-white/10 text-zinc-500 hover:text-zinc-300"
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="agent-active"
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-xl bg-white shadow-[0_4px_0_0_#a1a1aa,0_0_36px_rgba(255,255,255,0.4)]"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            <motion.span
              className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-black/10 to-transparent"
              animate={{ x: ["-120%", "380%"] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" }}
            />
          </motion.span>
        )}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity group-hover:opacity-100"
          style={{ background: glare }}
        />

        {/* status key */}
        <span
          className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-lg border ${
            isActive
              ? "border-black/80 bg-black text-white"
              : isDone
                ? "border-white bg-white text-black shadow-[0_2px_0_0_#a1a1aa]"
                : isFailed
                  ? "border-white bg-black text-white"
                  : "border-white/20 bg-white/5 text-zinc-600"
          }`}
        >
          {isDone ? (
            <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} className="grid">
              <CheckIcon size={14} strokeWidth={3} />
            </motion.span>
          ) : isFailed ? (
            <XIcon size={14} strokeWidth={3} />
          ) : isActive ? (
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
              className="size-3.5 rounded-full border-2 border-white/30 border-t-white"
            />
          ) : (
            <FileCodeIcon size={13} />
          )}
        </span>

        <span className="relative z-10 min-w-0 flex-1">
          <span className={`block truncate text-xs ${isActive ? "font-bold" : "font-semibold"}`}>
            {file.path}
          </span>
          {file.description && (
            <span
              className={`mt-0.5 block truncate text-[10px] ${
                isActive ? "text-black/55" : "text-zinc-500"
              }`}
            >
              {file.description}
            </span>
          )}
        </span>

        <span className="relative z-10 flex shrink-0 items-center gap-1.5 text-[10px] font-semibold">
          {isActive && (
            <>
              <Equalizer />
              <span>Writing</span>
            </>
          )}
          {isFailed && <span>Stopped</span>}
          {isDone && <span className="text-zinc-500">Done</span>}
          {status === "queued" && <span className="text-zinc-600">Queued</span>}
        </span>
      </motion.div>
    </motion.li>
  );
}

/* ------------------------------- small tiles ------------------------------- */

function Tile({ label, children }) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={{ y: 1 }}
      style={{ boxShadow: KEY_SHADOW }}
      className="rounded-xl border border-white/20 bg-[#0a0a0a] px-3 py-2.5 text-center"
    >
      <p className="text-lg font-semibold leading-none tabular-nums text-white">{children}</p>
      <p className="mt-1.5 text-[10px] text-zinc-500">{label}</p>
    </motion.div>
  );
}

/* ------------------------------ main component ------------------------------ */

export default function AgentProgressDashboard({ project = {} }) {
  const planned = project.filesPlanned || [];
  const completed = project.filesGenerated || [];
  const current = project.currentFile;
  const isFailed = project.status === "failed";
  const isDone = !isFailed && planned.length > 0 && completed.length >= planned.length;
  const state = isFailed ? "failed" : isDone ? "done" : "running";
  const pct = planned.length ? Math.round((completed.length / planned.length) * 100) : 0;

  const title = isFailed
    ? "Generation failed"
    : isDone
      ? "Build complete"
      : project.status === "pending" || planned.length === 0
        ? "Planning architecture"
        : "Building your app";
  const subtitle = isFailed
    ? "The build stopped before every file was written."
    : isDone
      ? `${planned.length} file${planned.length === 1 ? "" : "s"} written.`
      : "Writing a production-ready React codebase.";

  /* elapsed time */
  const [secs, setSecs] = useState(0);
  const running = !isFailed && !isDone;
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  /* cursor-driven tilt and spotlight */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useMotionValue(-300);
  const sy = useMotionValue(-300);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), { stiffness: 120, damping: 18 });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 18 });
  const spot = useMotionTemplate`radial-gradient(260px circle at ${sx}px ${sy}px, rgba(255,255,255,0.11), transparent 70%)`;
  const cardRef = useRef(null);

  const onMove = (e) => {
    const r = cardRef.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
    sx.set(e.clientX - r.left);
    sy.set(e.clientY - r.top);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
    sx.set(-300);
    sy.set(-300);
  };

  /* keep the active file in view inside the list only (no page scroll) */
  const listRef = useRef(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list || !current) return;
    const el = list.querySelector('[data-status="active"]');
    if (!el) return;
    const top = el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2;
    list.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [current, completed.length]);

  const rows = useMemo(
    () =>
      planned.map((file) => {
        let status = "queued";
        if (completed.includes(file.path)) status = "done";
        else if (current === file.path) status = isFailed ? "failed" : "active";
        return { file, status };
      }),
    [planned, completed, current, isFailed],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="flex h-full w-full items-center justify-center overflow-y-auto bg-black p-4 text-white md:p-10"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
          backgroundSize: "18px 18px, 100% 100%",
          perspective: 1400,
        }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <motion.div
          ref={cardRef}
          initial={{ opacity: 0, rotateX: 28, y: 40, scale: 0.94 }}
          animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 70, damping: 16 }}
          style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
          className="relative w-full max-w-xl"
        >
          {/* glass panel (kept separate so the 3D layers above it aren't clipped) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-3xl border border-white/20 bg-[#050505]/90 shadow-[0_30px_80px_-20px_rgba(255,255,255,0.12),0_8px_0_0_#27272a]"
          >
            <motion.div className="absolute inset-0" style={{ background: spot }} />
            {running && planned.length > 0 && (
              <motion.div
                className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-white/[0.05] to-transparent"
                animate={{ y: ["-100%", "700%"] }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
              />
            )}
          </div>

          <div className="relative p-5 md:p-7" style={{ transformStyle: "preserve-3d" }}>
            {/* header, floats forward */}
            <motion.div style={{ z: 40 }} className="mb-6 flex items-center gap-5">
              {planned.length === 0 && !isFailed ? <Gyro /> : <Core pct={pct} state={state} />}
              <div className="min-w-0 flex-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.h2
                    key={title}
                    initial={{ opacity: 0, y: 8, rotateX: -40 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    exit={{ opacity: 0, y: -8, rotateX: 40 }}
                    transition={{ duration: 0.2 }}
                    className="text-lg font-semibold tracking-tight md:text-xl"
                  >
                    {title}
                  </motion.h2>
                </AnimatePresence>
                <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>
                {planned.length > 0 && (
                  <p className="mt-3 flex items-end gap-1 leading-none">
                    <span className="text-5xl font-extralight tabular-nums tracking-tighter md:text-6xl">
                      <Counter value={pct} />
                    </span>
                    <span className="pb-1.5 text-lg font-light text-zinc-500">%</span>
                  </p>
                )}
              </div>
            </motion.div>

            {/* error */}
            <AnimatePresence>
              {isFailed && project.error && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, rotateX: -50, height: 0 }}
                  animate={{ opacity: 1, rotateX: 0, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{
                    z: 24,
                    transformPerspective: 700,
                    backgroundImage:
                      "repeating-linear-gradient(135deg, rgba(255,255,255,0.07) 0 8px, transparent 8px 16px)",
                  }}
                  className="mb-6 overflow-hidden rounded-xl border border-white bg-black"
                >
                  <div className="p-4">
                    <p className="text-[11px] font-semibold text-zinc-400">What went wrong</p>
                    <p className="mt-1 break-words text-sm font-medium text-white">{project.error}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* segmented progress: one segment per planned file */}
            {planned.length > 0 && !isFailed && (
              <motion.div style={{ z: 28 }} className="mb-6">
                <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-zinc-500">
                  <span>Progress</span>
                  <span className="tabular-nums text-zinc-300">
                    {completed.length} of {planned.length} files
                  </span>
                </div>
                <div className="flex h-2 gap-[3px]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  {planned.map((f, i) => {
                    const d = completed.includes(f.path);
                    const a = current === f.path && !d;
                    return (
                      <motion.span
                        key={f.path}
                        className="h-full flex-1 origin-bottom rounded-sm"
                        initial={{ scaleY: 0.2, background: "rgba(255,255,255,0.12)" }}
                        animate={{
                          scaleY: d || a ? 1 : 0.55,
                          background: d ? "#ffffff" : a ? "#a1a1aa" : "rgba(255,255,255,0.12)",
                          boxShadow: d ? "0 0 10px rgba(255,255,255,0.6)" : "0 0 0 rgba(0,0,0,0)",
                          opacity: a ? [1, 0.4, 1] : 1,
                        }}
                        transition={{
                          delay: Math.min(i * 0.02, 0.4),
                          opacity: a ? { duration: 1.1, repeat: Infinity } : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* file list */}
            {planned.length > 0 ? (
              <motion.div style={{ z: 14 }}>
                <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                  <LayersIcon size={12} />
                  Planned files
                </p>
                <div
                  ref={listRef}
                  className="relative max-h-[340px] overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  style={{
                    WebkitMaskImage:
                      "linear-gradient(to bottom, transparent 0, #000 12px, #000 calc(100% - 20px), transparent 100%)",
                    maskImage:
                      "linear-gradient(to bottom, transparent 0, #000 12px, #000 calc(100% - 20px), transparent 100%)",
                  }}
                >
                  <motion.ul
                    initial="hidden"
                    animate="show"
                    variants={{ show: { transition: { staggerChildren: 0.05 } } }}
                    className="py-2 pl-1"
                  >
                    {rows.map(({ file, status }) => (
                      <FileRow key={file.path} file={file} status={status} />
                    ))}
                  </motion.ul>
                </div>

                {/* stat keys */}
                <motion.div style={{ z: 20 }} className="mt-5 grid grid-cols-3 gap-2.5">
                  <Tile label="Written">{completed.length}</Tile>
                  <Tile label="Remaining">{Math.max(planned.length - completed.length, 0)}</Tile>
                  <Tile label="Elapsed">
                    <span className="inline-flex items-center gap-1.5">
                      <ClockIcon size={13} className="text-zinc-500" />
                      {fmtTime(secs)}
                    </span>
                  </Tile>
                </motion.div>
              </motion.div>
            ) : (
              !isFailed && (
                <motion.div style={{ z: 14 }} className="flex flex-col items-center gap-1 py-2 text-center">
                  <p className="text-xs text-zinc-400">
                    Reading your requirements and designing the project structure.
                  </p>
                  <p className="text-[11px] tabular-nums text-zinc-600">{fmtTime(secs)}</p>
                </motion.div>
              )
            )}
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}