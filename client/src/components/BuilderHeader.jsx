import React, { useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  ArrowLeftIcon,
  Code2Icon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  GlobeIcon,
  Loader2Icon,
  LogOutIcon,
} from "lucide-react";

/**
 * BuilderHeader (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * Same props as before. What's new:
 * - Buttons are 3D keycaps: they tilt toward the cursor, show a moving
 *   glare, sit on a thick edge, and physically press down when clicked.
 * - The logo tilts in 3D too, and a spotlight follows the cursor across
 *   the header.
 * - Code/Preview flips like a card; Publish shows a light running along the
 *   bottom edge while it works.
 * - Below md the buttons collapse to icons so the bar never overflows.
 */

/** cursor-driven 3D tilt + glare */
function useTilt(max = 14, glareColor = "rgba(255,255,255,0.25)") {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 320, damping: 20 });
  const sry = useSpring(ry, { stiffness: 320, damping: 20 });
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, ${glareColor}, transparent 62%)`;

  return {
    style: { rotateX: srx, rotateY: sry, transformPerspective: 500 },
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

const VARIANTS = {
  dark: {
    cls: "border-white/20 bg-[#0a0a0a] text-white hover:border-white/60 hover:bg-zinc-900",
    edge: "0 4px 0 0 #3f3f46, 0 10px 20px -8px rgba(255,255,255,0.15)",
    pressed: "0 1px 0 0 #3f3f46, 0 3px 8px -4px rgba(255,255,255,0.1)",
    glare: "rgba(255,255,255,0.22)",
  },
  light: {
    cls: "border-white bg-white text-black hover:bg-zinc-200",
    edge: "0 4px 0 0 #a1a1aa, 0 10px 24px -6px rgba(255,255,255,0.35)",
    pressed: "0 1px 0 0 #a1a1aa, 0 3px 10px -4px rgba(255,255,255,0.25)",
    glare: "rgba(0,0,0,0.14)",
  },
};

/** one 3D keycap button */
function Key({
  icon,
  label,
  children,
  onClick,
  disabled = false,
  active = false,
  primary = false,
  iconOnly = false,
}) {
  const v = VARIANTS[primary || active ? "light" : "dark"];
  const tilt = useTilt(14, v.glare);

  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      {...tilt.handlers}
      style={{ ...tilt.style, transformStyle: "preserve-3d" }}
      initial={false}
      animate={{ boxShadow: v.edge, y: 0 }}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { y: 3, boxShadow: v.pressed }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      className={`group relative inline-flex cursor-pointer items-center justify-center rounded-[10px] border text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-wait disabled:opacity-60 ${v.cls} ${
        iconOnly ? "size-9" : "h-9 gap-1.5 px-2.5 md:px-3.5"
      }`}
    >
      {/* glare follows the cursor */}
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[10px]">
        <motion.span
          className="absolute inset-0"
          style={{ background: tilt.glare }}
        />
      </span>

      {/* content floats above the surface */}
      <span
        className="relative flex items-center gap-1.5"
        style={{ transform: "translateZ(12px)" }}
      >
        {icon}
        {children && (
          <span className="hidden whitespace-nowrap md:inline">{children}</span>
        )}
      </span>
    </motion.button>
  );
}

const BuilderHeader = ({
  projectName,
  version,
  showCode,
  publishing,
  onToggleShowCode,
  onOpenPreview,
  onPublish,
  onDownload,
  onBack,
  onLogout,
}) => {
  const logoTilt = useTilt(22, "rgba(255,255,255,0.3)");
  const mx = useMotionValue(-200);
  const spot = useMotionTemplate`radial-gradient(260px circle at ${mx}px 50%, rgba(255,255,255,0.09), transparent 70%)`;
  const [logoOk, setLogoOk] = useState(true);

  return (
    <header
      onMouseMove={(e) =>
        mx.set(e.clientX - e.currentTarget.getBoundingClientRect().left)
      }
      className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black px-3 text-white md:px-4"
    >
      {/* spotlight + top highlight */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: spot }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
      />

      {/* publishing: a light runs along the bottom edge */}
      <AnimatePresence>
        {publishing && (
          <motion.div
            key="run"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.span
              className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-white to-transparent"
              animate={{ x: ["-100%", "500%"] }}
              transition={{
                duration: 1.3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* left: back, logo, name, version */}
      <div className="relative flex min-w-0 items-center gap-2.5 [perspective:800px]">
        <Key
          icon={
            <motion.span
              whileHover={{ x: -3 }}
              className="grid place-items-center"
            >
              <ArrowLeftIcon size={16} />
            </motion.span>
          }
          label="Back"
          onClick={onBack}
          iconOnly
        />

        <motion.div
          {...logoTilt.handlers}
          style={{ ...logoTilt.style, transformStyle: "preserve-3d" }}
          whileTap={{ scale: 0.9 }}
          className="relative grid size-9 shrink-0 place-items-center rounded-[10px] border border-white/20 bg-white shadow-[0_4px_0_0_#a1a1aa,0_10px_24px_-8px_rgba(255,255,255,0.35)]"
        >
          <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[10px]">
            <motion.span
              className="absolute inset-0"
              style={{ background: logoTilt.glare }}
            />
          </span>
          {logoOk ? (
            <img
              src="/favicon.png"
              alt="Logo"
              onError={() => setLogoOk(false)}
              className="size-6 object-contain"
              style={{ transform: "translateZ(14px)" }}
            />
          ) : (
            <span className="text-sm font-bold text-black">A</span>
          )}
        </motion.div>

        <span className="max-w-[120px] truncate text-sm font-semibold tracking-tight md:max-w-[220px]">
          {projectName}
        </span>
        <span className="rounded-full border border-white/25 bg-white/5 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white/70">
          v{version}
        </span>
      </div>

      {/* right: actions */}
      <div className="relative flex items-center gap-2 md:gap-2.5 [perspective:800px]">
        <Key
          label={showCode ? "Switch to preview" : "Switch to code"}
          onClick={onToggleShowCode}
          active={showCode}
          icon={
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={showCode ? "eye" : "code"}
                initial={{ rotateX: -90, opacity: 0 }}
                animate={{ rotateX: 0, opacity: 1 }}
                exit={{ rotateX: 90, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="grid place-items-center"
              >
                {showCode ? <EyeIcon size={14} /> : <Code2Icon size={14} />}
              </motion.span>
            </AnimatePresence>
          }
        >
          {showCode ? "Preview" : "Code"}
        </Key>

        <Key
          label="Open preview in a new tab"
          onClick={onOpenPreview}
          icon={<ExternalLinkIcon size={14} />}
        >
          Open Preview
        </Key>

        <Key
          label="Publish"
          onClick={onPublish}
          disabled={publishing}
          primary
          icon={
            publishing ? (
              <Loader2Icon size={14} className="animate-spin" />
            ) : (
              <GlobeIcon size={14} />
            )
          }
        >
          {publishing ? "Publishing" : "Publish"}
        </Key>

        <Key
          label="Export"
          onClick={onDownload}
          icon={<DownloadIcon size={14} />}
        >
          Export
        </Key>

        <span
          aria-hidden="true"
          className="mx-0.5 hidden h-6 w-px bg-white/15 sm:block"
        />

        <Key
          label="Sign out"
          onClick={onLogout}
          icon={<LogOutIcon size={14} />}
        >
          Sign Out
        </Key>
      </div>
    </header>
  );
};

export default BuilderHeader;
