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
import {
  BracesIcon,
  CheckIcon,
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  ClockIcon,
  CopyIcon,
  FileCodeIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
  HashIcon,
  ImageIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";

/**
 * FileExplorer v3 (black & white, 3D, "wow")
 *   npm i framer-motion lucide-react
 *
 * Same props: files (object keyed by path), activeFile, onFileSelect(path).
 *
 * New in v3
 * - Black glass panel with a dot grid and a spotlight that follows the cursor.
 * - A real 3D cube emblem that spins and tilts in the header.
 * - "Dock" depth effect: rows near the cursor lift toward you in 3D, slide
 *   right and grow, and the ones further away settle back.
 * - The active file is a glowing white key with a moving shine; it slides
 *   from file to file.
 * - Search sits inside a rotating light beam while it is focused.
 * - Rows flip in like cards; the list fades at the top and bottom edges.
 * - "Type mix" bar at the bottom: file types as grayscale segments + lines.
 * - Everything from v2 is kept: keyboard control (↑ ↓ ← → Home End / Esc),
 *   recent keys, copy path, line counts, search highlight, auto-reveal.
 */

/* ------------------------------- tree utils ------------------------------- */

function buildTree(paths) {
  const root = [];

  for (const filePath of [...paths].sort()) {
    const parts = filePath.split("/").filter(Boolean);
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const isLast = i === parts.length - 1;
      const fullPath = "/" + parts.slice(0, i + 1).join("/");

      let existing = current.find((node) => node.name === name);

      if (!existing) {
        existing = { name, path: fullPath, isDir: !isLast, children: [] };
        current.push(existing);
      } else if (!isLast) {
        existing.isDir = true;
      }

      current = existing.children;
    }
  }

  return root;
}

const dirPaths = (nodes) =>
  nodes.flatMap((n) => (n.isDir ? [n.path, ...dirPaths(n.children)] : []));

const countFiles = (node) =>
  node.isDir ? node.children.reduce((sum, c) => sum + countFiles(c), 0) : 1;

function indexNodes(nodes, map = new Map()) {
  nodes.forEach((n) => {
    map.set(n.path, n);
    indexNodes(n.children, map);
  });
  return map;
}

function filterTree(nodes, q) {
  if (!q) return nodes;
  return nodes
    .map((n) => (n.isDir ? { ...n, children: filterTree(n.children, q) } : n))
    .filter((n) =>
      n.isDir ? n.children.length > 0 : n.path.toLowerCase().includes(q),
    );
}

// visible rows in order, for keyboard navigation
function flatten(nodes, collapsed, forceOpen, out = []) {
  nodes.forEach((n) => {
    out.push(n.path);
    if (n.isDir && (forceOpen || !collapsed.has(n.path))) {
      flatten(n.children, collapsed, forceOpen, out);
    }
  });
  return out;
}

const extOf = (name) => (name.includes(".") ? name.split(".").pop() : "");

const lineCount = (value) => {
  const text =
    typeof value === "string" ? value : (value?.code ?? value?.content ?? "");
  return text ? text.split("\n").length : null;
};

function getFileIcon(name) {
  const p = { size: 14, className: "shrink-0" };
  switch (extOf(name).toLowerCase()) {
    case "jsx":
    case "js":
    case "tsx":
    case "ts":
    case "html":
      return <FileCodeIcon {...p} />;
    case "json":
      return <BracesIcon {...p} />;
    case "css":
      return <HashIcon {...p} />;
    case "png":
    case "jpg":
    case "jpeg":
    case "svg":
    case "webp":
    case "gif":
      return <ImageIcon {...p} />;
    default:
      return <FileTextIcon {...p} />;
  }
}

/** underline the part of the name that matches the search */
function Highlight({ text, q }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="font-bold underline decoration-2 underline-offset-2">
        {text.slice(i, i + q.length)}
      </span>
      {text.slice(i + q.length)}
    </>
  );
}

/* ------------------------------ 3D helpers ------------------------------ */

/** 0..1: how close the cursor is to this row (drives the dock depth effect) */
function useDock(mouseY, ref) {
  const raw = useTransform(mouseY, (y) => {
    const el = ref.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.max(0, 1 - Math.abs(y - (r.top + r.height / 2)) / 90);
  });
  return useSpring(raw, { stiffness: 320, damping: 26 });
}

