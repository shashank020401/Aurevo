import { useRef } from "react";

/**
 * Aurevo CTA — black & white, 3D, interactive.
 * No extra dependencies: React + Tailwind only.
 *
 * - The whole card tilts in 3D toward your cursor / finger.
 * - Every layer sits at a different depth, so it parallaxes as it tilts.
 * - A spotlight follows the pointer across a dot grid.
 * - A wireframe cube (with a counter-spinning core) and two orbit rings float on the right.
 * - The heading is extruded; the button is a physical key that presses down.
 * - Reduced-motion users get a still, flat version.
 */

const AVATARS = [
  "https://github.com/shashank01-kl/Port/blob/main/09.png?raw=true",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
  "https://github.com/shashank01-kl/Port/blob/main/images.jpg?raw=true",
];

const CUBE_FACES = [
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateY(180deg)",
  "rotateY(-90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
];

const CHIPS = [
  { text: "Describe it", cls: "left-[4%] top-[8%]", z: 90, delay: "0s" },
  { text: "Watch it build", cls: "right-[6%] top-[16%]", z: 120, delay: "-1.6s" },
  { text: "Publish it", cls: "right-[22%] bottom-[8%]", z: 70, delay: "-3.1s" },
];

const STAR =
  "M5.855 0.4635C6.005 0.0029 6.657 0.0029 6.806 0.4635L7.827 3.604C7.894 3.81 8.086 3.949 8.302 3.949H11.604C12.089 3.949 12.29 4.569 11.898 4.854L9.227 6.795C9.052 6.922 8.978 7.148 9.045 7.354L10.066 10.494C10.215 10.955 9.688 11.338 9.296 11.053L6.625 9.112C6.45 8.985 6.212 8.985 6.037 9.112L3.366 11.053C2.974 11.338 2.446 10.955 2.596 10.494L3.617 7.354C3.683 7.148 3.61 6.922 3.435 6.795L0.763 4.854C0.372 4.569 0.573 3.949 1.057 3.949H4.359C4.576 3.949 4.768 3.81 4.835 3.604L5.855 0.4635Z";

