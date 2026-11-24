import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  SandpackCodeEditor,
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
} from "@codesandbox/sandpack-react";

import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";

import {
  BoxIcon,
  LayersIcon,
  MonitorIcon,
  SmartphoneIcon,
  TabletIcon,
} from "lucide-react";

import { detectDependencies } from "../utils/sandpackUtils";
import { useAppContext } from "../context/AppContext";
import SandpackErrorMonitor from "./SandpackErrorMonitor";

/**
 * PreviewPanel (black & white, 3D stage)
 *   npm i framer-motion lucide-react @codesandbox/sandpack-react
 *
 * Same props: project, activeFile, showCode.
 * - The preview lives on a black stage with a glowing perspective floor,
 *   drifting wireframe cubes and a cursor spotlight.
 * - The app frame is a raised 3D slab that tilts toward the cursor.
 * - "Explode" splits the editor and preview apart in depth.
 * - Device keys resize the preview: desktop / tablet / phone.
 */

const DEVICES = [
  { id: "desktop", label: "Desktop", icon: MonitorIcon, width: null },
  { id: "tablet", label: "Tablet", icon: TabletIcon, width: 768 },
  { id: "mobile", label: "Phone", icon: SmartphoneIcon, width: 390 },
];

// Convert project file content into a string
function getFileContent(file) {
  if (typeof file === "string") return file;
  return file?.content ?? file?.code ?? "";
}

// Watches for file edits inside the Sandpack editor
function SandpackFileWatcher({ onLiveFilesChange }) {
  const { sandpack } = useSandpack();
  const { files } = sandpack;

  const { activeProject, updateProjectFiles } = useAppContext();

  useEffect(() => {
    if (!activeProject) return;

    const updatedFiles = {};

    for (const [path, fileObj] of Object.entries(files)) {
      updatedFiles[path] =
        typeof fileObj === "string"
          ? fileObj
          : fileObj?.code ?? "";
    }

    // Sync live files with the parent component
    onLiveFilesChange(updatedFiles);

    // Compare all files, including added and deleted files
    const originalFiles = activeProject.files ?? {};

    const originalPaths = Object.keys(originalFiles);
    const updatedPaths = Object.keys(updatedFiles);

    const hasChanges =
      originalPaths.length !== updatedPaths.length ||
      updatedPaths.some((path) => {
        const originalContent = getFileContent(
          originalFiles[path]
        );

        return originalContent !== updatedFiles[path];
      });

    // Update project files only when actual changes exist
    if (hasChanges) {
      updateProjectFiles(updatedFiles);
    }
  }, [
    files,
    activeProject,
    onLiveFilesChange,
    updateProjectFiles,
  ]);

  return null;
}

/* ------------------------------------------------------------------ */
/* Stage decoration                                                    */
/* ------------------------------------------------------------------ */

/** wireframe cube that tumbles and bobs */
function Cube({ size = 40, duration = 24, delay = 0, className = "" }) {
  const h = size / 2;
  const faces = [
    `rotateY(0deg) translateZ(${h}px)`,
    `rotateY(90deg) translateZ(${h}px)`,
    `rotateY(180deg) translateZ(${h}px)`,
    `rotateY(-90deg) translateZ(${h}px)`,
    `rotateX(90deg) translateZ(${h}px)`,
    `rotateX(-90deg) translateZ(${h}px)`,
  ];

  return (
    <motion.div
      className={`absolute ${className}`}
      style={{ width: size, height: size, perspective: 600 }}
      animate={{ y: [0, -16, 0] }}
      transition={{
        duration: duration / 2.5,
        repeat: Infinity,
        ease: "easeInOut",
        delay,
      }}
    >
      <motion.div
        className="relative size-full"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateX: [0, 360], rotateY: [0, 360] }}
        transition={{ duration, repeat: Infinity, ease: "linear", delay }}
      >
        {faces.map((transform, i) => (
          <span
            key={i}
            className="absolute inset-0 border border-white/25 bg-white/[0.03]"
            style={{ transform }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}

/** dashed ring tilting in 3D */
function Ring({ size = 80, duration = 16, className = "" }) {
  return (
    <motion.span
      className={`absolute rounded-full border border-dashed border-white/25 ${className}`}
      style={{ width: size, height: size, transformPerspective: 500 }}
      animate={{ rotateX: [58, 72, 58], rotateZ: [0, 360] }}
      transition={{ duration, repeat: Infinity, ease: "linear" }}
    />
  );
}

/** everything behind the app frame */
function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* dot grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* top glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255,255,255,0.10), transparent 70%)",
        }}
      />

      {/* perspective floor, scrolls toward the viewer */}
      <div
        className="absolute inset-x-[-50%] bottom-0 h-[50%]"
        style={{
          perspective: 340,
          maskImage: "linear-gradient(to top, black 5%, transparent 90%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 5%, transparent 90%)",
        }}
      >
        <motion.div
          className="absolute inset-0 origin-bottom"
          style={{
            transform: "rotateX(64deg)",
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
          animate={{ backgroundPositionY: ["0px", "44px"] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* floating shapes, pushed to the edges */}
      <Cube size={38} className="left-[3%] top-[10%] opacity-80" />
      <Cube size={24} duration={18} delay={1} className="right-[4%] top-[42%] opacity-70" />
      <Cube size={50} duration={32} delay={0.5} className="bottom-[8%] left-[5%] opacity-60" />
      <Ring size={90} className="right-[3%] top-[6%] opacity-80" />
      <Ring size={56} duration={20} className="bottom-[14%] right-[6%] opacity-70" />

      {/* edge vignette */}
      <div
        className="absolute inset-0"
        style={{ boxShadow: "inset 0 0 90px 10px rgba(0,0,0,0.85)" }}
      />
    </div>
  );
}

/** raised toolbar key */
function Key({ active, onClick, label, children }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ y: 2, boxShadow: "0 1px 0 0 #52525b" }}
      style={{ boxShadow: active ? "0 3px 0 0 #a1a1aa" : "0 3px 0 0 #27272a" }}
      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
        active
          ? "border-white bg-white text-black"
          : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-white"
      }`}
    >
      {children}
    </motion.button>
  );
}


/** monochrome 3D styling for the Sandpack editor (scoped to .bw-editor) */
const EDITOR_CSS = `
.bw-editor { position: relative; }
.bw-editor::before {
  content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none;
  background: radial-gradient(ellipse 70% 30% at 50% 0%, rgba(255,255,255,0.07), transparent 70%);
}

