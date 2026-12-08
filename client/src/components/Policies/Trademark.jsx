import React, { useRef, useState, useMemo } from "react";
import {
  motion, AnimatePresence, useScroll, useSpring, useMotionValue,
  useTransform, useMotionTemplate, useReducedMotion,
} from "framer-motion";
import {
  Search, Plus, ShieldCheck, Scale, CheckCircle2, XCircle, Palette, Link2,
  Users, Flag, Gavel, FileText, RefreshCw, Mail, Fingerprint, ArrowUp,
} from "lucide-react";

const EMAIL = "[trademark@yourdomain.com]";

const S = [
  { n: "01", t: "Introduction", i: FileText,
    p: ["This Trademark Policy explains the ownership, permitted use, and restrictions associated with the trademarks, logos, brand identity, and other identifying elements of Aurevo.",
      "Aurevo is an AI-powered website builder that enables users to create, customize, and manage professional websites through AI-driven interactions.",
      "We are committed to protecting the Aurevo brand identity and ensuring that our trademarks are used responsibly and consistently.",
      "By accessing or using our platform, you agree to respect the intellectual property rights described in this policy."] },
  { n: "02", t: "Ownership of Trademarks", i: Fingerprint,
    p: ["The Aurevo name, logo, brand symbols, visual identity, product names, and associated branding elements are owned by or licensed to Aurevo and are protected under applicable intellectual property laws.", "Our protected brand elements may include:"],
    l: ["The name Aurevo.", "The official Aurevo logo and symbol.", "Brand marks, icons, and visual identifiers.", "Product names and service names associated with Aurevo.", "Official brand graphics, marketing materials, and promotional assets.", "Other distinctive elements used to identify Aurevo and its services."],
    a: ["All rights, title, and interest in these brand elements remain with their respective owners.", "Nothing in this policy grants ownership of Aurevo trademarks to users or third parties."] },
  { n: "03", t: "Permitted Use", i: CheckCircle2, lt: "ok",
    p: ["You may reference the Aurevo name or trademarks for legitimate purposes, provided that such use does not create confusion, imply unauthorized affiliation, or misrepresent your relationship with Aurevo.", "Permitted uses may include:"],
    l: ["Identifying Aurevo as the platform used to create a website.", "Providing factual references to Aurevo in reviews, articles, or discussions.", "Referring to Aurevo in educational or informational content.", "Linking to Aurevo's official website.", "Making truthful and non-misleading references to Aurevo's products and services."],
    a: ["All permitted references must maintain the integrity of the Aurevo brand and must not suggest endorsement or sponsorship unless expressly authorized."] },
  { n: "04", t: "Prohibited Use", i: XCircle, lt: "no",
    p: ["Without prior written authorization from Aurevo, you may not:"],
    l: ["Use the Aurevo name, logo, or branding in a way that suggests official affiliation or endorsement.", "Copy, modify, reproduce, or redistribute Aurevo logos for unauthorized commercial purposes.", "Register domains, social media accounts, or business names that imitate or impersonate Aurevo.", "Use Aurevo trademarks to promote unrelated products or services in a misleading manner.", "Incorporate Aurevo branding into another product, application, or service in a way that causes confusion.", "Use Aurevo trademarks in fraudulent, deceptive, or unlawful activities.", "Remove trademark notices or ownership references from official Aurevo brand assets.", "Claim ownership of any Aurevo trademark or brand identity."] },
  { n: "05", t: "Logo and Brand Asset Usage", i: Palette,
    p: ["The official Aurevo logo and associated brand assets must be used according to the applicable brand guidelines.", "When using authorized brand assets:"],
    l: ["Maintain the original proportions and visual integrity.", "Do not alter official logo colors without authorization.", "Do not distort, stretch, or recreate the logo in a misleading manner.", "Do not use outdated or unofficial logo variations.", "Maintain appropriate spacing and visibility.", "Do not imply that your website, application, or business is operated by Aurevo unless authorized."],
    a: ["Aurevo reserves the right to update its brand identity and associated usage guidelines."] },
  { n: "06", t: "Third-Party Trademarks", i: Link2,
    p: ["Aurevo may reference or integrate third-party products, services, technologies, and trademarks.", "All third-party names, logos, trademarks, and service marks remain the property of their respective owners.", "Their appearance on our platform does not imply ownership, partnership, sponsorship, or endorsement unless explicitly stated.", "Users are responsible for ensuring that their use of third-party trademarks in websites created through Aurevo complies with applicable intellectual property laws and the relevant third-party terms."] },
  { n: "07", t: "User-Generated Content", i: Users,
    p: ["Users may create websites, designs, graphics, text, and other materials using Aurevo.", "Users are responsible for ensuring that the content they upload, generate, publish, or distribute does not unlawfully infringe upon another party's trademark rights.", "You must not use Aurevo to:"],
    l: ["Impersonate established brands or businesses.", "Misrepresent products or services through unauthorized branding.", "Create misleading websites that imitate another company's identity.", "Misuse third-party logos, brand names, or protected identifiers."], lt: "no",
    a: ["Aurevo does not claim ownership of third-party trademarks included in user-generated content.", "We reserve the right to review, restrict, or remove content that violates our policies or applicable laws."] },
  { n: "08", t: "Trademark Infringement Reports", i: Flag, lt: "num",
    p: ["If you believe that your trademark rights have been infringed through Aurevo or content hosted using our services, you may contact us with a trademark complaint. Please include the following information:"],
    l: ["Your full name and contact information.", "Identification of the trademark you believe has been infringed.", "Evidence of your ownership or authorization to represent the trademark owner.", "A description of the allegedly infringing content.", "The relevant website URL or location of the content.", "An explanation of why you believe the use is unauthorized.", "A statement confirming that the information provided is accurate to the best of your knowledge."],
    a: ["Send trademark-related complaints to: " + EMAIL, "We will review submitted reports and may request additional information before taking appropriate action."] },
  { n: "09", t: "Enforcement and Remedies", i: Gavel,
    p: ["Aurevo reserves the right to take appropriate action against unauthorized or misleading use of its trademarks.", "Depending on the circumstances, actions may include:"],
    l: ["Requesting the removal or correction of unauthorized brand usage.", "Restricting access to infringing content.", "Suspending or terminating accounts involved in repeated violations.", "Pursuing available legal remedies where appropriate."],
    a: ["Nothing in this policy limits any rights or remedies available to Aurevo under applicable law."] },
  { n: "10", t: "No License or Transfer of Rights", i: Scale,
    p: ["Unless expressly authorized in writing, this policy does not grant any license, ownership, or other rights to use Aurevo trademarks, logos, or brand assets.", "Any authorized use must comply with the conditions specified by Aurevo.", "All rights not expressly granted are reserved."] },
  { n: "11", t: "Policy Updates", i: RefreshCw,
    p: ["Aurevo may revise or update this Trademark Policy from time to time to reflect changes in its services, brand identity, business practices, or applicable legal requirements.", "Updated versions will be published on our official website with a revised effective or last-updated date.", "Continued use of Aurevo following the publication of an updated policy constitutes acknowledgment of the revised policy, to the extent permitted by applicable law."] },
  { n: "12", t: "Contact Information", i: Mail,
    p: ["For questions, permissions, licensing requests, or trademark-related concerns, please contact us:"],
    l: ["Brand: Aurevo", "Website: [Your Official Website URL]", "Trademark Inquiries: " + EMAIL, "General Support: [support@yourdomain.com]"] },
];

