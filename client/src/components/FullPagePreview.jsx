import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
} from "@codesandbox/sandpack-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { MonitorIcon, RefreshCwIcon, SmartphoneIcon, TabletIcon } from "lucide-react";

import { detectDependencies } from "../utils/sandpackUtils";
import SandpackErrorMonitor from "./SandpackErrorMonitor";

/**
 * FullPagePreview v2 (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * The preview itself is unchanged: same Sandpack setup, files, dependencies
 * and error overlay. In "Full page" mode the site fills the screen with no
 * 3D transform at all, so it renders exactly as before.
 *
 * New
 * - A 3D loading screen (gyroscope + spinning cube) while the preview first
 *   builds; it flips away when Sandpack reports it is done (or after 25s).
 * - A hover dock at the bottom: Full page / Tablet / Mobile / Refresh.
 *   Tablet and Mobile put the site in a floating device frame on a black dot
 *   grid; the frame tilts toward your cursor while you move around it and
 *   straightens when you move onto the screen to use the site.
 *   Esc goes back to Full page.
 */

// Get file content regardless of storage format
const getFileContent = (file) => {
  if (typeof file === "string") return file;
  return file?.content ?? file?.code ?? "";
};

const KEY_SHADOW = "0 3px 0 0 #3f3f46";

const MODES = {
  full: { label: "Full page", Icon: MonitorIcon },
  tablet: { label: "Tablet", Icon: TabletIcon, w: 820, h: 1100, pad: 14, r: 34 },
  mobile: { label: "Mobile", Icon: SmartphoneIcon, w: 390, h: 844, pad: 12, r: 46 },
};

const FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

