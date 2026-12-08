import { useEffect, useRef, useState } from "react";

/**
 * Aurevo Gallery — black & white, 3D, interactive.
 * No extra dependencies: React + Tailwind only.
 *
 * - A 3D "fan" of slabs: the active slab opens up and faces you, the others
 *   angle away and sink back in depth.
 * - On load the slabs fan out one after another (one-time entrance).
 * - The active slab tilts toward your cursor, the photo shifts a little the
 *   other way (parallax), and a glare follows the pointer.
 * - A light sweep plays across a slab each time it opens.
 * - "View design" is a real link: set `href` on each item below.
 *   Default is "#". Set `newTab: false` to open in the same tab.
 * - Hover, tap, focus or use ← → keys to switch slabs.
 * - Mirror reflection under the row (Chrome / Safari / Edge; others skip it).
 * - Reduced-motion users get instant, flat transitions.
 */

const creations = [
  {
    image: "https://plus.unsplash.com/premium_photo-1683120866174-b16eec650402?q=80&w=880&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    alt: "Modern website design created with AI",
    title: "STHIRA LIVING",
    href: "https://sthira-living-pearl.vercel.app/", // TODO: replace with the real URL
    newTab: true,
  },
  {
    image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    alt: "Creative website layout",
    title: "ZAVÉRA",
    href: "https://zavera-three.vercel.app/",
    newTab: true,
  },
  {
    image: "https://plus.unsplash.com/premium_photo-1710961232986-36cead00da3c?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    alt: "Modern digital design",
    title: "CineAdda",
    href: "https://cineadda-ten.vercel.app/",
    newTab: true,
  },
  {
    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    alt: "Creative website inspiration",
    title: "BEANOS COFFEE",
    href: "https://beanos-coffee.vercel.app/",
    newTab: true,
  },
  {
    image: "https://images.unsplash.com/photo-1766074903112-79661da9ab45?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    alt: "Professional website design",
    title: "CONFERA",
    href: "https://confera-seven.vercel.app/",
    newTab: true,
  },
  {
    image: "https://plus.unsplash.com/premium_photo-1683746792239-6ce8cdd3ac78?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    alt: "Digital creative workspace",
    title: "Curato",
    href: "https://curato-theta.vercel.app/",
    newTab: true,
  },
];

