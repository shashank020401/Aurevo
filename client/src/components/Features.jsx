import React, { useRef } from "react";
import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRightIcon, CalendarIcon, ClockIcon } from "lucide-react";

const blogs = [
  {
    image: "https://github.com/shashank01-kl/Port/blob/main/643e1c01-4a80-464d-a2d4-0bd5b837a110.webp?raw=true",
    alt: "Blog 1",
    date: "September 04",
    readTime: "10 min",
    title: "Common Website Design Mistakes and How AI Can Help Fix Them",
    description:
      "Create visually consistent, professional websites and deliver seamless user experiences with the power of AI-driven design and intelligent customization.",
  },
  {
    image: "https://github.com/shashank01-kl/Port/blob/main/e959c93d-c68c-4663-90d2-562dbaad6890.webp?raw=true",
    alt: "Blog 2",
    date: "April 18",
    readTime: "7 min",
    title: "Building Responsive, Reusable Website Components with AI",
  },
  {
    image: "https://github.com/shashank01-kl/Port/blob/main/3d7ca4cd-bd72-4da3-aebb-f6ca9d7e9191.webp?raw=true",
    alt: "Blog 3",
    date: "January 02",
    readTime: "5 min",
    title: "Optimizing Website Performance with AI-Powered Best Practices",
  },
];

const HEADING = "Build Stunning Websites Faster with AI-Powered Design";
const KEY_SHADOW = "0 3px 0 0 #3f3f46";
const EXTRUDE =
  "0 1px 0 #d4d4d8, 0 2px 0 #a1a1aa, 0 3px 0 #71717a, 0 4px 0 #52525b, 0 5px 0 #3f3f46, 0 16px 28px rgba(255,255,255,0.14)";

const FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

/* ------------------------------- small pieces ------------------------------- */

function Meta({ date, readTime }) {
  return (
    <div className="mb-4 flex items-center gap-3 text-sm text-zinc-300">
      <span className="flex items-center gap-1.5">
        <CalendarIcon size={14} className="text-zinc-500" />
        {date}
      </span>
      <span className="h-3 w-px bg-white/40" aria-hidden="true" />
      <span className="flex items-center gap-1.5">
        <ClockIcon size={14} className="text-zinc-500" />
        {readTime}
      </span>
    </div>
  );
}

function ReadKey() {
  return (
    <span
      style={{ boxShadow: KEY_SHADOW }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0a0a0a] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-colors duration-200 group-hover:border-white group-hover:bg-white group-hover:text-black"
    >
      Read article
      <ArrowUpRightIcon
        size={13}
        className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
    </span>
  );
}

/** black & white photo that slides against the card's tilt */
function Photo({ blog, index, imgX, imgY, className = "" }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 ${className}`}
      style={{ transform: "translateZ(36px)" }}
    >
      <motion.img
        src={blog.image}
        alt={blog.alt}
        loading="lazy"
        style={{ x: imgX, y: imgY, scale: 1.14 }}
        className="h-full w-full object-cover transition-[filter] duration-500 group-hover:brightness-110"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      {/* shine sweep on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 group-hover:left-[150%] group-hover:opacity-100"
      />
      <span
        style={{ boxShadow: "0 3px 0 0 #a1a1aa" }}
        className="absolute left-3 top-3 grid size-8 place-items-center rounded-lg bg-white text-[11px] font-bold tabular-nums text-black"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
    </div>
  );
}

/* -------------------------------- 3D card -------------------------------- */

/** reveal (outer) + cursor tilt with glare (inner) */
function TiltCard({ index, className = "", innerClassName = "", children }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 220, damping: 20 });
  const sry = useSpring(ry, { stiffness: 220, damping: 20 });
  const imgX = useTransform(sry, [-9, 9], [12, -12]);
  const imgY = useTransform(srx, [-9, 9], [-12, 12]);
  const glare = useMotionTemplate`radial-gradient(260px circle at ${gx}% ${gy}%, rgba(255,255,255,0.16), transparent 65%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 16);
    rx.set(-(py - 0.5) * 16);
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
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 60, rotateX: -28 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ type: "spring", stiffness: 90, damping: 18, delay: index * 0.12 }}
      style={{ transformPerspective: 1100, transformOrigin: "50% 100%" }}
    >
      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        whileHover={{ scale: 1.025 }}
        style={{ rotateX: srx, rotateY: sry, transformPerspective: 1000, transformStyle: "preserve-3d" }}
        className={`group relative h-full ${innerClassName}`}
      >
        {/* plate: border, background and glare live here so the layers above can float */}
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-[18px] border border-white/15 bg-[#070707] shadow-[0_8px_0_0_#18181b] transition-[border-color,box-shadow] duration-300 group-hover:border-white/50 group-hover:shadow-[0_8px_0_0_#27272a,0_30px_70px_-25px_rgba(255,255,255,0.3)]"
        >
          <motion.div
            className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: glare }}
          />
        </div>
        {children({ imgX, imgY })}
      </motion.div>
    </motion.div>
  );
}

/* --------------------------------- heading --------------------------------- */

function Heading() {
  return (
    <h1
      aria-label={HEADING}
      className="max-w-[560px] text-3xl font-medium leading-tight md:text-[40px]"
      style={{ textShadow: EXTRUDE, perspective: 800 }}
    >
      {HEADING.split(" ").map((w, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="mr-[0.28em] inline-block"
          initial={{ opacity: 0, y: 30, rotateX: -80 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.25 + i * 0.05 }}
          whileHover={{ y: -8, scale: 1.1, transition: { type: "spring", stiffness: 400, damping: 12 } }}
        >
          {w}
        </motion.span>
      ))}
    </h1>
  );
}

