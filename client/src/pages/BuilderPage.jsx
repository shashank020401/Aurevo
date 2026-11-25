import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
  FolderTreeIcon,
  GripVerticalIcon,
  MessageSquareIcon,
  XIcon,
} from "lucide-react";

import { useAppContext } from "../context/AppContext";
import BuilderHeader from "../components/BuilderHeader";
import ChatPanel from "../components/ChatPanel";
import FileExplorer from "../components/FileExplorer";
import PreviewPanel from "../components/PreviewPanel";
import AgentProgressDashboard from "../components/AgentProgressDashboard";
import PublishModal from "../components/PublishModal";
import api from "../api/api";
import { exportProjectZip } from "../utils/exportProject";

/**
 * BuilderPage v2 (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * All data logic is unchanged (loading, polling, publish, download).
 *
 * - Black dot-grid backdrop that drifts against the cursor, with a spotlight.
 * - Panels fly in with a 3D flip; the sidebar and the preview sit in glowing
 *   frames that brighten on hover.
 * - Chat / Files tabs are 3D keys with a white key that slides between them,
 *   and the tab content flips when you switch.
 * - Drag the grip between the panels to resize the sidebar (arrow keys work,
 *   double-click resets to 320px).
 * - A status bar at the bottom shows the build state, version, file count and
 *   the open file. A light beam runs along the top while the agent is working
 *   or the site is publishing.
 */

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const SIDE_MIN = 260;
const SIDE_MAX = 560;
const SIDE_DEFAULT = 320;
const KEY_SHADOW = "0 3px 0 0 #3f3f46";

/* ------------------------------- boot screen ------------------------------- */

function BootScreen() {
  return (
    <div
      className="grid h-screen w-full place-items-center bg-black text-white"
      style={{
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.14), transparent 60%)",
        backgroundSize: "18px 18px, 100% 100%",
      }}
    >
      <div className="flex flex-col items-center gap-6">
        <div className="relative size-28" style={{ perspective: 600 }}>
          <motion.div
            className="absolute inset-0"
            style={{ transformStyle: "preserve-3d" }}
            animate={{ rotateY: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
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
        <p className="text-xs text-zinc-500">Opening your project</p>
      </div>
    </div>
  );
}

/* ---------------------------------- tabs ---------------------------------- */