/* tabs: raised keys */
.bw-editor [class*="sp-tabs"] {
  background: #000 !important;
  border-bottom: 1px solid #27272a !important;
  padding: 10px 12px 0 !important;
}
.bw-editor [class*="sp-tabs-scrollable-container"] {
  gap: 8px; padding: 2px 2px 9px !important; margin: 0 !important;
  scrollbar-width: none;
}
.bw-editor [class*="sp-tabs-scrollable-container"]::-webkit-scrollbar { display: none; }
.bw-editor [class*="sp-tab-button"] {
  padding: 6px 13px !important; margin: 0 !important;
  border: 1px solid #27272a !important; border-radius: 10px !important;
  background: #18181b !important; color: #a1a1aa !important;
  font-size: 11px !important; font-weight: 600 !important;
  box-shadow: 0 3px 0 0 #27272a;
  transition: transform .15s ease, box-shadow .15s ease, color .15s ease, border-color .15s ease;
}
.bw-editor [class*="sp-tab-button"]:hover {
  transform: translateY(-2px); color: #fff !important; border-color: #52525b !important;
}
.bw-editor [class*="sp-tab-button"]:active {
  transform: translateY(2px); box-shadow: 0 1px 0 0 #27272a;
}
.bw-editor [class*="sp-tab-button"][data-active="true"] {
  background: #fff !important; color: #000 !important; border-color: #fff !important;
  box-shadow: 0 3px 0 0 #a1a1aa;
}

