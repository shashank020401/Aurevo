import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  ArrowDownIcon,
  BotMessageSquareIcon,
  CheckIcon,
  CopyIcon,
  LayoutTemplateIcon,
  PaletteIcon,
  SmartphoneIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";
import PromptInput from "../components/PromptInput";

/**
 * ChatPanel (black & white, 3D)
 *   npm i framer-motion lucide-react
 *
 * Same props: messages, onSend, loading.
 * - Bubbles are raised 3D cards: they flip up into place, tilt toward the
 *   cursor with a soft glare, and sit on a thick edge.
 * - You = solid black on the right, AI = white card on the left.
 * - Empty state: a swaying 3D bot tile plus click-to-send suggestion keys.
 * - Thinking state: a bouncing-dots bubble. Copy button on AI replies.
 * - A jump-to-latest button appears when you scroll up.
 * - NEW: layered 3D backdrop (dot grid, drifting wireframe cubes, a
 *   perspective floor grid that scrolls faster while the AI is thinking).
 */

const SUGGESTIONS = [
  { icon: SparklesIcon, text: "Make the hero section bolder" },
  { icon: LayoutTemplateIcon, text: "Add a pricing section" },
  { icon: PaletteIcon, text: "Switch to a black and white theme" },
  { icon: SmartphoneIcon, text: "Improve the mobile layout" },
];

/* ------------------------------------------------------------------ */
/* Background                                                          */
/* ------------------------------------------------------------------ */