export default function Gallery() {
  const [active, setActive] = useState(2);
  // 0 = collapsed, 1 = fanning out (staggered), 2 = settled
  const [phase, setPhase] = useState(0);
  const root = useRef(null);
  const slabs = useRef([]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setPhase(1));
    const done = setTimeout(() => setPhase(2), 1400);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
    };
  }, []);

  const spotlight = (e) => {
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const tilt = (e, isActive) => {
    if (!isActive) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tx", `${((px - 0.5) * 10).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${((0.5 - py) * 8).toFixed(2)}deg`);
    el.style.setProperty("--ox", `${((0.5 - px) * 16).toFixed(1)}px`);
    el.style.setProperty("--oy", `${((0.5 - py) * 12).toFixed(1)}px`);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  };

  const untilt = (e) => {
    const el = e.currentTarget;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
    el.style.setProperty("--ox", "0px");
    el.style.setProperty("--oy", "0px");
    el.style.setProperty("--gx", "50%");
    el.style.setProperty("--gy", "50%");
  };

  const onKeyDown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = Math.max(
      0,
      Math.min(creations.length - 1, active + (e.key === "ArrowRight" ? 1 : -1)),
    );
    setActive(next);
    slabs.current[next]?.focus();
  };

  return (
    <section
      ref={root}
      onPointerMove={spotlight}
      className="g3d relative overflow-hidden bg-black px-4 pb-28 pt-20 text-white"
      style={{
        "--mx": "50%",
        "--my": "30%",
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), radial-gradient(520px circle at var(--mx) var(--my), rgba(255,255,255,0.1), transparent 70%)",
        backgroundSize: "18px 18px, 100% 100%",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        .g3d, .g3d * { font-family: 'Poppins', sans-serif; }

        .g3d .extrude {
          text-shadow:
            1px 1px 0 #52525b, 2px 2px 0 #52525b, 3px 3px 0 #3f3f46,
            4px 4px 0 #3f3f46, 5px 5px 0 #27272a, 6px 6px 0 #27272a,
            6px 14px 22px rgba(255,255,255,.12);
        }

        .g3d .row { perspective: 1600px; perspective-origin: 50% 35%; --a: 26deg; }
        @media (max-width: 640px) { .g3d .row { --a: 12deg; } }

        .g3d .slab {
          transform-style: preserve-3d;
          transition:
            flex 700ms cubic-bezier(.2,.8,.2,1),
            transform 700ms cubic-bezier(.2,.8,.2,1),
            opacity 600ms ease,
            box-shadow 700ms;
          -webkit-box-reflect: below 6px linear-gradient(transparent 62%, rgba(255,255,255,.2));
        }
        .g3d .face { transition: transform 160ms ease-out; transform: rotateX(var(--ty,0deg)) rotateY(var(--tx,0deg)); }
        .g3d .parallax { transition: transform 200ms ease-out; transform: translate(var(--ox,0px), var(--oy,0px)); }
        .g3d .photo { transition: filter 600ms, transform 900ms cubic-bezier(.2,.8,.2,1); }

        /* light sweep that plays every time a slab opens */
        .g3d .sweep {
          background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.55) 50%, transparent 65%);
          transform: translateX(-120%);
          animation: g3d-sweep 900ms cubic-bezier(.4,.1,.2,1) 120ms forwards;
        }
        @keyframes g3d-sweep { to { transform: translateX(120%); } }

        .g3d .key {
          box-shadow: 0 5px 0 0 #a1a1aa, 0 12px 28px rgba(255,255,255,.2);
          transition: transform .1s, box-shadow .1s;
        }
        .g3d .key:hover { transform: translateY(-2px); box-shadow: 0 7px 0 0 #a1a1aa, 0 16px 34px rgba(255,255,255,.28); }
        .g3d .key:active { transform: translateY(5px); box-shadow: 0 0 0 0 #a1a1aa; }
        .g3d .key:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
        .g3d .key .arrow { transition: transform .25s cubic-bezier(.2,.8,.2,1); }
        .g3d .key:hover .arrow { transform: translate(2px, -2px); }

        @media (prefers-reduced-motion: reduce) {
          .g3d .slab, .g3d .face, .g3d .photo, .g3d .parallax { transition: none; }
          .g3d .sweep { display: none; }
        }
      `}</style>

      {/* Heading */}
      <h1 className="extrude mx-auto max-w-2xl text-center text-4xl font-bold leading-[1.1] md:text-6xl">
        Explore Websites Built with AI
      </h1>
      <p className="mx-auto mt-6 max-w-lg text-center text-sm text-zinc-400 md:text-base">
        Discover creative website designs and stunning digital experiences. Get
        inspired and turn your ideas into reality with Aurevo AI.
      </p>

      {/* 3D slab row */}
      <div
        className="row mx-auto mt-16 flex h-[380px] w-full max-w-5xl items-stretch gap-2 md:h-[440px] md:gap-3"
        role="group"
        aria-label="Website gallery"
        onKeyDown={onKeyDown}
      >
        {creations.map((c, i) => {
          const d = i - active;
          const isActive = d === 0;
          const sign = d < 0 ? 1 : d > 0 ? -1 : 0;
          const settled = phase > 0;
          return (
            // A div (not a button) so the "View design" link inside is valid HTML.
            <div
              key={c.image}
              ref={(el) => (slabs.current[i] = el)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${c.title}, ${i + 1} of ${creations.length}`}
              aria-current={isActive ? "true" : undefined}
              tabIndex={isActive ? 0 : -1}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              onPointerMove={(e) => tilt(e, isActive)}
              onPointerLeave={untilt}
              className={`slab relative min-w-0 cursor-pointer rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black ${
                isActive
                  ? "shadow-[0_0_80px_rgba(255,255,255,0.22)]"
                  : "shadow-[0_20px_40px_rgba(0,0,0,0.8)]"
              }`}
              style={{
                flex: isActive ? 5 : 1,
                opacity: settled ? 1 : 0,
                transform: settled
                  ? `translateZ(${isActive ? 90 : -45 * Math.abs(d)}px) rotateY(calc(var(--a) * ${sign}))`
                  : "translateZ(-320px) rotateY(0deg)",
                transformOrigin: sign === 1 ? "right center" : sign === -1 ? "left center" : "center",
                transitionDelay: phase === 1 ? `${i * 90}ms` : "0ms",
                zIndex: 10 - Math.abs(d),
              }}
            >
              <div
                className={`face relative h-full w-full overflow-hidden rounded-xl border ${
                  isActive ? "border-white" : "border-white/20"
                }`}
              >
                <div className="parallax absolute inset-0">
                  <img
                    src={c.image}
                    alt={c.alt}
                    draggable="false"
                    className={`photo h-full w-full object-cover object-center ${
                      isActive ? "scale-105 brightness-100 grayscale-0" : "scale-110 brightness-50 grayscale"
                    }`}
                  />
                </div>

                {/* glare that follows the cursor */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                  style={{
                    background:
                      "radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,0.28), transparent 55%)",
                  }}
                />

                {/* light sweep: remounts (and replays) each time this slab opens */}
                {isActive && phase === 2 && (
                  <span aria-hidden="true" className="sweep pointer-events-none absolute inset-0" />
                )}

                {/* bottom fade for caption legibility */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/90 to-transparent"
                />

                {/* collapsed: vertical title */}
                <span
                  className={`absolute bottom-4 left-1/2 -translate-x-1/2 text-xs font-medium text-white/80 transition-opacity duration-300 [writing-mode:vertical-rl] ${
                    isActive ? "opacity-0" : "opacity-100"
                  }`}
                >
                  {c.title}
                </span>

                {/* expanded: caption + action */}
                <div
                  className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 transition-all duration-500 md:p-5 ${
                    isActive ? "translate-y-0 opacity-100 delay-200" : "pointer-events-none translate-y-3 opacity-0"
                  }`}
                  style={{ transform: isActive ? "translateZ(40px)" : undefined }}
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold md:text-lg">{c.title}</p>
                    <p className="truncate text-xs text-zinc-400">Built with Aurevo AI</p>
                  </div>

                  {/* Redirects to c.href — "#" by default */}
                  <a
                    href={c.href}
                    target={c.newTab ? "_blank" : undefined}
                    rel={c.newTab ? "noopener noreferrer" : undefined}
                    tabIndex={isActive ? 0 : -1}
                    aria-label={`View design: ${c.title}`}
                    onClick={(e) => e.stopPropagation()}
                    className="key inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-black no-underline"
                  >
                    View Website
                    <svg
                      className="arrow h-3 w-3"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 9l6-6M4 3h5v5" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}