function useViewport() {
  const [v, setV] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setV({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
}

/* ---------------------------------- loader ---------------------------------- */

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

function PreviewLoader() {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Building preview"
      className="fixed inset-0 z-[60] grid place-items-center bg-black text-white"
      style={{
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
        backgroundSize: "18px 18px, 100% 100%",
        transformPerspective: 1200,
      }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.25, rotateX: 14 }}
      transition={{ duration: 0.55, ease: "easeInOut" }}
    >
      <div className="flex flex-col items-center gap-10">
        <div className="relative" style={{ perspective: 900 }}>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-[90px] -mt-[90px] size-[180px] rounded-full border border-white/30"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.6, 1.9], opacity: [0.5, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, delay: i * 1.2, ease: "easeOut" }}
            />
          ))}
          <div className="relative size-[180px]" style={{ transformStyle: "preserve-3d" }}>
            <Gyro size={180} axis="y" duration={16} />
            <Gyro size={124} axis="x" duration={12} reverse />
            <motion.div
              className="absolute left-1/2 top-1/2 -ml-7 -mt-7 size-14"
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
                  style={{ transform: `${t} translateZ(28px)` }}
                />
              ))}
              <motion.div
                className="absolute left-1/2 top-1/2 -ml-[10px] -mt-[10px] size-5"
                style={{ transformStyle: "preserve-3d" }}
                animate={{ scale: [1, 1.45, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              >
                {FACES.map((t) => (
                  <div
                    key={t}
                    className="absolute inset-0 bg-white"
                    style={{ transform: `${t} translateZ(10px)`, boxShadow: "0 0 22px rgba(255,255,255,0.55)" }}
                  />
                ))}
              </motion.div>
            </motion.div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4">
          <p className="text-xs font-medium text-zinc-400">Building your preview</p>
          <div className="relative h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
            <motion.span
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent"
              animate={{ x: ["-100%", "300%"] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------- Sandpack-aware helpers ------------------------- */

/** tells us when the first build has finished */
function ReadyWatcher({ onReady }) {
  const { sandpack, listen } = useSandpack();

  useEffect(() => {
    if (sandpack.status === "idle") onReady();
  }, [sandpack.status, onReady]);

  useEffect(() => {
    const unsub = listen((msg) => {
      if (msg.type === "done") onReady();
    });
    const timer = setTimeout(onReady, 25000); // never block the page forever
    return () => {
      if (typeof unsub === "function") unsub();
      clearTimeout(timer);
    };
  }, [listen, onReady]);

  return null;
}

function DockKey({ label, active, onClick, children }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ y: 2, boxShadow: "0 0 0 0 #3f3f46" }}
      style={{ boxShadow: active ? "0 3px 0 0 #a1a1aa, 0 0 22px rgba(255,255,255,0.35)" : KEY_SHADOW }}
      className={`grid size-9 cursor-pointer place-items-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        active
          ? "border-white bg-white text-black"
          : "border-white/25 bg-[#0a0a0a] text-zinc-300 hover:border-white hover:bg-white hover:text-black"
      }`}
    >
      {children}
    </motion.button>
  );
}

/** hover dock: a small pill that opens into the controls */
function Dock({ mode, setMode }) {
  const { sandpack } = useSandpack();
  const [hover, setHover] = useState(false);
  const [spin, setSpin] = useState(0);
  const open = hover || mode !== "full";

  const refresh = () => {
    sandpack.dispatch({ type: "refresh" });
    setSpin((s) => s + 360);
  };

  return (
    <div
      className="fixed bottom-0 left-1/2 z-50 -translate-x-1/2 px-8 pb-3 pt-8"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      style={{ perspective: 600 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.div
            key="dock"
            role="toolbar"
            aria-label="Preview controls"
            initial={{ opacity: 0, y: 16, rotateX: -50 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: 16, rotateX: -50 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            style={{ boxShadow: "0 6px 0 0 #18181b, 0 20px 50px -15px rgba(255,255,255,0.25)" }}
            className="flex items-center gap-2 rounded-2xl border border-white/25 bg-black/85 p-2 backdrop-blur-xl"
          >
            {Object.entries(MODES).map(([id, m]) => (
              <DockKey key={id} label={m.label} active={mode === id} onClick={() => setMode(id)}>
                <m.Icon size={16} />
              </DockKey>
            ))}
            <span className="mx-1 h-6 w-px bg-white/15" aria-hidden="true" />
            <DockKey label="Refresh preview" onClick={refresh}>
              <motion.span animate={{ rotate: spin }} transition={{ duration: 0.6, ease: "easeInOut" }} className="grid">
                <RefreshCwIcon size={15} />
              </motion.span>
            </DockKey>
          </motion.div>
        ) : (
          <motion.button
            key="pill"
            type="button"
            aria-label="Open preview controls"
            onClick={() => setHover(true)}
            initial={{ opacity: 0, scaleX: 0.6 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={{ opacity: 0, scaleX: 0.6 }}
            className="block h-1.5 w-14 cursor-pointer rounded-full border border-white/30 bg-black/60 shadow-[0_0_14px_rgba(255,255,255,0.25)] backdrop-blur"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------ main component ------------------------------ */

const FullPagePreview = ({ files = {} }) => {
  const [showErrorOverlay, setShowErrorOverlay] = useState(true);
  const [mode, setMode] = useState("full");
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const viewport = useViewport();

  // Convert project files to Sandpack format
  const sandpackFiles = useMemo(() => {
    const spFiles = {};

    for (const [path, content] of Object.entries(files)) {
      spFiles[path] = {
        code: getFileContent(content),
      };
    }

    return spFiles;
  }, [files]);

  // Detect dependencies from project files
  const dependencies = useMemo(() => {
    return detectDependencies(files);
  }, [files]);

  /* device frame geometry */
  const isDevice = mode !== "full";
  const m = MODES[mode];
  const size = isDevice
    ? {
        w: Math.min(m.w, viewport.w - 48),
        h: Math.min(m.h, viewport.h - 110),
        pad: m.pad,
        r: m.r,
      }
    : { w: viewport.w, h: viewport.h, pad: 0, r: 0 };
  const innerR = Math.max(size.r - size.pad, 0);

  /* cursor tilt + spotlight (device modes only) */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useMotionValue(-400);
  const sy = useMotionValue(-400);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 90, damping: 16 });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 90, damping: 16 });
  const spot = useMotionTemplate`radial-gradient(380px circle at ${sx}px ${sy}px, rgba(255,255,255,0.10), transparent 70%)`;

  const straighten = () => {
    mx.set(0);
    my.set(0);
  };
  const onMove = (e) => {
    if (!isDevice) return;
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
    sx.set(e.clientX);
    sy.set(e.clientY);
  };

  useEffect(() => {
    if (!isDevice) straighten();
  }, [isDevice]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setMode("full");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-screen w-screen overflow-hidden bg-black" onMouseMove={onMove}>
        <SandpackProvider
          template="react"
          files={sandpackFiles}
          customSetup={{ dependencies }}
          options={{
            externalResources: [
              "https://cdn.tailwindcss.com",
              "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
            ],
            logLevel: 0,
          }}
        >
          <SandpackErrorMonitor onErrorChange={setShowErrorOverlay} />
          <ReadyWatcher onReady={onReady} />

          {/* backdrop, only visible around a device frame */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            animate={{ opacity: isDevice ? 1 : 0 }}
            transition={{ duration: 0.4 }}
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
              backgroundSize: "18px 18px, 100% 100%",
            }}
          >
            <motion.div className="absolute inset-0" style={{ background: spot }} />
          </motion.div>

          {/* size readout */}
          <AnimatePresence>
            {isDevice && (
              <motion.div
                key="readout"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{ boxShadow: KEY_SHADOW }}
                className="pointer-events-none fixed left-1/2 top-4 z-40 -translate-x-1/2 rounded-md border border-white/25 bg-black/80 px-3 py-1 text-[11px] font-semibold tabular-nums text-zinc-300"
              >
                {m.label} · {Math.round(size.w - size.pad * 2)} × {Math.round(size.h - size.pad * 2)}
              </motion.div>
            )}
          </AnimatePresence>

          {/* frame: same element in every mode, so the preview never reloads */}
          <div className="absolute inset-0 grid place-items-center" style={{ perspective: 1600 }}>
            <motion.div
              initial={false}
              animate={{ width: size.w, height: size.h, padding: size.pad, borderRadius: size.r }}
              transition={{ type: "spring", stiffness: 140, damping: 22 }}
              style={{ rotateX: rotX, rotateY: rotY, background: "#000" }}
              transformTemplate={(_, generated) =>
                generated === "none" ? "none" : `perspective(1600px) ${generated}`
              }
              className="relative"
            >
              {/* rim glow and bezel edge */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                animate={{ opacity: isDevice ? 1 : 0 }}
                style={{
                  borderRadius: "inherit",
                  boxShadow:
                    "0 0 0 1px rgba(255,255,255,0.3), 0 40px 90px -25px rgba(255,255,255,0.22), 0 10px 0 0 #27272a",
                }}
              />
              <motion.div
                onMouseEnter={straighten}
                animate={{ borderRadius: innerR }}
                transition={{ type: "spring", stiffness: 140, damping: 22 }}
                className="h-full w-full overflow-hidden bg-white"
              >
                <SandpackLayout
                  style={{
                    height: "100%",
                    width: "100%",
                    border: "none",
                    borderRadius: 0,
                    background: "transparent",
                  }}
                >
                  <SandpackPreview
                    showNavigator={false}
                    showRefreshButton={false}
                    showOpenInCodeSandbox={false}
                    showSandpackErrorOverlay={showErrorOverlay}
                    style={{
                      height: "100%",
                      width: "100%",
                      flex: 1,
                      minWidth: 0,
                    }}
                  />
                </SandpackLayout>
              </motion.div>
            </motion.div>
          </div>

          <Dock mode={mode} setMode={setMode} />
        </SandpackProvider>

        <AnimatePresence>{!ready && <PreviewLoader key="loader" />}</AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default FullPagePreview;