const CUBE_FACES = [
  "rotateY(0deg)",
  "rotateY(180deg)",
  "rotateY(90deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

/** a small spinning CSS 3D cube */
function Cube() {
  return (
    <div className="size-7 shrink-0" style={{ perspective: 240 }}>
      <motion.div
        className="relative size-full"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: 360, rotateX: [-18, 18, -18] }}
        transition={{
          rotateY: { duration: 10, repeat: Infinity, ease: "linear" },
          rotateX: { duration: 6, repeat: Infinity, ease: "easeInOut" },
        }}
      >
        {CUBE_FACES.map((t, i) => (
          <div
            key={t}
            className={`absolute inset-0 grid place-items-center border border-white/60 ${
              i === 0 ? "bg-white text-black" : "bg-white/10"
            }`}
            style={{ transform: `${t} translateZ(14px)` }}
          >
            {i === 0 && <FolderOpenIcon size={13} />}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------ tree items ------------------------------ */

// rows flip in like cards
const ITEM = {
  hidden: { opacity: 0, rotateX: -70, y: -6 },
  show: { opacity: 1, rotateX: 0, y: 0 },
};
const ITEM_STYLE = { transformPerspective: 700, transformOrigin: "50% 0%" };

function FileRow({ node, ctx }) {
  const { activeFile, onFileSelect, files, q, copied, onCopy, mouseY } = ctx;
  const isActive = node.path === activeFile;
  const ref = useRef(null);
  const lines = lineCount(files[node.path]);

  // dock depth
  const k = useDock(mouseY, ref);
  const dx = useTransform(k, [0, 1], [0, 10]);
  const dz = useTransform(k, [0, 1], [0, 26]);
  const ds = useTransform(k, [0, 1], [1, 1.05]);

  // tilt + glare toward the cursor
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 300, damping: 22 });
  const sry = useSpring(ry, { stiffness: 300, damping: 22 });
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, ${
    isActive ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.16)"
  }, transparent 60%)`;

  useEffect(() => {
    if (isActive) ref.current?.scrollIntoView({ block: "nearest" });
  }, [isActive]);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 8);
    rx.set(-(py - 0.5) * 10);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    gx.set(50);
    gy.set(50);
  };

  const isCopied = copied === node.path;

  return (
    <motion.div variants={ITEM} style={ITEM_STYLE} className="group relative mb-1">
      <motion.button
        ref={ref}
        type="button"
        data-path={node.path}
        onClick={() => onFileSelect?.(node.path)}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        title={node.path}
        whileTap={{ y: 1 }}
        style={{
          x: dx,
          z: dz,
          scale: ds,
          rotateX: srx,
          rotateY: sry,
          transformPerspective: 700,
          transformOrigin: "left center",
        }}
        className={`relative flex w-full cursor-pointer items-center rounded-lg px-2.5 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          isActive
            ? "font-semibold text-black"
            : "text-zinc-400 hover:bg-white/10 hover:text-white"
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="fe-active"
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-lg bg-white shadow-[0_3px_0_0_#a1a1aa,0_0_28px_rgba(255,255,255,0.35)]"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            <motion.span
              className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-black/10 to-transparent"
              animate={{ x: ["-120%", "380%"] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.4, ease: "easeInOut" }}
            />
          </motion.span>
        )}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity group-hover:opacity-100"
          style={{ background: glare }}
        />
        <span className="relative z-10 flex w-full min-w-0 items-center gap-2">
          {getFileIcon(node.name)}
          <span className="truncate">
            <Highlight text={node.name} q={q} />
          </span>
          <span
            className={`ml-auto pl-2 text-[9px] font-semibold uppercase tracking-wider transition-opacity group-focus-within:opacity-0 group-hover:opacity-0 ${
              isActive ? "text-black/45" : "text-zinc-600"
            }`}
          >
            {extOf(node.name)}
          </span>
        </span>
      </motion.button>

      {/* hover info: line count + copy path (a sibling, so no nested buttons) */}
      <div className="pointer-events-none absolute inset-y-0 right-1.5 z-20 flex items-center gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        {lines && (
          <span
            className={`text-[10px] font-medium tabular-nums ${
              isActive ? "text-black/55" : "text-zinc-500"
            }`}
          >
            {lines} ln
          </span>
        )}
        <button
          type="button"
          aria-label={`Copy path of ${node.name}`}
          onClick={() => onCopy(node.path)}
          className={`pointer-events-auto grid size-5 cursor-pointer place-items-center rounded transition-colors ${
            isActive
              ? "text-black hover:bg-black hover:text-white"
              : "text-zinc-400 hover:bg-white hover:text-black"
          }`}
        >
          {isCopied ? <CheckIcon size={11} /> : <CopyIcon size={11} />}
        </button>
      </div>
    </motion.div>
  );
}

