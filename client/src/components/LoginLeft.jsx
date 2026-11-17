import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  useTransform,
} from "framer-motion";
import { Renderer, Program, Mesh, Triangle } from "ogl";

/**
 * Aurevo – animated login side panel
 *   npm i framer-motion ogl
 *
 * - OGL: live WebGL "liquid smoke" shader in black & white that bends around the cursor
 * - Framer Motion: staggered word reveals, mouse parallax, cursor spotlight, spring hovers
 * - Your /bg-image.png stays as the fallback while WebGL starts (or if it is unavailable)
 */

/* ------------------------------ OGL shader ------------------------------ */

const vertex = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.4;
    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0) * 2.4;
    float t = uTime * 0.07;

    // cursor pushes the fluid away
    vec2 away = p - m;
    float d = length(away);
    p += normalize(away + 1e-4) * 0.35 * exp(-d * d * 2.2);

    vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
    vec2 r = vec2(fbm(p + 4.0 * q + vec2(1.7, 9.2) + t * 1.5),
                  fbm(p + 4.0 * q + vec2(8.3, 2.8) - t));
    float f = fbm(p + 4.0 * r);

    vec3 dark  = vec3(0.01);
    vec3 mid   = vec3(0.30);
    vec3 light = vec3(0.95);

    vec3 col = mix(dark, mid, smoothstep(0.18, 0.85, f));
    col = mix(col, light, smoothstep(0.62, 1.05, length(r) * f * 1.7));
    col += light * 0.22 * exp(-d * d * 3.0);           // glow under the cursor
    col *= 1.0 - 0.5 * length(vUv - 0.5);               // vignette

    gl_FragColor = vec4(col, 1.0);
  }
