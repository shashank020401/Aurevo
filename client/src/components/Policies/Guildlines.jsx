import React, { useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Check, Copy, ArrowUpRight } from "lucide-react";

const BRAND = "Aurevo";

const COLORS = [
  { name: "Black", hex: "#000000", usage: "Primary dark backgrounds & core canvas" },
  { name: "Graphite", hex: "#27272A", usage: "Secondary dark surfaces & swatch cards" },
  { name: "Steel", hex: "#71717A", usage: "Muted text, labels, and icons" },
  { name: "Fog", hex: "#D4D4D8", usage: "Borders and subtle structural dividers" },
  { name: "White", hex: "#FFFFFF", usage: "Primary text and high-contrast surfaces" },
  { name: "Orange Accent", hex: "#FB923C", usage: "Progress bar, highlights, and accents" },
  { name: "Yellow Accent", hex: "#FACC15", usage: "Gradient finish and selection highlight" },
];

const TYPE = [
  { role: "Display", sample: "Your Vision, Built.", size: "text-5xl md:text-7xl", weight: "font-black", detail: "60px+ · Black" },
  { role: "Heading", sample: "Create with intelligence.", size: "text-3xl md:text-4xl", weight: "font-bold", detail: "30px · Bold" },
  { role: "Subheading", sample: "From prompt to website.", size: "text-xl", weight: "font-semibold", detail: "20px · Semibold" },
  { role: "Body", sample: "Aurevo transforms ideas into complete, professional websites through AI-powered interactions.", size: "text-base", weight: "font-normal", detail: "16px · Regular" },
  { role: "Caption", sample: "A small detail that supports the content.", size: "text-xs md:text-sm", weight: "font-normal", detail: "12–14px · Regular" },
];

const SECTIONS = [
  {
    number: "01",
    title: "Brand identity",
    intro: "Aurevo is an AI-powered website builder that transforms natural-language prompts into complete, professional websites.",
    items: [
      ["Premium", "Refined, polished, and professional experiences."],
      ["Minimal", "Clean interfaces without unnecessary visual elements."],
      ["Modern", "Contemporary design patterns and interactions."],
      ["Intelligent", "AI-first experiences that feel effortless."],
      ["Confident", "Clear communication and purposeful design."],
    ],
  },
  {
    number: "02",
    title: "Logo guidelines",
    intro: "The official Aurevo logo combines a geometric orange-yellow symbol with the Aurevo wordmark.",
    items: [
      ["Primary asset", "Use /logo.png as the official supplied logo asset."],
      ["Clear space", "Leave enough breathing room around the complete mark."],
      ["Proportions", "Scale the logo proportionally; never stretch or distort it."],
      ["Backgrounds", "Prefer dark backgrounds (#000000) for the supplied white wordmark."],
      ["Variations", "Icon-only, wordmark, or monogram variants must be derived from the approved original artwork."],
    ],
  },
  {
    number: "03",
    title: "Color system",
    intro: "The interface is predominantly monochromatic (#000000, #27272A, #71717A, #D4D4D8, #FFFFFF), paired with warm orange-yellow accents (#FB923C to #FACC15).",
    items: [
      ["Core palette", "Use Black (#000000), Graphite (#27272A), Steel (#71717A), Fog (#D4D4D8), and White (#FFFFFF) for interface foundations."],
      ["Brand accent", "Use #FB923C and #FACC15 for highlights, gradients, and focus states while preserving the original logo colors."],
      ["Contrast", "Maintain strong contrast between text, controls, and surfaces."],
      ["Restraint", "Avoid introducing unrelated accent colors or decorative gradients."],
    ],
  },
  {
    number: "04",
    title: "Typography",
    intro: "Use a clean, modern sans-serif system with a clear hierarchy and concise copy.",
    items: [
      ["Primary font", "Alata, with Geist, and sans-serif fallbacks."],
      ["Hierarchy", "Use display, heading, subheading, body, and caption styles consistently."],
      ["Readability", "Prefer short headings, comfortable line lengths, and clear weight contrast."],
      ["Consistency", "Avoid unnecessary font families, weights, and decorative treatments."],
    ],
  },
  {
    number: "05",
    title: "UI & design language",
    intro: "Every screen should feel calm, organized, intentional, and easy to understand.",
    items: [
      ["Simplicity", "Remove unnecessary UI and maintain a clear visual hierarchy."],
      ["Consistency", "Reuse components, spacing patterns, and interaction states."],
      ["Clarity", "Use descriptive labels and make primary actions easy to identify."],
      ["Surfaces", "Use subtle borders (#D4D4D8 / subtle dark borders), restrained shadows, and consistent corner radii."],
      ["Layouts", "Favor clean grids, balanced spacing, and responsive compositions."],
    ],
  },
  {
    number: "06",
    title: "Motion & interaction",
    intro: "Motion should make Aurevo feel responsive and polished—not distract from the work.",
    items: [
      ["Transitions", "Use smooth, natural easing for state changes and navigation."],
      ["Hover", "Use subtle highlights, gentle elevation, and restrained 3D movement."],
      ["Feedback", "Make loading, success, active, and disabled states clear."],
      ["Accessibility", "Respect reduced-motion preferences and keep interactions keyboard accessible."],
      ["Performance", "Keep animations lightweight and responsive across devices."],
    ],
  },
  {
    number: "07",
    title: "Brand communication",
    intro: "Speak with clarity and confidence. Keep product language concise, useful, and human.",
    items: [
      ["Preferred", "Create with AI."],
      ["Preferred", "Build your website."],
      ["Preferred", "Ask AI to modify your website."],
      ["Preferred", "Turn your ideas into websites."],
      ["Avoid", "Overly technical, exaggerated, or unnecessarily complicated messaging."],
    ],
  },
  {
    number: "08",
    title: "Technical standards",
    intro: "The visual system should be implemented consistently across the Aurevo product.",
    items: [
      ["Framework", "React.js for reusable, maintainable UI components."],
      ["Styling", "Tailwind CSS for consistent utility-based styling."],
      ["Motion", "Framer Motion for purposeful interface animation."],
      ["Icons", "Lucide React for a consistent icon language."],
      ["Responsive", "Support mobile, tablet, and desktop layouts."],
      ["Accessibility", "Use semantic elements, visible focus states, and meaningful labels."],
    ],
  },
];