function TreeItem({ node, ctx }) {
  const { collapsed, toggle, forceOpen, mouseY } = ctx;
  const ref = useRef(null);
  const k = useDock(mouseY, ref);
  const dx = useTransform(k, [0, 1], [0, 6]);
  const dz = useTransform(k, [0, 1], [0, 18]);

  if (!node.isDir) return <FileRow node={node} ctx={ctx} />;

  const isOpen = forceOpen || !collapsed.has(node.path);
  return (
    <motion.div variants={ITEM} style={ITEM_STYLE}>
      <motion.button
        ref={ref}
        type="button"
        data-path={node.path}
        onClick={() => toggle(node.path)}
        aria-expanded={isOpen}
        whileTap={{ y: 1 }}
        style={{
          x: dx,
          z: dz,
          transformPerspective: 700,
          transformOrigin: "left center",
        }}
        className="group mb-0.5 flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <motion.span
          animate={{ rotate: isOpen ? 90 : 0 }}
          className="grid place-items-center text-zinc-500"
        >
          <ChevronRightIcon size={13} />
        </motion.span>
        <span className="grid size-5 shrink-0 place-items-center overflow-hidden rounded-[5px] border border-white/25 bg-white/5 text-white shadow-[0_2px_0_0_#3f3f46] transition-transform group-hover:-translate-y-px">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isOpen ? "open" : "closed"}
              initial={{ scale: 0.5, rotate: -25, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.5, rotate: 25, opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="grid place-items-center"
            >
              {isOpen ? <FolderOpenIcon size={12} /> : <FolderIcon size={12} />}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="truncate">{node.name}</span>
        <motion.span
          key={countFiles(node)}
          initial={{ scale: 1.4 }}
          animate={{ scale: 1 }}
          className="ml-auto rounded-full bg-white/10 px-1.5 text-[10px] font-semibold tabular-nums text-zinc-300"
        >
          {countFiles(node)}
        </motion.span>
      </motion.button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="children"
            initial="hidden"
            animate="show"
            exit="hidden"
            variants={{
              hidden: { height: 0, opacity: 0 },
              show: {
                height: "auto",
                opacity: 1,
                transition: { duration: 0.22, staggerChildren: 0.035 },
              },
            }}
            className="ml-[14px] overflow-hidden border-l border-white/15 pl-1"
          >
            {node.children.map((child) => (
              <TreeItem key={child.path} node={child} ctx={ctx} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* --------------------------------- bits --------------------------------- */

function MiniKey({ label, onClick, children }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ y: 2, boxShadow: "0 0px 0 0 #3f3f46" }}
      style={{ boxShadow: "0 2px 0 0 #3f3f46" }}
      className="grid size-6 cursor-pointer place-items-center rounded-md border border-white/20 bg-[#0a0a0a] text-zinc-300 transition-colors hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      {children}
    </motion.button>
  );
}

const Kbd = ({ children }) => (
  <kbd className="rounded border border-white/20 bg-[#0a0a0a] px-1 font-sans text-[9px] font-semibold text-zinc-400 shadow-[0_1px_0_0_#3f3f46]">
    {children}
  </kbd>
);

const SHADES = ["#ffffff", "#d4d4d8", "#a1a1aa", "#71717a", "#52525b", "#3f3f46"];

/* ------------------------------ main component ------------------------------ */

const FileExplorer = ({ files = {}, activeFile, onFileSelect }) => {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [recent, setRecent] = useState([]);
  const [copied, setCopied] = useState(null);
  const [searchFocused, setSearchFocused] = useState(false);

  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const sx = useMotionValue(-300);
  const sy = useMotionValue(-300);
  const mouseY = useMotionValue(-9999);
  const spot = useMotionTemplate`radial-gradient(220px circle at ${sx}px ${sy}px, rgba(255,255,255,0.09), transparent 70%)`;

  const paths = useMemo(() => Object.keys(files), [files]);
  const tree = useMemo(() => buildTree(paths), [paths]);
  const allDirs = useMemo(() => dirPaths(tree), [tree]);
  const nodeIndex = useMemo(() => indexNodes(tree), [tree]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => filterTree(tree, q), [tree, q]);
  const flat = useMemo(
    () => flatten(visible, collapsed, !!q),
    [visible, collapsed, q],
  );

  // file type mix + total lines for the footer bar
  const stats = useMemo(() => {
    const counts = {};
    let lines = 0;
    paths.forEach((p) => {
      const e = (extOf(p.split("/").pop()) || "other").toLowerCase();
      counts[e] = (counts[e] || 0) + 1;
      lines += lineCount(files[p]) || 0;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 5);
    const rest = sorted.slice(5).reduce((s, [, c]) => s + c, 0);
    if (rest) top.push(["other", rest]);
    return {
      lines,
      segs: top.map(([ext, count], i) => ({ ext, count, color: SHADES[i] })),
    };
  }, [paths, files]);

  const toggle = (path) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });

  // remember recent files + reveal the active file's folders
  useEffect(() => {
    if (!activeFile) return;
    setRecent((prev) =>
      [activeFile, ...prev.filter((p) => p !== activeFile)].slice(0, 4),
    );
    const parts = activeFile.split("/").filter(Boolean);
    setCollapsed((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (let i = 1; i < parts.length; i++) {
        const dir = "/" + parts.slice(0, i).join("/");
        if (next.delete(dir)) changed = true;
      }
      return changed ? next : prev;
    });
  }, [activeFile]);

  const onCopy = async (path) => {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(path);
      setTimeout(() => setCopied((c) => (c === path ? null : c)), 1300);
    } catch {
      /* clipboard blocked */
    }
  };

  const focusPath = (path) => {
    if (!path) return;
    const el = rootRef.current?.querySelector(
      `[data-path="${path.replace(/"/g, '\\"')}"]`,
    );
    el?.focus();
  };

  const onKeyDown = (e) => {
    const inInput = e.target.tagName === "INPUT";
    if (e.key === "/" && !inInput) {
      e.preventDefault();
      searchRef.current?.focus();
      return;
    }
    if (inInput) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        focusPath(flat[0]);
      }
      return;
    }
    const cur = e.target.closest?.("[data-path]")?.dataset.path;
    if (!cur) return;
    const i = flat.indexOf(cur);
    const node = nodeIndex.get(cur);

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusPath(flat[Math.min(i + 1, flat.length - 1)]);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (i <= 0) searchRef.current?.focus();
        else focusPath(flat[i - 1]);
        break;
      case "Home":
        e.preventDefault();
        focusPath(flat[0]);
        break;
      case "End":
        e.preventDefault();
        focusPath(flat[flat.length - 1]);
        break;
      case "ArrowRight":
        if (node?.isDir) {
          e.preventDefault();
          if (collapsed.has(cur) && !q) toggle(cur);
          else focusPath(flat[i + 1]);
        }
        break;
      case "ArrowLeft":
        if (node?.isDir && !collapsed.has(cur) && !q) {
          e.preventDefault();
          toggle(cur);
        } else {
          const parent = cur.slice(0, cur.lastIndexOf("/"));
          if (parent) {
            e.preventDefault();
            focusPath(parent);
          }
        }
        break;
      default:
    }
  };

  const ctx = {
    activeFile,
    onFileSelect,
    collapsed,
    toggle,
    forceOpen: !!q,
    files,
    q,
    copied,
    onCopy,
    mouseY,
  };

  const recents = recent.filter((p) => p !== activeFile && files[p] !== undefined);

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        onKeyDown={onKeyDown}
        className="relative flex h-full min-h-0 flex-col bg-black text-white"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.12), transparent 60%)",
          backgroundSize: "16px 16px, 100% 100%",
        }}
      >
        {/* header */}
        <div className="relative shrink-0 space-y-2.5 border-b border-white/10 px-3 pb-3 pt-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Cube />
              <div className="leading-tight">
                <p className="text-[11px] font-bold uppercase tracking-[0.25em]">Files</p>
                <p className="text-[10px] text-zinc-500">Project explorer</p>
              </div>
              <span className="rounded-full border border-white/25 px-2 text-[10px] font-semibold tabular-nums text-zinc-300">
                {paths.length}
              </span>
            </div>
            <div className="flex gap-1.5">
              <MiniKey
                label="Collapse all folders"
                onClick={() => setCollapsed(new Set(allDirs))}
              >
                <ChevronsDownUpIcon size={12} />
              </MiniKey>
              <MiniKey
                label="Expand all folders"
                onClick={() => setCollapsed(new Set())}
              >
                <ChevronsUpDownIcon size={12} />
              </MiniKey>
            </div>
          </div>

          {/* search, inside a rotating light beam while focused */}
          <div className="relative overflow-hidden rounded-[10px] bg-white/15 p-px">
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute aspect-square w-[300%] transition-opacity duration-300"
              style={{
                left: "50%",
                top: "50%",
                x: "-50%",
                y: "-50%",
                opacity: searchFocused ? 1 : 0,
                background:
                  "conic-gradient(from 0deg, transparent 0%, transparent 60%, rgba(255,255,255,.95) 88%, transparent 100%)",
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
            />
            <label className="relative block rounded-[9px] bg-[#0a0a0a]">
              <SearchIcon
                size={13}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                placeholder="Search files…"
                aria-label="Search files"
                className="w-full rounded-[9px] bg-transparent py-2 pl-8 pr-8 text-xs text-white caret-white outline-none placeholder:text-zinc-500"
              />
              <AnimatePresence>
                {query && (
                  <motion.button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    className="absolute right-1.5 top-1/2 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/15 text-zinc-300 hover:bg-white hover:text-black"
                  >
                    <XIcon size={11} />
                  </motion.button>
                )}
              </AnimatePresence>
            </label>
          </div>

          {/* recent keys */}
          <AnimatePresence initial={false}>
            {recents.length > 0 && !q && (
              <motion.div
                key="recent"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-1.5 px-0.5 pb-1 pt-0.5">
                  <ClockIcon size={11} className="text-zinc-500" />
                  {recents.slice(0, 3).map((p) => (
                    <motion.button
                      key={p}
                      type="button"
                      layout
                      onClick={() => onFileSelect?.(p)}
                      title={p}
                      whileHover={{ y: -1 }}
                      whileTap={{ y: 2, boxShadow: "0 0 0 0 #3f3f46" }}
                      style={{ boxShadow: "0 2px 0 0 #3f3f46" }}
                      className="max-w-[110px] cursor-pointer truncate rounded-md border border-white/20 bg-[#0a0a0a] px-2 py-0.5 text-[10px] font-semibold text-zinc-300 transition-colors hover:border-white hover:bg-white hover:text-black"
                    >
                      {p.split("/").pop()}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* tree: spotlight + dock depth follow the cursor */}
        <div
          className="relative min-h-0 flex-1"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            sx.set(e.clientX - r.left);
            sy.set(e.clientY - r.top);
            mouseY.set(e.clientY);
          }}
          onMouseLeave={() => {
            sx.set(-300);
            sy.set(-300);
            mouseY.set(-9999);
          }}
        >
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{ background: spot }}
          />
          <div
            className="hide-scrollbar relative z-10 h-full overflow-y-auto p-2.5"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - 18px), transparent 100%)",
              maskImage:
                "linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - 18px), transparent 100%)",
            }}
          >
            {visible.length > 0 ? (
              <motion.div
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.045 } } }}
              >
                {visible.map((node) => (
                  <TreeItem key={node.path} node={node} ctx={ctx} />
                ))}
              </motion.div>
            ) : (
              <div className="flex flex-col items-center gap-3 px-3 py-10 text-center">
                <motion.div
                  animate={{ rotateY: [-18, 18], y: [0, -5] }}
                  transition={{
                    duration: 2.4,
                    repeat: Infinity,
                    repeatType: "reverse",
                    ease: "easeInOut",
                  }}
                  style={{ transformPerspective: 500 }}
                  className="grid size-12 place-items-center rounded-xl bg-white text-black shadow-[0_5px_0_0_#a1a1aa,0_0_30px_rgba(255,255,255,0.3)]"
                >
                  <FolderOpenIcon size={22} />
                </motion.div>
                <p className="text-xs text-zinc-500">
                  {q ? `No files match “${query.trim()}”.` : "No files found."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* type mix */}
        {paths.length > 0 && (
          <div className="shrink-0 border-t border-white/10 px-3 py-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              <span>Type mix</span>
              <span className="normal-case tracking-normal text-zinc-400 tabular-nums">
                {stats.lines
                  ? `${stats.lines.toLocaleString()} lines`
                  : `${allDirs.length} folder${allDirs.length === 1 ? "" : "s"}`}
              </span>
            </div>
            <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-white/10">
              {stats.segs.map((s) => (
                <motion.span
                  key={s.ext}
                  title={`${s.ext}: ${s.count}`}
                  className="h-full origin-left"
                  style={{ width: `${(s.count / paths.length) * 100}%`, background: s.color }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              ))}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] text-zinc-500">
              {stats.segs.map((s) => (
                <span key={s.ext} className="inline-flex items-center gap-1">
                  <span className="size-1.5 rounded-full" style={{ background: s.color }} />
                  {s.ext} {s.count}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* keyboard hint (only on devices with a mouse) */}
        <div className="hidden shrink-0 items-center justify-center gap-2 border-t border-white/10 px-2 py-2 text-[10px] text-zinc-500 [@media(hover:hover)]:flex">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> move
          <Kbd>←</Kbd>
          <Kbd>→</Kbd> fold
          <Kbd>/</Kbd> search
        </div>
      </div>
    </MotionConfig>
  );
};

export default FileExplorer;