`;

function ShaderBackground() {
  const wrapRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;

    let renderer;
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
        alpha: false,
      });
    } catch {
      return undefined; // no WebGL: the CSS background image stays visible
    }
    const gl = renderer.gl;
    if (!gl) return undefined;

    const canvas = gl.canvas;
    canvas.style.cssText =
      "position:absolute;inset:0;opacity:0;transition:opacity 1.2s ease";
    wrap.appendChild(canvas);

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uRes: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
      },
    });
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

    const resize = () => {
      const w = wrap.clientWidth || 1;
      const h = wrap.clientHeight || 1;
      renderer.setSize(w, h);
      program.uniforms.uRes.value = [w, h];
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const target = [0.5, 0.5];
    const cur = [0.5, 0.5];
    const onMove = (e) => {
      const r = wrap.getBoundingClientRect();
      target[0] = (e.clientX - r.left) / r.width;
      target[1] = 1 - (e.clientY - r.top) / r.height;
    };
    const host = wrap.parentElement;
    host.addEventListener("pointermove", onMove);

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const start = performance.now() - 20000; // start mid-flow, looks richer on frame one
    let raf = 0;

    const frame = (now) => {
      cur[0] += (target[0] - cur[0]) * 0.06;
      cur[1] += (target[1] - cur[1]) * 0.06;
      program.uniforms.uMouse.value = [cur[0], cur[1]];
      program.uniforms.uTime.value = (now - start) / 1000;
      renderer.render({ scene: mesh });
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    requestAnimationFrame(() => {
      canvas.style.opacity = "1";
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      if (canvas.parentNode === wrap) wrap.removeChild(canvas);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <div ref={wrapRef} className="absolute inset-0 z-0" aria-hidden="true" />
  );
}

/* ------------------------------ Framer bits ------------------------------ */

const HEADING = ["Build", "Your", "Presence", "On", "the", "Web"];
const COPY =
  "Describe what you need, preview instantly, and customize your site in real time. React with clean JSX, verified layouts, and instant code exports.".split(
    " ",
  );
const STEPS = ["Describe", "Preview", "Customize", "Export"];
const PROMPTS = [
  "A landing page for my coffee shop",
  "A portfolio for a travel photographer",
  "A dashboard for my startup metrics",
  "A booking site for a yoga studio",
];

const stagger = (delay = 0, gap = 0.06) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
const rise = {
  hidden: { y: "115%", rotate: 5 },
  show: {
    y: 0,
    rotate: 0,
    transition: { type: "spring", damping: 18, stiffness: 110 },
  },
};
const fadeBlur = {
  hidden: { opacity: 0, y: 14, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

function Floater({ mx, my, depth, className, style, dur, rot, dy }) {
  const x = useTransform(mx, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(my, [-0.5, 0.5], [-depth, depth]);
  return (
    <motion.div
      style={{ x, y }}
      className={`absolute z-[1] pointer-events-none ${className}`}
    >
      <motion.div
        style={style}
        className="size-full"
        animate={{ y: [0, dy, 0], rotate: [0, rot, 0] }}
        transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
}

function PromptCard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % PROMPTS.length), 3000);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      variants={fadeBlur}
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="mt-8 flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-md"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-sm font-bold text-black">
        ✦
      </span>
      <div className="relative h-6 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            initial={{ y: 18, opacity: 0, filter: "blur(4px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: -18, opacity: 0, filter: "blur(4px)" }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 truncate text-sm font-medium text-white"
          >
            {PROMPTS[i]}
          </motion.p>
        </AnimatePresence>
      </div>
      <motion.span
        className="h-5 w-0.5 rounded bg-white"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      />
    </motion.div>
  );
}

/* -------------------------------- Component -------------------------------- */

const LoginLeft = () => {
  // pointer -> springs
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 140, damping: 22 });
  const py = useSpring(rawY, { stiffness: 140, damping: 22 });
  const spot = useSpring(0, { stiffness: 80, damping: 20 });
  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 16 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 16 });

  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${px}px ${py}px, rgba(255,255,255,0.16), transparent 65%)`;

  const logoX = useTransform(mx, [-0.5, 0.5], [-12, 12]);
  const logoY = useTransform(my, [-0.5, 0.5], [-12, 12]);
  const textX = useTransform(mx, [-0.5, 0.5], [10, -10]);
  const textY = useTransform(my, [-0.5, 0.5], [6, -6]);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    rawX.set(x);
    rawY.set(y);
    mxRaw.set(x / r.width - 0.5);
    myRaw.set(y / r.height - 0.5);
  };
  const onEnter = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    px.jump(e.clientX - r.left);
    py.jump(e.clientY - r.top);
    spot.set(1);
  };
  const onLeave = () => {
    spot.set(0);
    mxRaw.set(0);
    myRaw.set(0);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        onMouseMove={onMove}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        className="
          relative
          hidden
          lg:flex
          lg:w-2/5
          overflow-hidden
          bg-black
          flex-col
          justify-between
          p-12
          shrink-0
          select-none
        "
      >
        {/* fallback image (grayscale) -> live shader -> readability gradient -> cursor spotlight */}
        <div className="absolute inset-0 z-0 bg-[url('/bg-image.png')] bg-cover bg-center bg-no-repeat grayscale" />
        <ShaderBackground />
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0) 55%, rgba(0,0,0,.3))",
          }}
        />
        <motion.div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{ background: spotlight, opacity: spot }}
        />

        {/* floating brand shapes (squares and folded corners from the logo) */}
        <Floater
          mx={mx}
          my={my}
          depth={46}
          dur={7}
          rot={22}
          dy={-20}
          className="top-[20%] right-[12%] size-10"
          style={{ background: "#ffffff", borderRadius: 4 }}
        />
        <Floater
          mx={mx}
          my={my}
          depth={-34}
          dur={9}
          rot={-30}
          dy={16}
          className="top-[46%] left-[7%] size-7"
          style={{
            background: "rgba(255,255,255,.8)",
            clipPath: "polygon(0 0,100% 100%,0 100%)",
          }}
        />
        <Floater
          mx={mx}
          my={my}
          depth={28}
          dur={8}
          rot={18}
          dy={-14}
          className="top-[12%] left-[46%] size-5"
          style={{
            background: "#a1a1aa",
            borderRadius: 3,
            boxShadow: "0 0 24px rgba(255,255,255,.6)",
          }}
        />
        <Floater
          mx={mx}
          my={my}
          depth={-52}
          dur={11}
          rot={-16}
          dy={22}
          className="bottom-[34%] right-[8%] size-8"
          style={{
            background: "rgba(161,161,170,.9)",
            clipPath: "polygon(0 0,100% 100%,0 100%)",
          }}
        />

        {/* logo: springs in, then tilts + glows on hover */}
        <motion.div
          style={{ x: logoX, y: logoY }}
          className="relative z-10 w-fit"
        >
          <motion.span
            className="absolute inset-0 rounded-3xl bg-white/30"
            animate={{ scale: [1, 1.6], opacity: [0.5, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.img
            src="/logo.png"
            alt="Logo"
            className="relative h-20 w-auto cursor-pointer drop-shadow-[0_8px_30px_rgba(255,255,255,0.35)]"
            initial={{ scale: 0, rotate: -180, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 160,
              damping: 14,
              delay: 0.1,
            }}
            whileHover={{ scale: 1.14, rotate: 8 }}
            whileTap={{ scale: 0.92, rotate: -8 }}
          />
        </motion.div>

        {/* copy */}
        <motion.div style={{ x: textX, y: textY }} className="relative z-10">
          <motion.h2
            variants={stagger(0.35, 0.08)}
            initial="hidden"
            animate="show"
            className="mb-5 text-5xl xl:text-6xl font-bold leading-[1.05] tracking-tight text-white"
          >
            {HEADING.map((w, n) => (
              <span
                key={n}
                className="mr-[0.25em] inline-block overflow-hidden pb-[0.12em] align-bottom"
              >
                <motion.span variants={rise} className="inline-block">
                  {w === "Web" ? (
                    <motion.span
                      className="inline-block bg-clip-text text-transparent"
                      style={{
                        backgroundImage:
                          "linear-gradient(90deg,#52525b,#ffffff,#a1a1aa,#52525b)",
                        backgroundSize: "200% auto",
                      }}
                      animate={{ backgroundPosition: ["0% 50%", "200% 50%"] }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      {w}
                    </motion.span>
                  ) : (
                    w
                  )}
                </motion.span>
              </span>
            ))}
          </motion.h2>

          <motion.p
            variants={stagger(1.0, 0.025)}
            initial="hidden"
            animate="show"
            className="text-lg xl:text-xl font-medium leading-snug tracking-tight text-zinc-400"
          >
            {COPY.map((w, n) => (
              <motion.span
                key={n}
                variants={fadeBlur}
                whileHover={{ y: -3, scale: 1.1 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                className="mr-[0.28em] inline-block cursor-default transition-colors duration-150 hover:text-white"
              >
                {w}
              </motion.span>
            ))}
          </motion.p>

          <motion.div
            variants={stagger(1.9, 0.1)}
            initial="hidden"
            animate="show"
          >
            <PromptCard />

            <ul className="mt-6 flex flex-wrap gap-2.5">
              {STEPS.map((s, n) => (
                <motion.li
                  key={s}
                  variants={fadeBlur}
                  whileHover={{ y: -5, scale: 1.07, rotate: n % 2 ? 2 : -2 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 350, damping: 16 }}
                  className="group cursor-default rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-colors duration-200 hover:border-white hover:bg-white hover:text-black"
                >
                  <span className="mr-2 font-semibold text-zinc-400 transition-colors group-hover:text-black">
                    0{n + 1}
                  </span>
                  {s}
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.6, duration: 1 }}
            className="mt-12 text-sm text-zinc-300"
          >
            Copyright {new Date().getFullYear()} Aurevo
          </motion.p>
        </motion.div>
      </div>
    </MotionConfig>
  );
};

export default LoginLeft;
