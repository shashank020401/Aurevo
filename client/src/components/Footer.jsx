import { Link } from "react-router-dom";

const COLUMNS = [
  {
    title: "Company",
    links: [{ label: "Home", to: "/" }],
  },
  {
    title: "Legal",
    links: [
      { label: "Brand Guidelines", to: "/brand-guidelines" },
      { label: "Trademark Policy", to: "/trademark-policy" },
    ],
  },
];

const linkClass =
  "group relative inline-block text-sm font-medium text-zinc-400 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap');
        .aurevo-footer, .aurevo-footer * { font-family: 'Poppins', sans-serif; }
      `}</style>

      <footer
        className="aurevo-footer relative w-full overflow-hidden bg-black text-white"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.10), transparent 55%)",
        }}
      >
        {/* top hairline */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-white/60 to-transparent" />

        <div className="mx-auto max-w-6xl px-6 pt-20">
          {/* brand + navigation */}
          <div className="grid gap-16 md:grid-cols-12">
            <div className="md:col-span-6">
              <Link
                to="/"
                aria-label="Aurevo home page"
                className="inline-flex items-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {/* white tile keeps the logo's original colors readable on black */}
                <span className="grid size-14 place-items-center rounded-xl bg-white shadow-[0_0_40px_rgba(255,255,255,0.18)]">
                  <img src="/favicon.png" alt="" className="h-9 w-9" />
                </span>
                <span className="text-4xl font-semibold tracking-tight">Aurevo</span>
              </Link>
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-zinc-400">
                Please follow our brand guidelines and trademark policy whenever
                you use the Aurevo name or logo.
              </p>
            </div>

            <nav
              aria-label="Footer"
              className="grid grid-cols-2 gap-10 md:col-span-6 md:justify-items-end"
            >
              {COLUMNS.map((col) => (
                <div key={col.title} className="md:min-w-[160px]">
                  <h3 className="border-b border-white/20 pb-3 text-sm font-semibold text-white">
                    {col.title}
                  </h3>
                  <ul className="mt-5 space-y-3">
                    {col.links.map((l) => (
                      <li key={l.to}>
                        <Link to={l.to} className={linkClass}>
                          {l.label}
                          <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          {/* bottom bar */}
          <div className="mt-20 flex flex-col items-start justify-between gap-4 border-t border-white/15 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
            <p>
              Copyright © {year}{" "}
              <a href="#" className="text-zinc-300 transition-colors hover:text-white">
                Aurevo
              </a>
              . All rights reserved.
            </p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="cursor-pointer rounded-full border border-white/25 px-4 py-1.5 font-medium text-zinc-300 transition-colors hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Back to top
            </button>
          </div>
        </div>

        {/* oversized outlined wordmark */}
        <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
          <p
            className="-mb-[0.18em] text-center font-black leading-none tracking-tighter"
            style={{
              fontSize: "clamp(5rem, 24vw, 20rem)",
              color: "transparent",
              WebkitTextStroke: "1px rgba(255,255,255,0.28)",
              maskImage: "linear-gradient(to bottom, #000 35%, transparent 95%)",
              WebkitMaskImage: "linear-gradient(to bottom, #000 35%, transparent 95%)",
            }}
          >
            Aurevo
          </p>
        </div>
      </footer>
    </>
  );
}