function Section({ section, index }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay: index * 0.025 }}
      className="border-t border-white/15 py-16 md:py-20"
    >
      <div className="grid gap-8 md:grid-cols-[180px_1fr]">
        <div className="flex items-start gap-4">
          <span className="text-sm font-semibold text-orange-400">{section.number}</span>
          <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Guideline</span>
        </div>
        <div>
          <h2 className="text-3xl font-bold tracking-tight md:text-5xl">{section.title}</h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-400 md:text-lg">{section.intro}</p>
          <div className="mt-9 divide-y divide-white/10 border-y border-white/10">
            {section.items.map(([label, description], i) => (
              <div key={`${label}-${i}`} className="grid gap-2 py-5 sm:grid-cols-[150px_1fr]">
                <p className="text-sm font-semibold text-zinc-200">{label}</p>
                <p className="text-sm leading-6 text-zinc-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

function ColorSwatch({ color }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(color.hex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1300);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${color.name} color ${color.hex}`}
      className="group min-w-[160px] flex-1 overflow-hidden rounded-2xl border border-white/15 text-left transition duration-300 hover:-translate-y-1 hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
    >
      <div className="h-36" style={{ backgroundColor: color.hex }} />
      <div className="bg-zinc-900 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">{color.name}</span>
          {copied ? <Check size={15} /> : <Copy size={15} className="text-zinc-500 transition group-hover:text-white" />}
        </div>
        <p className="mt-1 font-mono text-xs text-zinc-400">{color.hex}</p>
        <p className="mt-3 text-xs leading-5 text-zinc-500">{color.usage}</p>
      </div>
    </button>
  );
}

export default function Guidelines() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white selection:bg-orange-400 selection:text-black">
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="fixed left-0 top-0 z-50 h-1 w-full origin-left bg-gradient-to-r from-orange-500 to-yellow-400"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,.11) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom, black, transparent 75%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 py-6">
          <a href="/" className="inline-flex items-center gap-3" aria-label="Aurevo home">
            <img src="/logo.png" alt="Aurevo" className="h-8 w-auto object-contain" />
          </a>
          <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Brand system / 2026</span>
        </header>

        <section className="flex min-h-[72vh] flex-col justify-center py-20">
          <div className="mb-8 flex items-center gap-3">
            <span className="h-px w-10 bg-orange-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-orange-300">The Aurevo identity</span>
          </div>
          <h1 className="max-w-5xl text-[clamp(3.5rem,11vw,8.5rem)] font-black leading-[0.88] tracking-[-0.075em]">
            Your Vision ,
            <span className="block bg-gradient-to-r from-orange-400 to-yellow-300 bg-clip-text text-transparent">Built.</span>
          </h1>
          <div className="mt-10 flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <p className="max-w-xl text-lg leading-8 text-zinc-400">
              The visual and verbal principles behind Aurevo. A shared reference for creating a consistent, premium AI website-building experience.
            </p>
            <a href="#guidelines" className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-medium transition hover:border-orange-400 hover:text-orange-300">
              Explore guidelines <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="mt-16 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["01", "Identity"],
              ["02", "Visual system"],
              ["03", "Interaction"],
              ["04", "Experience"],
            ].map(([n, label]) => (
              <div key={n} className="border-l border-white/20 pl-4">
                <p className="text-xs text-orange-300">{n}</p>
                <p className="mt-2 text-sm text-zinc-300">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-white/15 py-16 md:py-20">
          <div className="grid gap-10 md:grid-cols-[1fr_1.2fr] md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">Official brand asset</p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">The Aurevo logo</h2>
              <p className="mt-4 max-w-md leading-7 text-zinc-400">
                Use the supplied logo as the source of truth. Preserve its original symbol, wordmark, colors, and proportions.
              </p>
            </div>
            <div className="flex min-h-52 items-center justify-center rounded-3xl border border-white/10 bg-zinc-950 p-8">
              <img src="/logo.png" alt="Official Aurevo logo" className="max-h-32 w-full max-w-2xl object-contain" />
            </div>
          </div>
          <p className="mt-5 text-xs text-zinc-500">Asset path: public/logo.png · Reference in the app as /logo.png</p>
        </section>

        <section className="border-b border-white/15 py-16 md:py-20">
          <div className="mb-9 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">Foundations / 01</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">Core palette</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-zinc-400">
              Click any swatch to copy its HEX value (#000000, #27272A, #71717A, #D4D4D8, #FFFFFF, #FB923C, #FACC15).
            </p>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-3">
            {COLORS.map((color) => <ColorSwatch key={color.hex} color={color} />)}
          </div>
          <div className="mt-5 rounded-2xl border border-orange-400/20 bg-orange-400/5 p-5">
            <p className="text-sm font-semibold text-orange-200">Brand accent (#FB923C · #FACC15)</p>
            <p className="mt-2 text-sm leading-6 text-zinc-400">
              Aurevo&apos;s interface uses <span className="font-mono text-zinc-200">#FB923C</span> and <span className="font-mono text-zinc-200">#FACC15</span> for accents and gradients while preserving the original orange-yellow symbol colors from <span className="font-mono text-zinc-200">/logo.png</span>.
            </p>
          </div>
        </section>

        <section className="border-b border-white/15 py-16 md:py-20">
          <div className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">Foundations / 02</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">Typography</h2>
            <p className="mt-4 text-zinc-400">Alata · System-ui · Sans-serif</p>
          </div>
          <div className="divide-y divide-white/10 border-y border-white/10">
            {TYPE.map((type) => (
              <div key={type.role} className="grid gap-4 py-7 md:grid-cols-[150px_1fr_120px] md:items-center">
                <span className="text-xs uppercase tracking-wider text-zinc-500">{type.role}</span>
                <span className={`${type.size} ${type.weight} tracking-tight`}>{type.sample}</span>
                <span className="text-xs text-zinc-500 md:text-right">{type.detail}</span>
              </div>
            ))}
          </div>
        </section>

        <div id="guidelines">
          {SECTIONS.map((section, index) => <Section key={section.number} section={section} index={index} />)}
        </div>

        <section className="border-t border-white/15 py-20">
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-zinc-950 p-8 md:p-14">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">The Aurevo promise</p>
            <h2 className="mt-5 max-w-4xl text-4xl font-black leading-tight tracking-tight md:text-6xl">
              From prompt to website. <span className="text-zinc-500">Effortlessly.</span>
            </h2>
            <p className="mt-6 max-w-2xl leading-7 text-zinc-400">
              Every component, interaction, and visual decision should make website creation feel more intuitive, more creative, and more accessible.
            </p>
            <div className="mt-10 flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-7 w-auto object-contain" />
              <span className="text-sm text-zinc-500">Less complexity. More creativity. Powered by AI.</span>
            </div>
          </div>
        </section>

        <footer className="flex flex-col justify-between gap-3 border-t border-white/10 pt-7 text-xs text-zinc-500 sm:flex-row">
          <span>© {new Date().getFullYear()} Aurevo. All rights reserved.</span>
          <span>Brand & Design Guidelines · Version 1.0</span>
        </footer>
      </div>
    </main>
  );
}