function Tabs({ value, onChange, fileCount }) {
  const items = [
    { id: "chat", label: "Chat", Icon: MessageSquareIcon },
    { id: "files", label: "Files", Icon: FolderTreeIcon, badge: fileCount },
  ];
  return (
    <div
      role="tablist"
      aria-label="Sidebar"
      className="relative flex gap-1 rounded-xl border border-white/15 bg-[#0a0a0a] p-1"
    >
      {items.map(({ id, label, Icon, badge }) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(id)}
            className={`relative flex flex-1 cursor-pointer items-center justify-center rounded-lg py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              on ? "text-black" : "text-zinc-400 hover:text-white"
            }`}
          >
            {on && (
              <motion.span
                layoutId="builder-tab"
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-white shadow-[0_3px_0_0_#a1a1aa,0_0_22px_rgba(255,255,255,0.3)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Icon size={13} />
              {label}
              {badge != null && (
                <span
                  className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                    on ? "bg-black text-white" : "bg-white/10 text-zinc-300"
                  }`}
                >
                  {badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------- status bar -------------------------------- */

function StatusBar({
  label,
  busy,
  failed,
  version,
  fileCount,
  activeFile,
  publishing,
}) {
  return (
    <div className="relative z-10 flex shrink-0 items-center gap-3 border-t border-white/10 px-4 py-1.5 text-[11px] text-zinc-500">
      <span
        className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 font-semibold ${
          failed
            ? "border-white bg-white text-black"
            : "border-white/25 text-white"
        }`}
      >
        {failed ? (
          <XIcon size={10} strokeWidth={3} />
        ) : (
          <span className="relative flex size-2">
            {busy && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-70" />
            )}
            <span
              className={`relative inline-flex size-2 rounded-full ${busy ? "bg-white" : "bg-zinc-400"}`}
            />
          </span>
        )}
        {publishing ? "Publishing" : label}
      </span>
      {version != null && <span className="tabular-nums">v{version}</span>}
      <span className="tabular-nums">
        {fileCount} file{fileCount === 1 ? "" : "s"}
      </span>
      {activeFile && (
        <span
          className="ml-auto hidden max-w-[40%] truncate text-zinc-400 sm:block"
          title={activeFile}
        >
          {activeFile}
        </span>
      )}
    </div>
  );
}

/* ------------------------------ main component ------------------------------ */

const BuilderPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [leftTab, setLeftTab] = useState("chat");
  const [publishing, setPublishing] = useState(false);
  const [publishUrl, setPublishUrl] = useState(null);

  const [sideW, setSideW] = useState(SIDE_DEFAULT);
  const [dragging, setDragging] = useState(false);
  const bodyRef = useRef(null);

  const {
    activeProject,
    loadingActiveProject,
    activeFile,
    showCode,
    setActiveFile,
    setShowCode,
    loadProject,
    logout,
    chatLoading,
    handleChat,
  } = useAppContext();

  /* ---- data logic (unchanged) ---- */

  useEffect(() => {
    if (!id) return;
    loadProject(id);
  }, [id]);

  const handleOpenPreview = () => {
    if (!id) return;
    window.open(`/preview/${id}`, "_blank");
  };

  const handlePublish = async () => {
    if (!id) return;
    setPublishing(true);

    try {
      await api.post(`/api/projects/${id}/publish`);
      const url = `${window.location.origin}/publish/${id}`;
      setPublishUrl(url);
      toast.success("Website Published Successfully!!");
    } catch (err) {
      console.error("Publish Failed:", err);
      toast.error(err?.response?.data?.error || "Publish Failed !!");
    } finally {
      setPublishing(false);
    }
  };

  const handleDownload = () => {
    if (!activeProject) return;
    exportProjectZip(activeProject);
  };

  /* ---- cursor-driven backdrop (hooks must stay above the early return) ---- */

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useMotionValue(-400);
  const sy = useMotionValue(-400);
  const gridX = useSpring(useTransform(mx, [-0.5, 0.5], [14, -14]), {
    stiffness: 60,
    damping: 20,
  });
  const gridY = useSpring(useTransform(my, [-0.5, 0.5], [14, -14]), {
    stiffness: 60,
    damping: 20,
  });
  const spot = useMotionTemplate`radial-gradient(420px circle at ${sx}px ${sy}px, rgba(255,255,255,0.10), transparent 70%)`;

  const onPageMove = (e) => {
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
    sx.set(e.clientX);
    sy.set(e.clientY);
  };

  /* ---- sidebar resize ---- */

  const onHandleDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
  };
  const onHandleMove = (e) => {
    if (!dragging || !bodyRef.current) return;
    const r = bodyRef.current.getBoundingClientRect();
    setSideW(clamp(e.clientX - r.left - 12, SIDE_MIN, SIDE_MAX));
  };
  const onHandleUp = (e) => {
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };
  const onHandleKey = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSideW((w) => clamp(w - 16, SIDE_MIN, SIDE_MAX));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSideW((w) => clamp(w + 16, SIDE_MIN, SIDE_MAX));
    } else if (e.key === "Home" || e.key === "Enter") {
      setSideW(SIDE_DEFAULT);
    }
  };

  if (loadingActiveProject || !activeProject) {
    return <BootScreen />;
  }

  /* ---- derived state ---- */

  const status = activeProject.status;
  const busy = status === "Pending" || status === "Generating";
  const failed = status === "Failed";
  const showProgress = busy || failed;
  const fileCount = Object.keys(activeProject.files || {}).length;
  const statusLabel = failed
    ? "Failed"
    : status === "Pending"
      ? "Planning"
      : busy
        ? "Generating"
        : "Ready";

  const FRAME =
    "rounded-2xl border border-white/20 shadow-[0_20px_60px_-25px_rgba(255,255,255,0.15),0_6px_0_0_#18181b] transition-[border-color,box-shadow] duration-300 hover:border-white/50 hover:shadow-[0_20px_70px_-20px_rgba(255,255,255,0.28),0_6px_0_0_#27272a]";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex h-screen flex-col overflow-hidden bg-black text-white ${
          dragging ? "select-none" : ""
        }`}
        onMouseMove={onPageMove}
      >
        {/* backdrop: grid drifts against the cursor, spotlight follows it */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-10 z-0"
          style={{
            x: gridX,
            y: gridY,
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1px), radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.16), transparent 60%)",
            backgroundSize: "18px 18px, 100% 100%",
          }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background: spot }}
        />

        {/* light beam while the agent works or the site publishes */}
        <AnimatePresence>
          {(busy || publishing) && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-40 h-[2px] overflow-hidden bg-white/10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.span
                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent"
                animate={{ x: ["-100%", "300%"] }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top bar header */}
        <motion.div
          initial={{ opacity: 0, y: -24, rotateX: 40 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ type: "spring", stiffness: 90, damping: 16 }}
          style={{ transformPerspective: 1200, transformOrigin: "50% 0%" }}
          className="relative z-30 px-3 pt-3 [&>*]:rounded-2xl"
        >
          <BuilderHeader
            projectName={activeProject.name}
            version={activeProject.version}
            showCode={showCode}
            publishing={publishing}
            onToggleShowCode={() => setShowCode(!showCode)}
            onOpenPreview={handleOpenPreview}
            onPublish={handlePublish}
            onDownload={handleDownload}
            onBack={() => navigate("/")}
            onLogout={logout}
          />
        </motion.div>

        {/* Main layout */}
        <div
          ref={bodyRef}
          className="relative z-10 flex min-h-0 flex-1 p-3"
          style={{ perspective: 1600 }}
        >
          {/* Left sidebar */}
          <motion.aside
            initial={{ opacity: 0, rotateY: -22, x: -40 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            transition={{
              type: "spring",
              stiffness: 80,
              damping: 16,
              delay: 0.08,
            }}
            style={{ width: sideW, transformOrigin: "left center" }}
            className={`flex shrink-0 flex-col overflow-hidden bg-[#050505] ${FRAME} ${
              dragging ? "pointer-events-none" : ""
            }`}
          >
            <div className="shrink-0 p-2">
              <Tabs
                value={leftTab}
                onChange={setLeftTab}
                fileCount={fileCount}
              />
            </div>

            <div
              className="mx-2 mb-2 min-h-0 flex-1 overflow-hidden rounded-xl bg-white"
              style={{ perspective: 900 }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={leftTab}
                  initial={{
                    opacity: 0,
                    rotateY: leftTab === "chat" ? -18 : 18,
                  }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: leftTab === "chat" ? 18 : -18 }}
                  transition={{ duration: 0.16 }}
                  className="h-full w-full"
                >
                  {leftTab === "chat" ? (
                    <ChatPanel
                      messages={activeProject.messages}
                      onSend={handleChat}
                      loading={chatLoading}
                    />
                  ) : (
                    <FileExplorer
                      files={activeProject.files}
                      activeFile={activeFile}
                      onFileSelect={(path) => {
                        setActiveFile(path);
                        setShowCode(true);
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.aside>

          {/* Resize grip */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            aria-valuemin={SIDE_MIN}
            aria-valuemax={SIDE_MAX}
            aria-valuenow={Math.round(sideW)}
            tabIndex={0}
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            onKeyDown={onHandleKey}
            onDoubleClick={() => setSideW(SIDE_DEFAULT)}
            className="group relative z-20 flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center focus-visible:outline-none"
          >
            <motion.span
              animate={{ scaleY: dragging ? 1.25 : 1 }}
              style={{
                boxShadow: dragging
                  ? "0 0 20px rgba(255,255,255,0.6)"
                  : "0 2px 0 0 #3f3f46",
              }}
              className={`grid h-14 w-3.5 place-items-center rounded-md border transition-colors group-focus-visible:ring-2 group-focus-visible:ring-white ${
                dragging
                  ? "border-white bg-white text-black"
                  : "border-white/25 bg-[#0a0a0a] text-zinc-500 group-hover:border-white group-hover:text-white"
              }`}
            >
              <GripVerticalIcon size={11} />
            </motion.span>
            <AnimatePresence>
              {dragging && (
                <motion.span
                  initial={{ opacity: 0, y: 6, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  style={{ boxShadow: KEY_SHADOW }}
                  className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-white/30 bg-black px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white"
                >
                  {Math.round(sideW)} px
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {/* Preview area */}
          <motion.main
            initial={{ opacity: 0, rotateY: 22, x: 40 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            transition={{
              type: "spring",
              stiffness: 80,
              damping: 16,
              delay: 0.16,
            }}
            style={{ transformOrigin: "right center" }}
            className={`min-w-0 flex-1 overflow-hidden bg-white ${FRAME} ${dragging ? "pointer-events-none" : ""}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={showProgress ? "progress" : "preview"}
                initial={{ opacity: 0, rotateX: 10, scale: 0.98 }}
                animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, rotateX: -10, scale: 0.98 }}
                transition={{ duration: 0.22 }}
                style={{ transformPerspective: 1400 }}
                className="h-full w-full"
              >
                {showProgress ? (
                  <AgentProgressDashboard project={activeProject} />
                ) : (
                  <PreviewPanel
                    project={activeProject}
                    activeFile={activeFile}
                    showCode={showCode}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </motion.main>
        </div>

        {/* Status bar */}
        <StatusBar
          label={statusLabel}
          busy={busy}
          failed={failed}
          version={activeProject.version}
          fileCount={fileCount}
          activeFile={activeFile}
          publishing={publishing}
        />

        {publishUrl && (
          <PublishModal
            publishUrl={publishUrl}
            onClose={() => setPublishUrl(null)}
          />
        )}
      </div>
    </MotionConfig>
  );
};

export default BuilderPage;
