import { useRef } from "react";

/**
 * Aurevo Testimonials — black & white, 3D, interactive.
 * No extra dependencies: React + Tailwind only.
 *
 * - Two marquee rows run in opposite directions on a tilted 3D "wall";
 *   the back row sits deeper, so the rows parallax against each other.
 * - The wall leans toward your cursor; a spotlight follows it.
 * - Cards alternate white / black like a checkerboard.
 * - Hover a row to pause it; the hovered card lifts toward you and tilts
 *   with a moving glare.
 * - Reduced-motion users get a flat, wrapped grid with no animation.
 */

const cardsData = [
  {
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7awDuGwIqZZfzKDsg2rPu668_QCs4f2nLzV2apYQu_A&s=10",
    name: "Vijay",
    handle: "@actorvijay",
    date: "May 04, 2026",
    review:
      "Aurevo makes website creation incredibly simple. I turned my idea into a professional-looking website in minutes without writing a single line of code.",
  },
  {
    image: "https://pbs.twimg.com/profile_images/1560854097481216000/jMpqT9Br_400x400.jpg",
    name: "K L Rahul",
    handle: "@klrahul",
    date: "April 18, 2025",
    review:
      "The AI-powered customization is impressive! I can describe the changes I want, and Aurevo helps transform my website exactly how I imagined.",
  },
  {
    image: "https://github.com/shashank01-kl/Port/blob/main/08.webp?raw=true",
    name: "ShankVerse",
    handle: "@Shankverse",
    date: "June 5, 2025",
    review:
      "Aurevo has completely changed how I approach web design. Creating responsive, modern websites from simple prompts feels effortless.",
  },
  {
    image: "https://pbs.twimg.com/profile_images/1849116810290831360/YMxqVvcd_400x400.jpg",
    name: "Rashmika Mandanna",
    handle: "@iamRashmika",
    date: "May 10, 2025",
    review:
      "From generating layouts to refining individual sections, Aurevo makes the entire website-building process faster and more intuitive.",
  },
];

const VERIFIED =
  "M4.555.72a4 4 0 0 1-.297.24c-.179.12-.38.202-.59.244a4 4 0 0 1-.38.041c-.48.039-.721.058-.922.129a1.63 1.63 0 0 0-.992.992c-.071.2-.09.441-.129.922a4 4 0 0 1-.041.38 1.6 1.6 0 0 1-.245.59 3 3 0 0 1-.239.297c-.313.368-.47.551-.56.743-.213.444-.213.96 0 1.404.09.192.247.375.56.743.125.146.187.219.24.297.12.179.202.38.244.59.018.093.026.189.041.38.039.48.058.721.129.922.163.464.528.829.992.992.2.071.441.09.922.129.191.015.287.023.38.041.21.042.411.125.59.245.078.052.151.114.297.239.368.313.551.47.743.56.444.213.96.213 1.404 0 .192-.09.375-.247.743-.56.146-.125.219-.187.297-.24.179-.12.38-.202.59-.244a4 4 0 0 1 .38-.041c.48-.039.721-.058.922-.129.464-.163.829-.528.992-.992.071-.2.09-.441.129-.922a4 4 0 0 1 .041-.38c.042-.21.125-.411.245-.59.052-.078.114-.151.239-.297.313-.368.47-.551.56-.743.213-.444.213-.96 0-1.404-.09-.192-.247-.375-.56-.743a4 4 0 0 1-.24-.297 1.6 1.6 0 0 1-.244-.59 3 3 0 0 1-.041-.38c-.039-.48-.058-.721-.129-.922a1.63 1.63 0 0 0-.992-.992c-.2-.071-.441-.09-.922-.129a4 4 0 0 1-.38-.041 1.6 1.6 0 0 1-.59-.245A3 3 0 0 1 7.445.72C7.077.407 6.894.25 6.702.16a1.63 1.63 0 0 0-1.404 0c-.192.09-.375.247-.743.56m4.07 3.998a.488.488 0 0 0-.691-.69l-2.91 2.91-.958-.957a.488.488 0 0 0-.69.69l1.302 1.302c.19.191.5.191.69 0z";

const X_LOGO =
  "m.027 0 4.247 5.516L0 10h.962l3.742-3.926L7.727 10H11L6.514 4.174 10.492 0H9.53L6.084 3.616 3.3 0zM1.44.688h1.504l6.64 8.624H8.082z";