function CubeWire() {
  const S = 64;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-[8%] top-12 hidden opacity-80 lg:block"
      style={{ width: S, height: S, perspective: 700 }}
    >
      <motion.div
        className="relative size-full"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: 360, rotateX: [-25, 25, -25] }}
        transition={{
          rotateY: { duration: 12, repeat: Infinity, ease: "linear" },
          rotateX: { duration: 7, repeat: Infinity, ease: "easeInOut" },
        }}
      >
        {FACES.map((t) => (
          <div
            key={t}
            className="absolute inset-0 border border-white/60 bg-white/[0.05]"
            style={{ transform: `${t} translateZ(${S / 2}px)` }}
          />
        ))}
        <div
          className="absolute left-1/2 top-1/2 -ml-[11px] -mt-[11px] size-[22px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {FACES.map((t) => (
            <div
              key={t}
              className="absolute inset-0 bg-white"
              style={{ transform: `${t} translateZ(11px)`, boxShadow: "0 0 18px rgba(255,255,255,0.5)" }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/* --------------------------------- section --------------------------------- */

const Features = () => {
  const sectionRef = useRef(null);
  const gridRef = useRef(null);

  // the whole grid rises into place as you scroll to it
  const { scrollYProgress } = useScroll({ target: gridRef, offset: ["start end", "start 0.45"] });
  const gridRotX = useTransform(scrollYProgress, [0, 1], [14, 0]);
  const gridY = useTransform(scrollYProgress, [0, 1], [70, 0]);

  // spotlight
  const sx = useMotionValue(-400);
  const sy = useMotionValue(-400);
  const spot = useMotionTemplate`radial-gradient(380px circle at ${sx}px ${sy}px, rgba(255,255,255,0.09), transparent 70%)`;
  const onMove = (e) => {
    const r = sectionRef.current?.getBoundingClientRect();
    if (!r) return;
    sx.set(e.clientX - r.left);
    sy.set(e.clientY - r.top);
  };
  const onLeave = () => {
    sx.set(-400);
    sy.set(-400);
  };

  return (
    <MotionConfig reducedMotion="user">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap');
          .ft-root, .ft-root * { font-family: "Geist", sans-serif; }
        `}
      </style>

      <section
        ref={sectionRef}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="ft-root relative flex flex-col items-center overflow-hidden bg-black px-4 py-20 text-white"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.12), transparent 60%)",
          backgroundSize: "18px 18px, 100% 100%",
        }}
      >
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: spot }} />
        <CubeWire />

        {/* Section header */}
        <div className="relative z-10 mb-14 flex flex-col items-center text-center">
          <motion.span
            initial={{ opacity: 0, y: -12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -2 }}
            style={{ boxShadow: KEY_SHADOW }}
            className="mb-6 rounded-full border border-white/25 bg-[#0a0a0a] px-6 py-1.5 text-sm text-zinc-200"
          >
            Insights &amp; Inspiration
          </motion.span>
          <Heading />
        </div>

        {/* Blog grid */}
        <motion.div
          ref={gridRef}
          style={{ rotateX: gridRotX, y: gridY, transformPerspective: 1400, transformOrigin: "50% 100%" }}
          className="relative z-10 grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-2"
        >
          {blogs.map((blog, index) =>
            index === 0 ? (
              /* Featured blog */
              <TiltCard key={blog.title} index={index} className="row-span-1 md:row-span-2" innerClassName="flex flex-col">
                {({ imgX, imgY }) => (
                  <>
                    <div className="relative z-10 p-2">
                      <Photo blog={blog} index={index} imgX={imgX} imgY={imgY} className="h-56 w-full" />
                    </div>
                    <div className="relative z-10 flex flex-1 flex-col p-6 pt-5" style={{ transform: "translateZ(24px)" }}>
                      <Meta date={blog.date} readTime={blog.readTime} />
                      <h2 className="mb-3 max-w-[380px] text-xl font-medium leading-snug">{blog.title}</h2>
                      <p className="mb-6 max-w-[390px] text-sm font-light leading-5 text-white/75">
                        {blog.description}
                      </p>
                      <div className="mt-auto" style={{ transform: "translateZ(14px)" }}>
                        <ReadKey />
                      </div>
                    </div>
                  </>
                )}
              </TiltCard>
            ) : (
              /* Regular blog cards */
              <TiltCard key={blog.title} index={index} innerClassName="flex flex-col sm:flex-row">
                {({ imgX, imgY }) => (
                  <>
                    <div className="relative z-10 p-2 sm:shrink-0">
                      <Photo
                        blog={blog}
                        index={index}
                        imgX={imgX}
                        imgY={imgY}
                        className="h-48 w-full sm:h-full sm:min-h-[170px] sm:w-[200px] lg:w-[230px]"
                      />
                    </div>
                    <div
                      className="relative z-10 flex flex-1 flex-col px-4 pb-5 pt-3 sm:py-5 sm:pl-2 sm:pr-4"
                      style={{ transform: "translateZ(24px)" }}
                    >
                      <Meta date={blog.date} readTime={blog.readTime} />
                      <h2 className="mb-4 text-lg font-medium leading-snug">{blog.title}</h2>
                      <div className="mt-auto" style={{ transform: "translateZ(14px)" }}>
                        <ReadKey />
                      </div>
                    </div>
                  </>
                )}
              </TiltCard>
            ),
          )}
        </motion.div>
      </section>
    </MotionConfig>
  );
};

export default Features;