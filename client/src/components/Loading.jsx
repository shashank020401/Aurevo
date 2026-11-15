export default function Loading({ message = "Loading…" }) {
  return (
    <main className="aurevo-loading" role="status" aria-live="polite">
      <style>{css}</style>

      <div className="al-stage">
        <svg
          className="al-mascot"
          viewBox="0 0 220 250"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* ground shadow */}
          <ellipse
            className="al-shadow"
            cx="110"
            cy="232"
            rx="58"
            ry="8"
            fill="#B33700"
            opacity="0.35"
          />

          <g className="al-hop">
            {/* legs */}
            <g className="al-leg al-leg-l">
              <line
                x1="82"
                y1="196"
                x2="82"
                y2="218"
                stroke="#2B1408"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <ellipse cx="76" cy="224" rx="14" ry="7" fill="#2B1408" />
            </g>
            <g className="al-leg al-leg-r">
              <line
                x1="138"
                y1="196"
                x2="138"
                y2="218"
                stroke="#2B1408"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <ellipse cx="144" cy="224" rx="14" ry="7" fill="#2B1408" />
            </g>

            {/* left arm */}
            <path
              d="M44 140 Q18 146 14 170"
              fill="none"
              stroke="#2B1408"
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* right arm (waves) */}
            <g className="al-arm">
              <path
                d="M176 140 Q204 128 208 100"
                fill="none"
                stroke="#2B1408"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <circle
                cx="208"
                cy="96"
                r="8"
                fill="#FDC51F"
                stroke="#2B1408"
                strokeWidth="4"
              />
            </g>

            {/* body: yellow note with folded corner (mirrors the logo) */}
            <path d="M40 50 H130 L180 100 V200 H40 Z" fill="#FDC51F" />
            <path d="M130 50 L180 100 H130 Z" fill="#FFFFFF" />
            <path d="M130 50 L180 100" stroke="#E9A90C" strokeWidth="2" />

            {/* face */}
            <g className="al-eyes">
              <ellipse cx="82" cy="132" rx="8" ry="11" fill="#2B1408" />
              <ellipse cx="132" cy="132" rx="8" ry="11" fill="#2B1408" />
              <circle cx="85" cy="128" r="3" fill="#fff" />
              <circle cx="135" cy="128" r="3" fill="#fff" />
            </g>
            <ellipse
              cx="66"
              cy="156"
              rx="9"
              ry="6"
              fill="#FF5200"
              opacity="0.55"
            />
            <ellipse
              cx="148"
              cy="156"
              rx="9"
              ry="6"
              fill="#FF5200"
              opacity="0.55"
            />
            <path
              d="M92 156 Q107 174 122 156"
              fill="none"
              stroke="#2B1408"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        </svg>

        <h1 className="al-wordmark">Aurevo</h1>

        <div className="al-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className="al-message">{message}</p>
      </div>
    </main>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Alata&display=swap');

.aurevo-loading {
  --al-orange: #FF5200;
  --al-yellow: #FDC51F;
  --al-ink: #2B1408;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--al-orange);
  color: #fff;
  font-family: "Alata", "Segoe UI", system-ui, -apple-system, sans-serif;
  box-sizing: border-box;
}
.aurevo-loading *, .aurevo-loading *::before, .aurevo-loading *::after { box-sizing: border-box; }

.aurevo-loading .al-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.aurevo-loading .al-mascot {
  width: clamp(160px, 38vw, 240px);
  height: auto;
  overflow: visible;
}

.aurevo-loading .al-wordmark {
  margin: 20px 0 0;
  font-size: clamp(2.25rem, 7vw, 3.5rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1;
}

.aurevo-loading .al-dots { display: flex; gap: 10px; margin-top: 22px; }
.aurevo-loading .al-dots span {
  width: 12px; height: 12px; border-radius: 50%;
  background: var(--al-yellow);
  animation: al-dot 1.2s ease-in-out infinite;
}
.aurevo-loading .al-dots span:nth-child(2) { animation-delay: 0.15s; }
.aurevo-loading .al-dots span:nth-child(3) { animation-delay: 0.3s; }

.aurevo-loading .al-message {
  margin: 14px 0 0;
  font-size: 1rem;
  font-weight: 600;
  opacity: 0.95;
}

/* mascot motion */
.aurevo-loading .al-hop {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: al-hop 1.2s cubic-bezier(.3,.7,.4,1) infinite;
}
.aurevo-loading .al-shadow {
  transform-box: fill-box;
  transform-origin: center;
  animation: al-shadow 1.2s cubic-bezier(.3,.7,.4,1) infinite;
}
.aurevo-loading .al-arm {
  transform-box: fill-box;
  transform-origin: 0% 100%;
  animation: al-wave 0.6s ease-in-out infinite alternate;
}
.aurevo-loading .al-eyes {
  transform-box: fill-box;
  transform-origin: center;
  animation: al-blink 3.6s infinite;
}
.aurevo-loading .al-leg {
  transform-box: fill-box;
  transform-origin: 50% 0%;
  animation: al-step 1.2s ease-in-out infinite;
}
.aurevo-loading .al-leg-r { animation-delay: 0.6s; }

@keyframes al-hop {
  0%   { transform: translateY(0) scale(1.08, 0.9); }
  15%  { transform: translateY(0) scale(0.96, 1.05); }
  50%  { transform: translateY(-34px) scale(0.97, 1.04) rotate(-2deg); }
  85%  { transform: translateY(0) scale(1, 1); }
  100% { transform: translateY(0) scale(1.08, 0.9); }
}
@keyframes al-shadow {
  0%, 100% { transform: scale(1); opacity: 0.35; }
  50%      { transform: scale(0.65); opacity: 0.18; }
}
@keyframes al-wave {
  from { transform: rotate(-12deg); }
  to   { transform: rotate(14deg); }
}
@keyframes al-blink {
  0%, 92%, 100% { transform: scaleY(1); }
  96%           { transform: scaleY(0.1); }
}
@keyframes al-step {
  0%, 100% { transform: rotate(8deg); }
  50%      { transform: rotate(-8deg); }
}
@keyframes al-dot {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.55; }
  40%           { transform: translateY(-10px); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .aurevo-loading .al-hop,
  .aurevo-loading .al-shadow,
  .aurevo-loading .al-arm,
  .aurevo-loading .al-eyes,
  .aurevo-loading .al-leg,
  .aurevo-loading .al-dots span { animation: none; }
  .aurevo-loading .al-dots span { opacity: 0.8; }
}
`;