function tilt(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width;
  const py = (e.clientY - r.top) / r.height;
  el.style.setProperty("--tx", `${((px - 0.5) * 14).toFixed(2)}deg`);
  el.style.setProperty("--ty", `${((0.5 - py) * 12).toFixed(2)}deg`);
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

function Card({ card, dark, hidden }) {
  const muted = dark ? "text-zinc-400" : "text-zinc-500";
  return (
    <article
      aria-hidden={hidden || undefined}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      className={`t3-card dup-${hidden ? "y" : "n"} mx-3 w-72 shrink-0 cursor-default md:w-80 ${
        dark ? "t3-dark" : "t3-light"
      }`}
    >
      <div
        className={`t3-face relative overflow-hidden rounded-xl border p-5 ${
          dark ? "border-white/40 bg-black text-white" : "border-white bg-white text-black"
        }`}
      >
        <span
          aria-hidden="true"
          className="t3-glare pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at var(--gx,50%) var(--gy,50%), ${
              dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.12)"
            }, transparent 60%)`,
          }}
        />

        <div className="relative flex items-center gap-3">
          <img
            className={`size-11 rounded-full object-cover ring-2 ${
              dark ? "ring-white/60" : "ring-black"
            }`}
            src={card.image}
            alt={card.name}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="truncate text-sm font-semibold">{card.name}</p>
              <svg className="shrink-0" width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-label="Verified">
                <path fillRule="evenodd" clipRule="evenodd" d={VERIFIED} />
              </svg>
            </div>
            <span className={`text-xs ${muted}`}>{card.handle}</span>
          </div>
        </div>

        <p className={`relative py-4 text-sm leading-relaxed ${dark ? "text-zinc-200" : "text-zinc-800"}`}>
          {card.review}
        </p>

        <div className={`relative flex items-center justify-between text-xs ${muted}`}>
          <div className="flex items-center gap-1.5">
            <span>Posted on</span>
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X"
              tabIndex={hidden ? -1 : 0}
              className={`rounded-sm focus-visible:outline-none focus-visible:ring-2 ${
                dark ? "hover:text-white focus-visible:ring-white" : "hover:text-black focus-visible:ring-black"
              }`}
            >
              <svg width="11" height="10" viewBox="0 0 11 10" fill="none">
                <path d={X_LOGO} fill="currentColor" />
              </svg>
            </a>
          </div>
          <p>{card.date}</p>
        </div>
      </div>
    </article>
  );
}

function Row({ cards, reverse, parity, depth }) {
  const doubled = [...cards, ...cards];
  return (
    <div className="t3-row py-6" style={{ transform: `translateZ(${depth}px)` }}>
      <div className={`t3-track flex w-max ${reverse ? "t3-reverse" : ""}`}>
        {doubled.map((card, i) => (
          <Card
            key={i}
            card={card}
            dark={(i + parity) % 2 === 1}
            hidden={i >= cards.length}
          />
        ))}
      </div>
    </div>
  );
}

export default function Testimonial() {
  const root = useRef(null);

  const move = (e) => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--px", (px - 0.5).toFixed(3));
    el.style.setProperty("--py", (py - 0.5).toFixed(3));
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const leave = () => {
    const el = root.current;
    if (!el) return;
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  };

  return (
    <section
      ref={root}
      onPointerMove={move}
      onPointerLeave={leave}
      className="t3 relative overflow-hidden bg-black py-24 text-white"
      style={{
        "--px": 0,
        "--py": 0,
        "--mx": "50%",
        "--my": "50%",
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), radial-gradient(520px circle at var(--mx) var(--my), rgba(255,255,255,0.1), transparent 70%)",
        backgroundSize: "18px 18px, 100% 100%",
        WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 10%, #000 90%, transparent 100%)",
        maskImage: "linear-gradient(to right, transparent 0, #000 10%, #000 90%, transparent 100%)",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
        .t3, .t3 * { font-family: 'Poppins', sans-serif; }

        .t3 .stage { perspective: 1300px; }
        .t3 .wall {
          --bx: 16deg; --by: -14deg;
          transform-style: preserve-3d;
          transform: rotateX(calc(var(--bx) + var(--py) * -8deg)) rotateY(calc(var(--by) + var(--px) * 10deg)) rotateZ(-4deg);
          transition: transform 250ms ease-out;
        }
        @media (max-width: 640px) { .t3 .wall { --bx: 10deg; --by: -8deg; } }

        .t3 .t3-row { transform-style: preserve-3d; }
        .t3 .t3-track { transform-style: preserve-3d; animation: t3-scroll 42s linear infinite; }
        .t3 .t3-reverse { animation-direction: reverse; }
        .t3 .t3-row:hover .t3-track { animation-play-state: paused; }

        .t3 .t3-card {
          transform-style: preserve-3d;
          transition: transform 400ms cubic-bezier(.2,.8,.2,1);
        }
        .t3 .t3-card:hover { transform: translateZ(80px) scale(1.06); z-index: 5; }
        .t3 .t3-face {
          transition: transform 140ms ease-out, box-shadow 300ms;
          transform: rotateX(var(--ty,0deg)) rotateY(var(--tx,0deg));
        }
        .t3 .t3-light .t3-face { box-shadow: 0 7px 0 0 #a1a1aa, 0 24px 40px rgba(255,255,255,.1); }
        .t3 .t3-dark  .t3-face { box-shadow: 0 7px 0 0 #3f3f46, 0 24px 40px rgba(0,0,0,.6); }
        .t3 .t3-card:hover .t3-face { box-shadow: 0 10px 0 0 #71717a, 0 40px 70px rgba(255,255,255,.28); }
        .t3 .t3-glare { opacity: 0; transition: opacity 300ms; }
        .t3 .t3-card:hover .t3-glare { opacity: 1; }

        @keyframes t3-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }

        @media (prefers-reduced-motion: reduce) {
          .t3 .wall { transform: none; }
          .t3 .t3-track { animation: none; width: auto; flex-wrap: wrap; justify-content: center; }
          .t3 .dup-y { display: none; }
          .t3 .t3-card, .t3 .t3-face { transition: none; }
        }
      `}</style>

      <div className="stage mx-auto">
        <div className="wall -mx-[15%]">
          <Row cards={cardsData} parity={0} depth={0} />
          <Row cards={[...cardsData].reverse()} parity={1} depth={-70} reverse />
        </div>
      </div>
    </section>
  );
}