export default function CTA({ onGetStarted }) {
  const card = useRef(null);
  const handleGetStarted = () => {
    if (typeof onGetStarted === "function") {
      onGetStarted();
      return;
    }

    const promptInput = document.getElementById("prompt-input");
    promptInput?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => promptInput?.querySelector("textarea")?.focus(), 500);
  };

  const move = (e) => {
    const el = card.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transition = "transform 120ms ease-out";
    el.style.transform = `rotateX(${((0.5 - py) * 12).toFixed(2)}deg) rotateY(${(
      (px - 0.5) *
      16
    ).toFixed(2)}deg)`;
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };

  const leave = () => {
    const el = card.current;
    if (!el) return;
    el.style.transition = "transform 700ms cubic-bezier(.2,.8,.2,1)";
    el.style.transform = "rotateX(0deg) rotateY(0deg)";
    el.style.setProperty("--mx", "30%");
    el.style.setProperty("--my", "20%");
  };

  return (
    <section className="cta3d bg-black px-3 py-16 md:px-6">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        .cta3d, .cta3d * { font-family: 'Poppins', sans-serif; }

        .cta3d .stage { perspective: 1400px; }
        .cta3d .card { transform-style: preserve-3d; will-change: transform; --mx: 30%; --my: 20%; }

        .cta3d .extrude {
          text-shadow:
            1px 1px 0 #52525b, 2px 2px 0 #52525b, 3px 3px 0 #3f3f46,
            4px 4px 0 #3f3f46, 5px 5px 0 #27272a, 6px 6px 0 #27272a,
            7px 14px 22px rgba(255,255,255,.12);
        }

        .cta3d .cube { transform-style: preserve-3d; animation: c3-spin 16s linear infinite; }
        .cta3d .core { transform-style: preserve-3d; animation: c3-spin-rev 9s linear infinite; }
        .cta3d .ring-a { animation: c3-ring-a 14s linear infinite; }
        .cta3d .ring-b { animation: c3-ring-b 20s linear infinite; }
        .cta3d .chip { animation: c3-float 6s ease-in-out infinite; }
        .cta3d .shine { animation: c3-shine 3.2s ease-in-out infinite; }

        .cta3d .key { box-shadow: 0 7px 0 0 #a1a1aa, 0 18px 40px rgba(255,255,255,.22); transition: transform .1s, box-shadow .1s; }
        .cta3d .key:hover { transform: translateY(-2px); box-shadow: 0 9px 0 0 #a1a1aa, 0 24px 50px rgba(255,255,255,.3); }
        .cta3d .key:active { transform: translateY(7px); box-shadow: 0 0 0 0 #a1a1aa, 0 4px 14px rgba(255,255,255,.2); }

        @keyframes c3-spin { from { transform: rotateX(-24deg) rotateY(0deg); } to { transform: rotateX(-24deg) rotateY(360deg); } }
        @keyframes c3-spin-rev { from { transform: rotateX(30deg) rotateY(360deg); } to { transform: rotateX(30deg) rotateY(0deg); } }
        @keyframes c3-ring-a { from { transform: rotateX(72deg) rotateZ(0deg); } to { transform: rotateX(72deg) rotateZ(360deg); } }
        @keyframes c3-ring-b { from { transform: rotateX(72deg) rotateY(38deg) rotateZ(360deg); } to { transform: rotateX(72deg) rotateY(38deg) rotateZ(0deg); } }
        @keyframes c3-float { 0%,100% { translate: 0 0; } 50% { translate: 0 -10px; } }
        @keyframes c3-shine { 0% { transform: translateX(-130%) skewX(-18deg); } 55%,100% { transform: translateX(330%) skewX(-18deg); } }

        @media (prefers-reduced-motion: reduce) {
          .cta3d .cube, .cta3d .core, .cta3d .ring-a, .cta3d .ring-b, .cta3d .chip, .cta3d .shine { animation: none; }
        }
      `}</style>

      <div className="stage mx-auto max-w-5xl">
        <div
          ref={card}
          onPointerMove={move}
          onPointerLeave={leave}
          className="card relative min-h-[460px] rounded-3xl"
        >
          {/* Background layer (clipped, so the 3D layers above can overflow) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-3xl border border-white/20 bg-black shadow-[0_40px_120px_rgba(255,255,255,0.08)]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px), radial-gradient(420px circle at var(--mx) var(--my), rgba(255,255,255,0.16), transparent 70%)",
              backgroundSize: "18px 18px, 100% 100%",
            }}
          />

          {/* Orbit rings + cube (right side) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[4%] top-1/2 hidden h-[340px] w-[340px] -translate-y-1/2 md:block"
            style={{ transformStyle: "preserve-3d", transform: "translateZ(60px)" }}
          >
            <div
              className="ring-a absolute inset-0 rounded-full border border-white/50"
              style={{ transformStyle: "preserve-3d" }}
            >
              <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-white shadow-[0_0_18px_#fff]" />
            </div>
            <div className="ring-b absolute inset-6 rounded-full border border-dashed border-white/30">
              <span className="absolute -bottom-1 left-1/2 size-2 rounded-full bg-zinc-300 shadow-[0_0_12px_#fff]" />
            </div>

            <div className="absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2">
              <div className="cube relative size-full">
                {CUBE_FACES.map((t, i) => (
                  <div
                    key={t}
                    className={`absolute inset-0 border border-white/80 ${
                      i === 0 ? "bg-white/90" : "bg-white/[0.06]"
                    }`}
                    style={{ transform: `${t} translateZ(80px)` }}
                  />
                ))}
                <div
                  className="core absolute left-1/2 top-1/2 size-20 -ml-10 -mt-10"
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {CUBE_FACES.map((t) => (
                    <div
                      key={t}
                      className="absolute inset-0 border border-white bg-black/70"
                      style={{ transform: `${t} translateZ(40px)` }}
                    />
                  ))}
                </div>
              </div>
            </div>
            {/* contact shadow */}
            <div className="absolute -bottom-6 left-1/2 h-4 w-40 -translate-x-1/2 rounded-full bg-white/15 blur-xl" />
          </div>

          {/* Floating step chips */}
          {CHIPS.map((c) => (
            <div
              key={c.text}
              aria-hidden="true"
              className={`absolute hidden md:block ${c.cls}`}
              style={{ transform: `translateZ(${c.z}px)` }}
            >
              <span
                className="chip block rounded-full border border-white/30 bg-black/80 px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_6px_0_0_#27272a]"
                style={{ animationDelay: c.delay }}
              >
                {c.text}
              </span>
            </div>
          ))}

          {/* Content */}
          <div
            className="relative flex flex-col items-start px-7 py-14 text-left text-white md:px-16 md:py-20"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div className="flex items-center" style={{ transform: "translateZ(40px)" }}>
              <div className="flex -space-x-3 pr-3">
                {AVATARS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt="Aurevo community member"
                    className="size-9 rounded-full border-2 border-black object-cover transition hover:-translate-y-1"
                    style={{ zIndex: i + 1 }}
                  />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-px" aria-label="Rated 5 out of 5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <svg key={s} width="13" height="12" viewBox="0 0 13 12" fill="#fff" aria-hidden="true">
                      <path d={STAR} />
                    </svg>
                  ))}
                </div>
                <p className="text-sm text-zinc-400">Your ideas. Your website. Powered by AI.</p>
              </div>
            </div>

            <h1
              className="extrude mt-7 max-w-xl text-4xl font-bold leading-[1.1] md:text-[56px]"
              style={{ transform: "translateZ(80px)" }}
            >
              Ready to Build Your Website with AI?
            </h1>

            <p
              className="mt-5 max-w-md text-lg text-zinc-300"
              style={{ transform: "translateZ(45px)" }}
            >
              Turn your ideas into stunning websites with Aurevo.
            </p>

            <div style={{ transform: "translateZ(100px)" }} className="mt-9">
              <button
                type="button"
                onClick={handleGetStarted}
                className="key relative overflow-hidden rounded-full bg-white px-12 py-3.5 text-sm font-semibold text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black"
              >
                <span
                  aria-hidden="true"
                  className="shine pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-black/15 to-transparent"
                />
                <span className="relative cursor-pointer">Get Started</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}