/** a wireframe cube that slowly tumbles */
function Cube({ size = 40, duration = 22, delay = 0, className = "" }) {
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
      animate={{ y: [0, -14, 0] }}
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
            className="absolute inset-0 border border-zinc-300 bg-white/30"
            style={{ transform }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}

/** a flat ring that tilts in 3D */
function Ring({ size = 70, className = "", duration = 14 }) {
  return (
    <motion.span
      className={`absolute rounded-full border border-dashed border-zinc-300 ${className}`}
      style={{ width: size, height: size, transformPerspective: 500 }}
      animate={{ rotateX: [55, 70, 55], rotateZ: [0, 360] }}
      transition={{ duration, repeat: Infinity, ease: "linear" }}
    />
  );
}

/** layered, non-interactive backdrop for the message area */
function Backdrop({ loading }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* 1. dot grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />

      {/* 2. soft spotlight from the top */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 45% at 50% 0%, rgba(0,0,0,0.05), transparent 70%)",
        }}
      />

      {/* 3. perspective floor grid, scrolls toward the viewer */}
      <div
        className="absolute inset-x-[-40%] bottom-0 h-[55%]"
        style={{
          perspective: 320,
          maskImage: "linear-gradient(to top, black 10%, transparent 90%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 10%, transparent 90%)",
        }}
      >
        <motion.div
          className="absolute inset-0 origin-bottom"
          style={{
            transform: "rotateX(62deg)",
            backgroundImage:
              "linear-gradient(to right, #d4d4d8 1px, transparent 1px), linear-gradient(to bottom, #d4d4d8 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
          animate={{ backgroundPositionY: ["0px", "36px"] }}
          transition={{
            duration: loading ? 0.7 : 3.2,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      </div>

      {/* 4. floating 3D shapes, kept to the edges so text stays clear */}
      <Cube size={34} duration={24} className="left-[7%] top-[12%] opacity-70" />
      <Cube
        size={22}
        duration={18}
        delay={1.2}
        className="right-[9%] top-[34%] opacity-60"
      />
      <Cube
        size={44}
        duration={30}
        delay={0.6}
        className="bottom-[22%] left-[10%] opacity-50"
      />
      <Ring size={78} className="right-[6%] top-[8%] opacity-70" />
      <Ring
        size={52}
        duration={18}
        className="bottom-[30%] right-[14%] opacity-60"
      />

      {/* 5. edge vignette so the panel feels inset */}
      <div
        className="absolute inset-0"
        style={{
          boxShadow: "inset 0 0 40px 6px rgba(255,255,255,0.9)",
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** cursor-driven 3D tilt + glare */
function useTilt(max = 5, glareColor = "rgba(0,0,0,0.05)") {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 260, damping: 22 });
  const sry = useSpring(ry, { stiffness: 260, damping: 22 });
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, ${glareColor}, transparent 65%)`;

  return {
    style: { rotateX: srx, rotateY: sry, transformPerspective: 700 },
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

/** small raised avatar tile */
function Tile({ dark, children }) {
  return (
    <motion.div
      whileHover={{ rotateY: 24, rotateX: -12, y: -2 }}
      transition={{ type: "spring", stiffness: 300, damping: 18 }}
      style={{ transformPerspective: 400 }}
      className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${
        dark
          ? "bg-black text-white shadow-[0_3px_0_0_#52525b]"
          : "border border-zinc-300 bg-white text-black shadow-[0_3px_0_0_#d4d4d8]"
      }`}
    >
      {children}
    </motion.div>
  );
}

/** one chat message */
function Bubble({ msg }) {
  const isUser = msg.role === "user";
  const tilt = useTilt(
    5,
    isUser ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.05)",
  );
  const [copied, setCopied] = useState(false);
  const content = String(msg.content ?? "");
  // file lines in AI replies look like: - `/path/to/file`
  const parts = content.split("- `/");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, rotateX: -28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      style={{
        transformPerspective: 900,
        transformOrigin: isUser ? "100% 100%" : "0% 100%",
      }}
      className={`group flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <Tile dark={!isUser}>
        {isUser ? <UserIcon size={14} /> : <BotMessageSquareIcon size={14} />}
      </Tile>

      <div
        className={`flex min-w-0 max-w-[85%] flex-col ${isUser ? "items-end" : "items-start"}`}
      >
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
          {isUser ? "You" : "AI"}
        </p>

        <motion.div
          {...tilt.handlers}
          style={tilt.style}
          className={`relative rounded-2xl px-3.5 py-2.5 ${
            isUser
              ? "rounded-tr-md bg-black text-white shadow-[0_4px_0_0_#52525b,0_14px_24px_-12px_rgba(0,0,0,0.5)]"
              : "rounded-tl-md border border-zinc-200 bg-white text-zinc-800 shadow-[0_4px_0_0_#d4d4d8,0_14px_24px_-14px_rgba(0,0,0,0.25)]"
          }`}
        >
          <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <motion.span
              className="absolute inset-0"
              style={{ background: tilt.glare }}
            />
          </span>

          <p className="relative whitespace-pre-wrap break-words text-[13px] leading-relaxed">
            {parts.map((text, i) =>
              i === 0 ? (
                text.trim() && (
                  <span key={i} className="block">
                    {text}
                  </span>
                )
              ) : (
                <span
                  key={i}
                  className={`mt-2 block rounded-lg px-2.5 py-1.5 font-mono text-[12px] ${
                    isUser ? "bg-white/10" : "bg-zinc-100"
                  }`}
                >
                  - `/{text}
                </span>
              ),
            )}
          </p>
        </motion.div>

        {!isUser && (
          <motion.button
            type="button"
            aria-label="Copy reply"
            onClick={copy}
            whileTap={{ scale: 0.85 }}
            className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 opacity-0 transition hover:bg-zinc-100 hover:text-zinc-900 focus-visible:opacity-100 group-hover:opacity-100"
          >
            {copied ? <CheckIcon size={11} /> : <CopyIcon size={11} />}
            {copied ? "Copied" : "Copy"}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}

/** "AI is thinking" bubble */
function Thinking() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, rotateX: -24 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      exit={{ opacity: 0, y: 8 }}
      style={{ transformPerspective: 900, transformOrigin: "0% 100%" }}
      className="flex items-start gap-2.5"
      aria-label="AI is thinking"
    >
      <Tile dark>
        <BotMessageSquareIcon size={14} />
      </Tile>
      <div>
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
          AI
        </p>
        <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-zinc-200 bg-white px-4 py-3 shadow-[0_4px_0_0_#d4d4d8,0_14px_24px_-14px_rgba(0,0,0,0.25)]">
          <span className="flex items-end gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-2 rounded-full bg-black"
                animate={{ y: [0, -7, 0], scaleY: [1, 1.25, 0.85, 1] }}
                transition={{
                  duration: 0.9,
                  repeat: Infinity,
                  delay: i * 0.14,
                  ease: "easeInOut",
                }}
              />
            ))}
          </span>
          <motion.span
            className="text-xs font-medium text-zinc-500"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          >
            Thinking…
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
}