const HIGHLIGHTS = [
  { n: "03", i: CheckCircle2, t: "What you can do", d: "Reference Aurevo truthfully." },
  { n: "04", i: XCircle, t: "What you can't", d: "No impersonation or false endorsement." },
  { n: "08", i: Flag, t: "Report misuse", d: "Send us a trademark complaint." },
];

const Logo = ({ h = "h-8" }) => {
  const [err, setErr] = useState(false);
  return err
    ? <span className="text-xl font-black tracking-tight">Aurevo</span>
    : <img src="/logo.png" alt="Aurevo" onError={() => setErr(true)} className={`${h} w-auto object-contain`} />;
};

/* 3D tilt surface with moving glare */
function Tilt({ children, className = "", max = 7 }) {
  const ref = useRef(null);
  const x = useMotionValue(0.5), y = useMotionValue(0.5);
  const sp = { stiffness: 200, damping: 20 };
  const rx = useSpring(useTransform(y, [0, 1], [max, -max]), sp);
  const ry = useSpring(useTransform(x, [0, 1], [-max, max]), sp);
  const gx = useTransform(x, (v) => `${v * 100}%`);
  const gy = useTransform(y, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, rgba(255,255,255,.14), transparent 45%)`;
  const move = (e) => {
    const b = ref.current.getBoundingClientRect();
    x.set((e.clientX - b.left) / b.width);
    y.set((e.clientY - b.top) / b.height);
  };
  const leave = () => { x.set(0.5); y.set(0.5); };
  return (
    <div ref={ref} onMouseMove={move} onMouseLeave={leave} style={{ perspective: 1200 }}>
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className={`relative rounded-3xl border border-white/15 bg-zinc-950 transition-colors hover:border-white/40 ${className}`}
      >
        {children}
        <motion.div aria-hidden="true" style={{ background: glare }} className="pointer-events-none absolute inset-0 rounded-3xl" />
      </motion.div>
    </div>
  );
}

/* Spinning CSS cube */
function Cube({ size, icons, rev, solid, rm }) {
  const h = size / 2;
  const T = [`rotateY(0deg)`, `rotateY(90deg)`, `rotateY(180deg)`, `rotateY(-90deg)`, `rotateX(90deg)`, `rotateX(-90deg)`];
  return (
    <motion.div
      className="absolute inset-0 m-auto"
      style={{ width: size, height: size, transformStyle: "preserve-3d" }}
      animate={rm ? {} : { rotateX: rev ? -360 : 360, rotateY: rev ? 360 : -360 }}
      transition={{ duration: rev ? 13 : 24, repeat: Infinity, ease: "linear" }}
    >
      {T.map((t, k) => {
        const I = icons[k];
        return (
          <div key={k}
            className={`absolute inset-0 flex items-center justify-center border ${solid ? "border-black bg-white text-black" : "border-white/60 bg-white/[0.04] text-white"}`}
            style={{ transform: `${t} translateZ(${h}px)` }}>
            <I size={size / 3.2} strokeWidth={1.2} />
          </div>
        );
      })}
    </motion.div>
  );
}

function Card({ s, open, toggle }) {
  const I = s.i;
  const Para = ({ children }) => <p className="max-w-2xl leading-7 text-zinc-400 [&:not(:first-child)]:mt-4">{children}</p>;
  return (
    <div id={`s${s.n}`} className="scroll-mt-24">
      <Tilt>
        <button onClick={toggle} aria-expanded={open}
          className="flex w-full items-center gap-4 rounded-3xl p-5 text-left [transform-style:preserve-3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:gap-6 md:p-8">
          <span className="font-mono text-sm text-zinc-500" style={{ transform: "translateZ(40px)" }}>{s.n}</span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-black" style={{ transform: "translateZ(70px)" }}><I size={22} /></span>
          <span className="flex-1 text-xl font-bold tracking-tight md:text-3xl" style={{ transform: "translateZ(45px)" }}>{s.t}</span>
          <motion.span animate={{ rotate: open ? 45 : 0 }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/30"><Plus size={16} /></motion.span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div key="b" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
              <div className="border-t border-white/10 px-5 pb-8 pt-6 md:pl-[7.5rem] md:pr-8">
                {s.p.map((x, k) => <Para key={k}>{x}</Para>)}
                {s.l && (
                  <ul className="mt-5 space-y-3">
                    {s.l.map((x, k) => (
                      <motion.li key={k} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * k }}
                        className="flex max-w-2xl gap-3 text-zinc-200">
                        <span className="mt-0.5 shrink-0">
                          {s.lt === "ok" ? <CheckCircle2 size={18} /> : s.lt === "no" ? <XCircle size={18} className="text-zinc-500" />
                            : s.lt === "num" ? <b className="rounded border border-white/30 px-1.5 py-0.5 font-mono text-xs">{k + 1}</b>
                            : <span className="mt-2 block h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                        <span>{x}</span>
                      </motion.li>
                    ))}
                  </ul>
                )}
                {s.a && <div className="mt-6">{s.a.map((x, k) => <Para key={k}>{x}</Para>)}</div>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Tilt>
    </div>
  );
}

export default function AurevoTrademarkPolicy() {
  const rm = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });
  const sx = useMotionValue(-500), sy = useMotionValue(-500);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const spot = useMotionTemplate`radial-gradient(600px circle at ${sx}px ${sy}px, rgba(255,255,255,.09), transparent 60%)`;
  const cy = useSpring(useTransform(mx, [-0.5, 0.5], [-28, 28]), { stiffness: 80, damping: 18 });
  const cx = useSpring(useTransform(my, [-0.5, 0.5], [22, -22]), { stiffness: 80, damping: 18 });
  const [open, setOpen] = useState({ "01": true });
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return S;
    return S.filter((s) => [s.t, ...s.p, ...(s.l || []), ...(s.a || [])].join(" ").toLowerCase().includes(t));
  }, [q]);

  const allOpen = S.every((s) => open[s.n]);
  const jump = (n) => setOpen((o) => ({ ...o, [n]: true }));

  return (
    <main
      onMouseMove={(e) => {
        sx.set(e.clientX); sy.set(e.clientY);
        mx.set(e.clientX / window.innerWidth - 0.5); my.set(e.clientY / window.innerHeight - 0.5);
      }}
      style={{ fontFamily: "Alata, Geist, system-ui, sans-serif" }}
      className="relative min-h-screen overflow-x-clip bg-black text-white selection:bg-white selection:text-black"
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Alata&display=swap');
      html{scroll-behavior:smooth}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`}</style>

      <motion.div aria-hidden="true" style={{ scaleX: bar }} className="fixed left-0 top-0 z-50 h-1 w-full origin-left bg-white" />
      <motion.div aria-hidden="true" style={{ background: spot }} className="pointer-events-none fixed inset-0 z-0" />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 py-6">
          <a href="/" aria-label="Aurevo home"><Logo /></a>
          <span className="text-sm text-zinc-500">Trademark Policy, 2026</span>
        </header>

        {/* HERO */}
        <section className="relative grid min-h-[88vh] items-center gap-6 py-16 lg:grid-cols-[1.25fr_1fr]">
          <div className="relative z-10">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-sm text-zinc-300">
              <ShieldCheck size={15} /> Effective November 28, 2026
            </p>
            <h1 className="text-[clamp(3rem,9vw,7.5rem)] font-black leading-[.92] tracking-[-0.06em]">
              {["Trademark", "Policy."].map((w, k) => (
                <span key={w} className="block overflow-hidden pb-[0.12em]">
                  <motion.span className="block" style={k ? { color: "transparent", WebkitTextStroke: "2px #fff" } : {}}
                    initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.15 + k * 0.12, ease: [0.2, 0.8, 0.2, 1] }}>
                    {w}
                  </motion.span>
                </span>
              ))}
            </h1>
            <p className="mt-8 max-w-lg text-lg leading-8 text-zinc-400">
              How the Aurevo name, logo, and brand can be used, what is off limits, and how to report misuse.
            </p>
            <a href="#policy" className="mt-9 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black">
              Read the policy
            </a>
          </div>

          {/* 3D scene */}
          <div className="relative mx-auto h-[340px] w-[340px] sm:h-[420px] sm:w-[420px]" style={{ perspective: 1100 }} aria-hidden="true">
            <motion.div className="absolute inset-0" style={{ rotateX: cx, rotateY: cy, transformStyle: "preserve-3d" }}>
              <Cube size={200} rm={rm} icons={[Fingerprint, ShieldCheck, Scale, Gavel, Palette, Flag]} />
              <Cube size={96} rm={rm} rev solid icons={[FileText, Link2, Users, Mail, RefreshCw, CheckCircle2]} />
            </motion.div>
          </div>

          {/* moving perspective floor */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-10%] bottom-0 h-[45%] overflow-hidden" style={{ perspective: 420 }}>
            <motion.div className="absolute inset-x-[-50%] bottom-0 h-[220%] origin-bottom"
              animate={rm ? {} : { backgroundPositionY: ["0px", "64px"] }} transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
              style={{
                transform: "rotateX(74deg)",
                backgroundImage: "linear-gradient(rgba(255,255,255,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.22) 1px,transparent 1px)",
                backgroundSize: "64px 64px",
                maskImage: "linear-gradient(to top,black,transparent 65%)", WebkitMaskImage: "linear-gradient(to top,black,transparent 65%)",
              }} />
          </div>
        </section>

        {/* HIGHLIGHTS */}
        <section className="grid gap-5 pb-20 md:grid-cols-3">
          {HIGHLIGHTS.map((h) => (
            <a key={h.n} href={`#s${h.n}`} onClick={() => jump(h.n)} className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <Tilt max={12} className="h-full p-7 [transform-style:preserve-3d]">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-white/30" style={{ transform: "translateZ(60px)" }}><h.i size={22} /></span>
                <h3 className="mt-8 text-2xl font-bold tracking-tight" style={{ transform: "translateZ(40px)" }}>{h.t}</h3>
                <p className="mt-2 text-zinc-400" style={{ transform: "translateZ(25px)" }}>{h.d}</p>
              </Tilt>
            </a>
          ))}
        </section>

        {/* POLICY */}
        <section id="policy" className="scroll-mt-6 border-t border-white/15 py-16">
          <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <h2 className="text-4xl font-black tracking-tight md:text-6xl">The full policy</h2>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative">
                <span className="sr-only">Search the policy</span>
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the policy"
                  className="w-full rounded-full border border-white/20 bg-black py-3 pl-11 pr-4 text-sm placeholder:text-zinc-600 focus:border-white focus:outline-none sm:w-64" />
              </label>
              <button onClick={() => setOpen(Object.fromEntries(S.map((s) => [s.n, !allOpen])))}
                className="rounded-full border border-white/20 px-5 py-3 text-sm transition hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                {allOpen ? "Collapse all" : "Expand all"}
              </button>
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-[210px_1fr]">
            <nav aria-label="Policy sections" className="hidden lg:block">
              <ul className="sticky top-8 space-y-1">
                {S.map((s) => (
                  <li key={s.n}>
                    <a href={`#s${s.n}`} onClick={() => jump(s.n)}
                      className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-500 transition hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                      <span className="font-mono text-xs">{s.n}</span>
                      <span className="truncate transition group-hover:translate-x-1">{s.t}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-5">
              {list.map((s) => <Card key={s.n} s={s} open={!!q.trim() || !!open[s.n]} toggle={() => setOpen((o) => ({ ...o, [s.n]: !o[s.n] }))} />)}
              {!list.length && <p className="rounded-3xl border border-white/15 p-10 text-center text-zinc-400">No sections match "{q}". Try a different word, such as logo or domain.</p>}
            </div>
          </div>
        </section>

      </div>

      <button aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="fixed bottom-6 right-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-white text-black shadow-lg transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black">
        <ArrowUp size={18} />
      </button>
    </main>
  );
}