/* editor body */
.bw-editor .cm-editor { background: #09090b !important; }
.bw-editor .cm-content { padding: 14px 0 !important; }
.bw-editor .cm-gutters {
  background: #09090b !important; border-right: 1px solid #18181b !important; color: #52525b !important;
}
.bw-editor .cm-activeLine { background: rgba(255,255,255,0.05) !important; }
.bw-editor .cm-activeLineGutter { background: rgba(255,255,255,0.05) !important; color: #fff !important; }
.bw-editor .cm-cursor, .bw-editor .cm-dropCursor { border-left-color: #fff !important; }
.bw-editor .cm-selectionBackground,
.bw-editor .cm-focused .cm-selectionBackground { background: rgba(255,255,255,0.22) !important; }

/* slim scrollbars */
.bw-editor .cm-scroller::-webkit-scrollbar { width: 9px; height: 9px; }
.bw-editor .cm-scroller::-webkit-scrollbar-track { background: transparent; }
.bw-editor .cm-scroller::-webkit-scrollbar-thumb {
  background: #3f3f46; border-radius: 9px; border: 2px solid #09090b;
}
.bw-editor .cm-scroller::-webkit-scrollbar-thumb:hover { background: #fff; }

@media (prefers-reduced-motion: reduce) {
  .bw-editor [class*="sp-tab-button"] { transition: none; }
}
`;

/* ------------------------------------------------------------------ */

const PreviewPanel = ({
  project,
  activeFile,
  showCode,
}) => {
  const [showErrorOverlay, setShowErrorOverlay] = useState(true);

  // Keep local state of files that update as the user types
  const [liveFiles, setLiveFiles] = useState(
    project.files ?? {}
  );

  const currentKey = `${project._id}-${project.version}`;

  const [prevProjectKey, setPrevProjectKey] = useState(
    currentKey
  );

  // 3D stage controls
  const [device, setDevice] = useState("desktop");
  const [exploded, setExploded] = useState(false);
  const [tiltOn, setTiltOn] = useState(true);

  // Reset local files when the project or version changes
  useEffect(() => {
    if (prevProjectKey !== currentKey) {
      setPrevProjectKey(currentKey);
      setLiveFiles(project.files ?? {});
    }
  }, [currentKey, prevProjectKey, project.files]);

  // Receive updated files from Sandpack
  const handleLiveFilesChange = useCallback((newFiles) => {
    setLiveFiles((prev) => {
      const prevPaths = Object.keys(prev);
      const newPaths = Object.keys(newFiles);

      const hasChanges =
        prevPaths.length !== newPaths.length ||
        newPaths.some((path) => {
          return getFileContent(prev[path]) !== newFiles[path];
        });

      return hasChanges ? newFiles : prev;
    });
  }, []);

  // Convert liveFiles to Sandpack format
  const sandpackFiles = useMemo(() => {
    const spFiles = {};

    for (const [path, content] of Object.entries(liveFiles)) {
      spFiles[path] = {
        code: getFileContent(content),
        active: path === activeFile,
      };
    }

    return spFiles;
  }, [liveFiles, activeFile]);

  // Detect dependencies using liveFiles
  const dependencies = useMemo(() => {
    return detectDependencies(liveFiles);
  }, [liveFiles]);

  /* ---- 3D tilt + spotlight ---- */
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 120, damping: 20 });
  const sry = useSpring(ry, { stiffness: 120, damping: 20 });
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, rgba(255,255,255,0.09), transparent 60%)`;

  const baseY = exploded ? -16 : 0;
  const baseX = exploded ? 7 : 0;

  useEffect(() => {
    rx.set(baseX);
    ry.set(baseY);
  }, [baseX, baseY, rx, ry]);

  const onStageMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
    if (!tiltOn) return;
    ry.set(baseY + (px - 0.5) * 2 * 3);
    rx.set(baseX - (py - 0.5) * 2 * 2.5);
  };

  const onStageLeave = () => {
    mx.set(-400);
    my.set(-400);
    rx.set(baseX);
    ry.set(baseY);
  };

  const deviceWidth = DEVICES.find((d) => d.id === device)?.width;
  const fileCount = Object.keys(liveFiles).length;
  const isFramed = device !== "desktop";

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-zinc-950">
        {/* toolbar */}
        <div className="relative z-20 flex h-11 shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-black/80 px-3 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-white" />
              <span className="size-2.5 rounded-full border border-zinc-500" />
              <span className="size-2.5 rounded-full border border-zinc-700" />
            </span>
            <span className="truncate rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              {activeFile || "preview"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-1.5 sm:flex">
              {DEVICES.map(({ id, label, icon: Icon }) => (
                <Key
                  key={id}
                  label={label}
                  active={device === id}
                  onClick={() => setDevice(id)}
                >
                  <Icon size={13} />
                </Key>
              ))}
            </div>

            <span className="mx-0.5 hidden h-4 w-px bg-zinc-800 sm:block" />

            <Key
              label="Tilt with cursor"
              active={tiltOn}
              onClick={() => setTiltOn((v) => !v)}
            >
              <BoxIcon size={13} />
              Tilt
            </Key>
            <Key
              label="Explode view"
              active={exploded}
              onClick={() => setExploded((v) => !v)}
            >
              <LayersIcon size={13} />
              Explode
            </Key>
          </div>
        </div>

        {/* 3D stage */}
        <div
          className="relative min-h-0 flex-1"
          style={{ perspective: 1600 }}
          onMouseMove={onStageMove}
          onMouseLeave={onStageLeave}
        >
          <Backdrop />

          {/* cursor spotlight */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: spotlight }}
          />

          <motion.div
            className="relative h-full w-full p-4"
            style={{
              rotateX: srx,
              rotateY: sry,
              transformStyle: "preserve-3d",
            }}
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 160, damping: 22 }}
          >
            <SandpackProvider
              key={currentKey}
              template="react"
              files={sandpackFiles}
              customSetup={{
                dependencies,
              }}
              options={{
                externalResources: [
                  "https://cdn.tailwindcss.com",
                  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
                ],
                classes: {
                  "sp-wrapper": "sp-wrapper",
                  "sp-layout": "sp-layout",
                  "sp-preview": "sp-preview",
                },
                logLevel: 0,
              }}
              theme={{
                colors: {
                  surface1: "#09090b",
                  surface2: "#18181b",
                  surface3: "#27272a",
                  clickable: "#a1a1aa",
                  base: "#e4e4e7",
                  disabled: "#52525b",
                  hover: "#ffffff",
                  accent: "#ffffff",
                  error: "#ffffff",
                  errorSurface: "#27272a",
                },
                syntax: {
                  plain: "#e4e4e7",
                  comment: { color: "#71717a", fontStyle: "italic" },
                  keyword: "#ffffff",
                  tag: "#ffffff",
                  punctuation: "#8b8b94",
                  definition: "#ffffff",
                  property: "#d4d4d8",
                  static: "#a1a1aa",
                  string: "#b4b4bc",
                },
                font: {
                  body: "'Urbanist', system-ui, -apple-system, sans-serif",
                  mono: "'Geist Mono', ui-monospace, monospace",
                  size: "13px",
                  lineHeight: "1.65",
                },
              }}
            >
              <style>{EDITOR_CSS}</style>

              <SandpackFileWatcher
                onLiveFilesChange={handleLiveFilesChange}
              />

              <SandpackErrorMonitor
                onErrorChange={setShowErrorOverlay}
              />

              <SandpackLayout
                style={{
                  height: "100%",
                  width: "100%",
                  border: "none",
                  borderRadius: 0,
                  background: "transparent",
                  overflow: "visible", // keeps the 3D depth intact
                  flexWrap: "nowrap",
                  justifyContent: "center",
                  alignItems: "stretch",
                  gap: exploded ? 28 : 0,
                  transformStyle: "preserve-3d",
                  transition: "gap 0.5s ease",
                }}
              >
                {showCode && (
                  <motion.div
                    className="bw-editor h-full min-w-0 flex-1 overflow-hidden rounded-2xl bg-zinc-950 ring-1 ring-white/15"
                    animate={{
                      z: exploded ? -50 : 0,
                      boxShadow: exploded
                        ? "0 7px 0 0 #52525b, 0 30px 50px -18px rgba(255,255,255,0.18)"
                        : "0 0 0 0 #52525b, 0 0 0 0 rgba(255,255,255,0)",
                    }}
                    transition={{ type: "spring", stiffness: 140, damping: 20 }}
                  >
                    <SandpackCodeEditor
                      showTabs
                      showLineNumbers
                      showInlineErrors
                      wrapContent
                      style={{
                        height: "100%",
                        flex: 1,
                        minWidth: 0,
                      }}
                    />
                  </motion.div>
                )}

                <motion.div
                  className={`h-full min-w-0 overflow-hidden bg-white motion-reduce:transition-none ${
                    isFramed
                      ? "rounded-[28px] border-[5px] border-black"
                      : "rounded-2xl"
                  }`}
                  style={{
                    flex: deviceWidth ? `0 1 ${deviceWidth}px` : "1 1 0%",
                    transition:
                      "flex-basis 0.55s cubic-bezier(.2,.8,.2,1), border-radius 0.4s ease",
                    marginLeft: isFramed && showCode ? 12 : 0,
                    marginRight: isFramed && !showCode ? "auto" : undefined,
                  }}
                  animate={{
                    z: exploded ? 60 : 0,
                    boxShadow: exploded
                      ? "0 8px 0 0 #d4d4d8, 0 36px 60px -18px rgba(255,255,255,0.3)"
                      : isFramed
                        ? "0 6px 0 0 #3f3f46, 0 28px 50px -20px rgba(255,255,255,0.22)"
                        : "0 6px 0 0 #3f3f46, 0 28px 50px -22px rgba(255,255,255,0.18)",
                  }}
                  transition={{ type: "spring", stiffness: 140, damping: 20 }}
                >
                  <SandpackPreview
                    showNavigator={false}
                    showRefreshButton
                    showOpenInCodeSandbox={false}
                    showSandpackErrorOverlay={showErrorOverlay}
                    style={{
                      height: "100%",
                      flex: showCode ? 1 : 2,
                      minWidth: 0,
                    }}
                  />
                </motion.div>
              </SandpackLayout>
            </SandpackProvider>
          </motion.div>
        </div>

        {/* status strip */}
        <div className="relative z-20 flex h-7 shrink-0 items-center justify-between border-t border-zinc-800 bg-black/80 px-3 text-[10px] font-semibold text-zinc-500 backdrop-blur">
          <span className="flex items-center gap-2 text-zinc-300">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-white" />
            </span>
            Live preview
          </span>
          <span className="tabular-nums">
            {fileCount} file{fileCount === 1 ? "" : "s"}
            {project.version != null ? `  ·  v${project.version}` : ""}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
};

export default PreviewPanel;