/** empty state with a swaying 3D tile and click-to-send keys */
function Empty({ onPick, disabled }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-5 py-6 text-center">
      <motion.div
        animate={{ rotateY: [-20, 20], rotateX: [8, -8], y: [0, -8] }}
        transition={{
          duration: 2.8,
          repeat: Infinity,
          repeatType: "reverse",
          ease: "easeInOut",
        }}
        style={{ transformPerspective: 600 }}
        className="grid size-16 place-items-center rounded-2xl bg-black text-white shadow-[0_8px_0_0_#52525b,0_24px_36px_-14px_rgba(0,0,0,0.55)]"
      >
        <BotMessageSquareIcon size={28} />
      </motion.div>

      <div>
        <p className="text-sm font-semibold text-zinc-900">
          What should we change?
        </p>
        <p className="mt-1 text-[13px] text-zinc-500">
          Describe the changes you’d like to make…
        </p>
      </div>

      <div className="flex max-w-[320px] flex-wrap justify-center gap-2.5 [perspective:700px]">
        {SUGGESTIONS.map(({ icon: Icon, text }, i) => (
          <motion.button
            key={text}
            type="button"
            disabled={disabled}
            onClick={() => onPick(text)}
            initial={{ opacity: 0, y: 12, rotateX: -30 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{
              delay: 0.12 + i * 0.07,
              type: "spring",
              stiffness: 260,
              damping: 20,
            }}
            whileHover={{ y: -3, rotateX: 8 }}
            whileTap={{ y: 3, boxShadow: "0 1px 0 0 #a1a1aa" }}
            style={{ boxShadow: "0 4px 0 0 #a1a1aa" }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-black hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon size={13} />
            {text}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

const ChatPanel = ({ messages = [], onSend, loading = false }) => {
  const scrollerRef = useRef(null);
  const [showJump, setShowJump] = useState(false);

  const toBottom = (behavior = "auto") => {
    const el = scrollerRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  };

  useEffect(() => {
    toBottom("auto");
  }, [messages, loading]);

  const onScroll = (e) => {
    const el = e.currentTarget;
    setShowJump(el.scrollHeight - el.scrollTop - el.clientHeight > 160);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-full flex-col bg-white">
        {/* status strip */}
        <div className="relative flex h-11 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
            <span className="relative flex size-2">
              {loading && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-black opacity-60" />
              )}
              <span className="relative inline-flex size-2 rounded-full bg-black" />
            </span>
            AI Assistant
          </div>
          <span className="rounded-full border border-zinc-300 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-zinc-500">
            {loading
              ? "Thinking…"
              : `${messages.length} message${messages.length === 1 ? "" : "s"}`}
          </span>
        </div>

        {/* messages */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
          <Backdrop loading={loading} />

          <div
            ref={scrollerRef}
            onScroll={onScroll}
            className="hide-scrollbar relative z-10 h-full overflow-y-auto p-3"
          >
            {messages.length === 0 && !loading ? (
              <Empty onPick={(t) => onSend(t)} disabled={loading} />
            ) : (
              <div className="space-y-5 pb-1">
                {messages.map((msg, i) => (
                  <Bubble key={msg.id ?? i} msg={msg} />
                ))}
                <AnimatePresence>
                  {loading && <Thinking key="thinking" />}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* jump to latest */}
          <AnimatePresence>
            {showJump && (
              <motion.button
                key="jump"
                type="button"
                aria-label="Jump to latest message"
                onClick={() => toBottom("smooth")}
                initial={{ opacity: 0, y: 12, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.8 }}
                whileHover={{ y: -2 }}
                whileTap={{ y: 2, boxShadow: "0 1px 0 0 #52525b" }}
                style={{ boxShadow: "0 4px 0 0 #52525b" }}
                className="absolute bottom-3 right-3 z-20 grid size-9 cursor-pointer place-items-center rounded-full bg-black text-white"
              >
                <ArrowDownIcon size={16} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* input tray */}
        <div className="relative z-10 shrink-0 border-t border-zinc-200 bg-white p-3 shadow-[0_-14px_24px_-18px_rgba(0,0,0,0.2)]">
          <PromptInput
            onSubmit={onSend}
            loading={loading}
            placeholder="Ask AI to edit..."
            autoFocus
          />
        </div>
      </div>
    </MotionConfig>
  );
};

export default ChatPanel;