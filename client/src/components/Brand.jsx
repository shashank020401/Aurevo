import { useRef, useEffect } from "react";

/**
 * Brand wall — black gradient cards, 3D, interactive. React + Tailwind only.
 * - Five logo cards sit in one horizontal row on desktop, and wrap into a
 *   centered 2-column / 3-column grid on phones and tablets (no sideways scroll).
 * - Desktop (mouse): the whole row leans toward your cursor, a spotlight follows
 *   it, and hover lifts, tilts and adds a moving glare to each card.
 * - Touch: no hover dependence. Cards respond to press (:active) and tilt is
 *   ignored on touch so scrolling is never blocked.
 * - Keyboard: focusing a card gives it the same lift as hover.
 * - Reduced-motion users get a flat row with no animation.
 */

const logos = [
  {
    name: "ZAVERA",
    image: "https://zavera-three.vercel.app/logo.png",
  },
  {
    name: "CineAdda",
    image: "https://cineadda-ten.vercel.app/logo.png",
  },
  {
    name: "Sthira Living",
    image: "https://sthira-living-pearl.vercel.app/assets/logo-xGjJYZYe.png",
  },
  {
    name: "Beanos Coffee",
    image: "https://beanos-coffee.vercel.app/logo.png",
  },
  {
    name: "CONFERA",
    image: "https://confera-seven.vercel.app/assets/logo-Wru9j29E.png",
  },
];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function tilt(e) {
  // Touch scrolls the page; only mouse and pen drive the tilt.
  if (e.pointerType === "touch" || prefersReducedMotion()) return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  el.style.setProperty("--tx", `${((px - 0.5) * 22).toFixed(2)}deg`);
  el.style.setProperty("--ty", `${((0.5 - py) * 20).toFixed(2)}deg`);
  el.style.setProperty("--gx", `${px * 100}%`);
  el.style.setProperty("--gy", `${py * 100}%`);
}

function untilt(e) {
  const el = e.currentTarget;
  el.style.setProperty("--tx", "0deg");
  el.style.setProperty("--ty", "0deg");
  el.style.setProperty("--gx", "50%");
  el.style.setProperty("--gy", "50%");
}

function LogoCard({ logo, index }) {
  return (
    <li
      className="b3-slot"
      style={{ "--d": `${index * -1.1}s` }}
      tabIndex={0}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      onPointerCancel={untilt}
    >
      <div className="b3-float">
        <div className="b3-card">
          <div className="b3-face relative flex h-28 items-center justify-center rounded-2xl border border-white/10 px-4 md:h-36 md:px-6">
            <span
              aria-hidden="true"
              className="b3-glare pointer-events-none absolute inset-0 rounded-2xl"
              style={{
                background:
                  "radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,0.14), transparent 60%)",
              }}
            />
            <div className="b3-logo relative">
              <img src={logo.image} alt={`${logo.name} logo`} loading="lazy" decoding="async" draggable={false} />
            </div>
          </div>
        </div>
        <span aria-hidden="true" className="b3-shadow" />
      </div>
    </li>
  );
}

