import { useRef } from "react";

const CHIPS = [
  { text: "Create", cls: "right-[2%] top-[14%]", z: 150, delay: "0s" },
  { text: "Customize", cls: "right-[2%] top-[50%]", z: 120, delay: "-2s" },
  { text: "Launch", cls: "right-[40%] bottom-[7%]", z: 90, delay: "-4s" },
];

export default function Promotional() {
  const stack = useRef(null);
  const stage = useRef(null);

  const move = (e) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = stack.current;
    const st = stage.current;
    if (!el || !st) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transition = "transform 120ms ease-out";
    el.style.transform = `rotateX(${((0.5 - py) * 12).toFixed(2)}deg) rotateY(${(
      (px - 0.5) *
      16
    ).toFixed(2)}deg)`;
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
    const s = st.getBoundingClientRect();
    st.style.setProperty("--mx", `${e.clientX - s.left}px`);
    st.style.setProperty("--my", `${e.clientY - s.top}px`);
  };

  const leave = () => {
    const el = stack.current;
    if (!el) return;
    el.style.transition = "transform 700ms cubic-bezier(.2,.8,.2,1)";
    el.style.transform = "rotateX(0deg) rotateY(0deg)";
    el.style.setProperty("--gx", "30%");
    el.style.setProperty("--gy", "20%");
  };

  return (
    <section
      ref={stage}
      onPointerMove={move}
      onPointerLeave={leave}
      className="b3d overflow-hidden bg-black px-3 pb-20 pt-28 md:px-6"
      style={{
        "--mx": "50%",
        "--my": "40%",
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), radial-gradient(520px circle at var(--mx) var(--my), rgba(255,255,255,0.12), transparent 70%)",
        backgroundSize: "18px 18px, 100% 100%",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        .b3d, .b3d * { font-family: 'Poppins', sans-serif; }

        .b3d .persp { perspective: 1500px; }
        .b3d .stack { transform-style: preserve-3d; will-change: transform; --gx: 30%; --gy: 20%; }

        .b3d .extrude {
          text-shadow:
            1px 1px 0 #a1a1aa, 2px 2px 0 #a1a1aa, 3px 3px 0 #d4d4d8,
            4px 4px 0 #d4d4d8, 5px 5px 0 #e4e4e7;
        }

        .b3d .ring { animation: b3-ring 16s linear infinite; }
        .b3d .chip { animation: b3-float 6s ease-in-out infinite; }

        .b3d .key-dark  { box-shadow: 0 6px 0 0 #52525b, 0 14px 24px rgba(0,0,0,.25); transition: transform .1s, box-shadow .1s, background-color .2s; }
        .b3d .key-dark:hover  { transform: translateY(-2px); box-shadow: 0 8px 0 0 #52525b, 0 18px 28px rgba(0,0,0,.3); }
        .b3d .key-dark:active { transform: translateY(6px); box-shadow: 0 0 0 0 #52525b; }
        .b3d .key-line  { box-shadow: 0 6px 0 0 #000; transition: transform .1s, box-shadow .1s, background-color .2s, color .2s; }
        .b3d .key-line:hover  { transform: translateY(-2px); box-shadow: 0 8px 0 0 #000; background: #000; color: #fff; }
        .b3d .key-line:active { transform: translateY(6px); box-shadow: 0 0 0 0 #000; }

        @keyframes b3-ring { from { transform: rotateX(70deg) rotateZ(0deg); } to { transform: rotateX(70deg) rotateZ(360deg); } }
        @keyframes b3-float { 0%,100% { translate: 0 0; } 50% { translate: 0 -10px; } }

        @media (prefers-reduced-motion: reduce) {
          .b3d .ring, .b3d .chip { animation: none; }
        }
      `}</style>

      <div className="persp mx-auto max-w-5xl">
        <div
          ref={stack}
          className="stack relative min-h-[420px] md:min-h-[360px]"
        >
          {/* Back plates (depth stack) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border border-white/25 bg-zinc-900"
            style={{ transform: "translateZ(-70px) scale(0.94)" }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border border-white/40 bg-zinc-300"
            style={{ transform: "translateZ(-35px) scale(0.97)" }}
          />

          {/* Card face (clipped background only, so the image can break out) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-2xl border border-white bg-white shadow-[0_40px_120px_rgba(255,255,255,0.15)]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(0,0,0,0.09) 1px, transparent 1px), radial-gradient(420px circle at var(--gx) var(--gy), rgba(0,0,0,0.09), transparent 70%)",
              backgroundSize: "16px 16px, 100% 100%",
            }}
          />

          {/* Content */}
          <div
            className="relative flex flex-col items-center px-6 pb-4 pt-14 text-center md:w-[54%] md:items-start md:p-14 md:text-left"
            style={{ transform: "translateZ(60px)", transformStyle: "preserve-3d" }}
          >
            <h2 className="extrude text-3xl font-bold leading-[1.1] text-black md:text-[44px]">
              Build Your Website with AI
            </h2>

            <p className="mt-5 max-w-sm text-sm text-zinc-700 md:text-base">
              Turn your ideas into stunning, professional websites effortlessly
              with Aurevo AI. Create, customize, and launch your website in
              minutes.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4 md:justify-start">
              <button
                type="button"
                aria-label="Get Started with Aurevo"
                className="key-dark rounded-xl bg-black px-7 py-3 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-4 focus-visible:ring-offset-white"
                style={{ transform: "translateZ(40px)" }}
              >
                Get Started
              </button>
              <button
                type="button"
                aria-label="Explore Aurevo"
                className="key-line rounded-xl border-2 border-black bg-white px-7 py-3 text-sm font-semibold text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-4 focus-visible:ring-offset-white"
                style={{ transform: "translateZ(40px)" }}
              >
                Explore Features
              </button>
            </div>
          </div>

          {/* Disc + ring + person */}
          <div
            className="relative mx-auto mt-6 w-[300px] md:absolute md:bottom-0 md:right-8 md:mt-0 md:w-[380px]"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div
              aria-hidden="true"
              className="absolute bottom-4 left-1/2 aspect-square w-[88%] rounded-full bg-black"
              style={{ transform: "translateX(-50%) translateZ(40px)" }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[-4%] bottom-0 aspect-square"
              style={{ transform: "translateZ(90px)", transformStyle: "preserve-3d" }}
            >
              <div className="ring size-full rounded-full border border-dashed border-black/50">
                <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-black shadow-[0_0_0_3px_#fff]" />
              </div>
            </div>
            <img
              src="https://github.com/shashank01-kl/Port/blob/main/b4f8f363-cae6-43bb-88a7-f332e2335c90-removebg-preview.png?raw=true"
              alt="Create websites effortlessly with Aurevo AI"
              className="relative block w-full object-contain drop-shadow-[0_28px_28px_rgba(0,0,0,0.5)]"
              style={{ transform: "translateZ(120px)" }}
            />
          </div>

          {/* Floating chips */}
          {CHIPS.map((c) => (
            <div
              key={c.text}
              aria-hidden="true"
              className={`absolute hidden md:block ${c.cls}`}
              style={{ transform: `translateZ(${c.z}px)` }}
            >
              <span
                className="chip block rounded-full border border-black bg-white px-4 py-1.5 text-xs font-semibold text-black shadow-[0_5px_0_0_#000]"
                style={{ animationDelay: c.delay }}
              >
                {c.text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}