export default function Brand() {
  const root = useRef(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const move = (e) => {
    const el = root.current;
    if (!el || e.pointerType === "touch" || prefersReducedMotion()) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty("--px", ((clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty("--py", ((clientY - r.top) / r.height - 0.5).toFixed(3));
      el.style.setProperty("--mx", `${clientX - r.left}px`);
      el.style.setProperty("--my", `${clientY - r.top}px`);
    });
  };

  const leave = () => {
    const el = root.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  };

  return (
    <section
      ref={root}
      onPointerMove={move}
      onPointerLeave={leave}
      className="b3 relative overflow-hidden bg-black py-20 text-white md:py-32"
      style={{
        "--px": 0,
        "--py": 0,
        "--mx": "50%",
        "--my": "50%",
        paddingInline: "max(1rem, env(safe-area-inset-left), env(safe-area-inset-right))",
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), radial-gradient(560px circle at var(--mx) var(--my), rgba(255,255,255,0.12), transparent 70%)",
        backgroundSize: "18px 18px, 100% 100%",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
        .b3, .b3 * { font-family: 'Poppins', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; -webkit-tap-highlight-color: transparent; }

        .b3 .stage { perspective: 1400px; -webkit-perspective: 1400px; }

        /* Gentler lean on phones and tablets, full lean on desktop */
        .b3 .wall {
          transform-style: preserve-3d;
          transform: rotateX(calc(6deg + var(--py) * -8deg)) rotateY(calc(var(--px) * 14deg));
          transition: transform 250ms ease-out;
        }
        @media (min-width: 1024px) {
          .b3 .wall { transform: rotateX(calc(14deg + var(--py) * -8deg)) rotateY(calc(var(--px) * 14deg)); }
        }
        .b3 .title { transform: translateZ(60px); }

        /* Wrapping row: no overflow, so 3D is never flattened and nothing scrolls sideways */
        .b3 .rail {
          transform-style: preserve-3d;
          display: flex; flex-wrap: wrap; justify-content: center;
          gap: 3rem 1.25rem;
          padding: 3rem 0 3.5rem; margin: 0; list-style: none;
        }
        .b3 .b3-slot {
          flex: 0 0 calc(50% - 0.625rem); min-width: 0; outline: none;
          transform-style: preserve-3d;
        }
        @media (max-width: 359px) { .b3 .b3-slot { flex: 0 0 100%; max-width: 16rem; } }
        @media (min-width: 640px) { .b3 .b3-slot { flex: 0 0 calc(33.333% - 0.84rem); } }
        @media (min-width: 1024px) {
          .b3 .rail { flex-wrap: nowrap; }
          .b3 .b3-slot { flex: 1 1 0; }
        }

        .b3 .b3-float {
          position: relative; transform-style: preserve-3d;
          animation: b3-bob 6s ease-in-out infinite; animation-delay: var(--d);
        }
        .b3 .b3-card { transform-style: preserve-3d; transition: transform 450ms cubic-bezier(.2,.8,.2,1); }

        /* Black gradient card face */
        .b3 .b3-face {
          transform-style: preserve-3d;
          transform: rotateX(var(--ty,0deg)) rotateY(var(--tx,0deg));
          background: linear-gradient(145deg, #232329 0%, #0e0e12 50%, #000000 100%);
          transition: transform 140ms ease-out, box-shadow 300ms;
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,.12),
            0 8px 0 0 #1c1c21,
            0 26px 44px rgba(255,255,255,.07);
        }
        .b3 .b3-logo {
          max-width: 100%;
          transform: translateZ(26px);
          transition: transform 400ms cubic-bezier(.2,.8,.2,1), filter 300ms;
          filter: drop-shadow(0 6px 8px rgba(255,255,255,.08));
        }
        .b3 .b3-logo img { display: block; width: 130px; max-width: 100%; height: 44px; object-fit: contain; }
        .b3 .b3-glare { opacity: 0; transition: opacity 300ms; }

        .b3 .b3-shadow {
          position: absolute; left: 10%; right: 10%; bottom: -2.4rem; height: 1.2rem; border-radius: 50%;
          background: radial-gradient(ellipse, rgba(255,255,255,.28), transparent 70%);
          transform: translateZ(-60px); filter: blur(4px);
          animation: b3-shadow 6s ease-in-out infinite; animation-delay: var(--d);
        }

        /* Active state: keyboard focus and finger press, works on every device */
        .b3 .b3-slot:focus-visible, .b3 .b3-slot:active { z-index: 5; }
        .b3 .b3-slot:focus-visible .b3-card, .b3 .b3-slot:active .b3-card { transform: translateZ(90px) scale(1.06); }
        .b3 .b3-slot:focus-visible .b3-face, .b3 .b3-slot:active .b3-face {
          box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 12px 0 0 #2a2a31, 0 44px 80px rgba(255,255,255,.16);
        }
        .b3 .b3-slot:focus-visible .b3-logo, .b3 .b3-slot:active .b3-logo { transform: translateZ(70px) scale(1.06); filter: drop-shadow(0 18px 14px rgba(255,255,255,.14)); }
        .b3 .b3-slot:focus-visible .b3-glare, .b3 .b3-slot:active .b3-glare { opacity: 1; }
        .b3 .b3-slot:focus-visible .b3-face { outline: 2px solid #fff; outline-offset: 4px; }

        /* Hover only where a real mouse exists, so touch screens never get a stuck hover */
        @media (hover: hover) and (pointer: fine) {
          .b3 .b3-slot:hover { z-index: 5; }
          .b3 .b3-slot:hover .b3-card { transform: translateZ(90px) scale(1.08); }
          .b3 .b3-slot:hover .b3-face {
            box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 12px 0 0 #2a2a31, 0 44px 80px rgba(255,255,255,.16);
          }
          .b3 .b3-slot:hover .b3-logo { transform: translateZ(70px) scale(1.06); filter: drop-shadow(0 18px 14px rgba(255,255,255,.14)); }
          .b3 .b3-slot:hover .b3-glare { opacity: 1; }
        }

        @keyframes b3-bob { 0%,100% { transform: translateY(0) translateZ(0); } 50% { transform: translateY(-14px) translateZ(24px); } }
        @keyframes b3-shadow { 0%,100% { opacity: .9; transform: translateZ(-60px) scaleX(1); } 50% { opacity: .45; transform: translateZ(-60px) scaleX(.82); } }

        @media (prefers-reduced-motion: reduce) {
          .b3 .wall { transform: none; transition: none; }
          .b3 .title { transform: none; }
          .b3 .b3-float, .b3 .b3-shadow { animation: none; }
          .b3 .b3-card, .b3 .b3-face, .b3 .b3-logo, .b3 .b3-glare { transition: none; }
          .b3 .b3-slot:active .b3-card, .b3 .b3-slot:focus-visible .b3-card,
          .b3 .b3-slot:active .b3-logo, .b3 .b3-slot:focus-visible .b3-logo { transform: none; }
        }
      `}</style>

      <div className="stage mx-auto max-w-6xl">
        <div className="wall">
          <h3 className="title mx-auto max-w-2xl text-center text-xl font-semibold leading-snug md:text-3xl">
            Leading creators and businesses trust Aurevo to bring their website ideas to life.
          </h3>
          <ul className="rail mt-6" role="list">
            {logos.map((logo, i) => (
              <LogoCard key={logo.name} logo={logo} index={i} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}