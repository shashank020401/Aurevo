import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useSpring,
  useTransform,
} from "framer-motion";
import * as THREE from "three";

/**
 * Aurevo loading page, "AI core" edition (black & white)
 *   npm i framer-motion three
 *
 * <AurevoLoadingCore />                    // self-running progress + status
 * <AurevoLoadingCore progress={42} />      // drive it yourself (0 to 100)
 * <AurevoLoadingCore message="Saving…" />  // pin one status line
 *
 * Inspired by the "AI technology product loading animation" family of HMI
 * loaders: a glowing particle core, orbiting light lines with long comet
 * tails, radiating pulse rings and rays, all on black.
 *
 * Everything in the scene is drawn with small GLSL shaders in three.js:
 *  - CORE   : ~3,000 particles on a sphere, rippling, with a scanning band
 *  - COMETS : three tilted rings, two comets each, fading tails
 *  - DIAL   : a 140-dot progress ring that lights up clockwise from the top
 *  - PULSES : expanding rings + radiating rays
 * Move the cursor to tilt the whole core; click or tap to send a pulse.
 * Progress makes everything spin faster and glow brighter.
 */

const STATUS = [
  "Warming up the canvas",
  "Sketching your layout",
  "Picking fonts and colors",
  "Polishing the details",
  "Almost there",
];

/* -------------------------------- shaders -------------------------------- */

const softPoint = /* glsl */ `
  float soft() { return smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); }
`;

const coreVert = /* glsl */ `
  uniform float uTime, uProg, uPulse, uScale, uCam;
  attribute float aRand;
  varying float vA;
  void main() {
    vec3 p = position;
    float n = sin(p.y * 4.0 + uTime * 1.6) * cos(p.x * 3.0 - uTime * 1.2);
    p *= 1.0 + 0.04 * sin(uTime * 1.5) + 0.06 * n + uPulse * 0.14;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float band = exp(-pow((p.y - sin(uTime * 0.8) * 1.1) * 4.5, 2.0));
    vA = (0.35 + 0.4 * smoothstep(-1.0, 1.0, n) + band * 0.9) * (0.65 + 0.5 * uProg);
    float depth = clamp((-mv.z - uCam + 1.0) / 2.0, 0.0, 1.0);
    vA *= 1.0 - 0.6 * depth;
    gl_PointSize = 0.03 * (0.6 + aRand) * (1.0 + 0.6 * n + band) * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const cometVert = /* glsl */ `
  uniform float uHead, uDir, uK, uSize, uScale;
  attribute float aAngle;
  varying float vT;
  void main() {
    float TAU = 6.2831853;
    float d1 = mod(uDir * (uHead - aAngle), TAU);
    float d2 = mod(uDir * (uHead + 3.14159265 - aAngle), TAU);
    vT = max(exp(-d1 * uK), exp(-d2 * uK));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = uSize * (0.55 + vT * 2.2) * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const dialVert = /* glsl */ `
  uniform float uProg, uScale;
  attribute float aT;
  varying float vA;
  void main() {
    float ang = 1.5707963 - aT * 6.2831853;
    vec3 p = vec3(cos(ang), sin(ang), 0.0) * 1.42;
    float lit = step(aT, uProg);
    float head = exp(-abs(aT - uProg) * 35.0);
    vA = 0.18 + 0.82 * lit + head;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = 0.028 * (1.0 + 0.7 * lit + 2.0 * head) * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragA = /* glsl */ `
  varying float vA;
  ${softPoint}
  void main() { gl_FragColor = vec4(vec3(1.0), soft() * clamp(vA, 0.0, 1.0)); }
`;

const fragComet = /* glsl */ `
  varying float vT;
  ${softPoint}
  void main() { gl_FragColor = vec4(vec3(1.0), soft() * (0.06 + vT * 0.94)); }
`;

/* ------------------------------- geometry ------------------------------- */

function attrGeo(count, attrs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(attrs.position ?? new Float32Array(count * 3), 3));
  Object.entries(attrs).forEach(([k, v]) => {
    if (k !== "position") g.setAttribute(k, new THREE.BufferAttribute(v, 1));
  });
  return g;
}

function sphereGeo(count, radius) {
  const position = new Float32Array(count * 3);
  const aRand = new Float32Array(count);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    position.set([Math.cos(th) * r * radius, y * radius, Math.sin(th) * r * radius], i * 3);
    aRand[i] = Math.random();
  }
  return attrGeo(count, { position, aRand });
}

function ringGeo(count, radius) {
  const position = new Float32Array(count * 3);
  const aAngle = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = radius + (Math.random() - 0.5) * 0.07;
    position.set([Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * 0.05], i * 3);
    aAngle[i] = a;
  }
  return attrGeo(count, { position, aAngle });
}

/* ------------------------------ the 3D scene ------------------------------ */

function CoreScene({ stateRef }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return undefined;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    host.appendChild(renderer.domElement);

    const FOV = 45;
    const tanHalf = Math.tan((FOV * Math.PI) / 360);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
    const core = new THREE.Group();
    scene.add(core);

    const shared = {
      uTime: { value: 0 },
      uProg: { value: 0 },
      uPulse: { value: 0 },
      uScale: { value: 600 },
      uCam: { value: 7 },
    };
    const mat = (vertexShader, fragmentShader, extra = {}) =>
      new THREE.ShaderMaterial({
        uniforms: { ...shared, ...extra },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    const points = (geo, material) => {
      const p = new THREE.Points(geo, material);
      p.frustumCulled = false;
      return p;
    };

    // CORE: particle sphere
    const sphere = points(sphereGeo(3000, 1), mat(coreVert, fragA));
    core.add(sphere);

    // COMETS: three tilted rings, two comets each
    const comets = [
      { r: 1.75, tilt: [1.15, 0.2, 0.3], speed: 1.25, k: 1.5, n: 1100 },
      { r: 2.15, tilt: [-0.85, 0.5, 0.1], speed: -0.9, k: 1.2, n: 1300 },
      { r: 2.55, tilt: [0.35, -0.9, 0.6], speed: 0.65, k: 1.0, n: 1500 },
    ].map(({ r, tilt, speed, k, n }) => {
      const material = mat(cometVert, fragComet, {
        uHead: { value: 0 },
        uDir: { value: Math.sign(speed) },
        uK: { value: k },
        uSize: { value: 0.04 },
      });
      const p = points(ringGeo(n, r), material);
      p.rotation.set(...tilt);
      core.add(p);
      return { material, speed };
    });

    // DIAL: progress ring of dots
    const DIAL_N = 140;
    const aT = new Float32Array(DIAL_N).map((_, i) => i / DIAL_N);
    core.add(points(attrGeo(DIAL_N, { aT }), mat(dialVert, fragA)));

    // RAYS: short lines radiating out of the core
    const RAYS = 140;
    const rp = new Float32Array(RAYS * 6);
    for (let i = 0; i < RAYS; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = 1.65 + Math.random() * 0.35;
      const r1 = r0 + 0.25 + Math.random() ** 2 * 1.0;
      const z = (Math.random() - 0.5) * 0.3;
      rp.set([Math.cos(a) * r0, Math.sin(a) * r0, z, Math.cos(a) * r1, Math.sin(a) * r1, z], i * 6);
    }
    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    const rays = new THREE.LineSegments(
      rayGeo,
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    core.add(rays);

    // PULSES: expanding rings
    const waves = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.99, 1, 160),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      );
      core.add(m);
      return m;
    });

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // pull the camera back on tall screens so the rings always fit
      const z = Math.max(7, 3.2 / (tanHalf * camera.aspect));
      camera.position.set(0, 0, z);
      camera.updateProjectionMatrix();
      shared.uCam.value = z;
      shared.uScale.value = (h * dpr) / (2 * tanHalf);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cur = { x: 0, y: 0 };
    const clock = new THREE.Clock();
    let t = reduce ? 3 : 0;
    let pulse = 0;
    let prog = 0;
    let raf = 0;

    const frame = () => {
      const dt = reduce ? 0 : Math.min(clock.getDelta(), 0.05);
      const s = stateRef.current;
      prog += (s.prog - prog) * 0.05;
      pulse = Math.max(pulse, s.pulse);
      s.pulse = 0;
      pulse *= 0.94;

      t += dt * (1 + prog * 1.2 + pulse * 1.5);
      shared.uTime.value = t;
      shared.uProg.value = prog;
      shared.uPulse.value = pulse;

      cur.x += ((s.y - 0.5) * -0.8 - cur.x) * 0.05;
      cur.y += ((s.x - 0.5) * 1.0 - cur.y) * 0.05;
      core.rotation.set(cur.x, cur.y + Math.sin(t * 0.2) * 0.1, 0);
      sphere.rotation.y = t * 0.3;
      comets.forEach(({ material, speed }) => {
        material.uniforms.uHead.value = t * speed;
      });
      rays.rotation.z = t * 0.05;
      rays.scale.setScalar(1 + 0.04 * Math.sin(t * 1.5) + pulse * 0.25);
      waves.forEach((w, i) => {
        const ph = (t * 0.28 + i / 3) % 1;
        w.scale.setScalar(1.2 + ph * 1.6);
        w.material.opacity = (1 - ph) * (1 - ph) * 0.4 * (0.6 + prog * 0.6);
      });

      renderer.render(scene, camera);
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    frame();
    if (!reduce) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [stateRef]);

  return <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />;
}

/* ---------------------------------- UI ---------------------------------- */

function Wordmark() {
  return (
    <h1
      className="flex text-[clamp(1.75rem,5vw,2.5rem)] font-bold leading-none tracking-tight"
      aria-label="Aurevo"
    >
      {"Aurevo".split("").map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="inline-block cursor-default"
          initial={{ y: 30, opacity: 0, filter: "blur(8px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 200, damping: 16 }}
          whileHover={{ y: -6, scale: 1.12 }}
        >
          {ch}
        </motion.span>
      ))}
    </h1>
  );
}

function Status({ message }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (message) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % STATUS.length), 2200);
    return () => clearInterval(id);
  }, [message]);

  const text = message ?? STATUS[i];

  return (
    <div className="relative mt-3 h-5 w-[min(80vw,320px)] overflow-hidden text-center text-sm text-white/80">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text}
          className="absolute inset-0 truncate"
          initial={{ y: 14, opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -14, opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.3 }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function Percent({ value }) {
  const pv = useSpring(0, { stiffness: 60, damping: 20 });
  const label = useTransform(pv, (v) => `${Math.round(v)}`);
  useEffect(() => pv.set(value), [value, pv]);
  return (
    <div className="flex items-start font-light leading-none tracking-tight tabular-nums text-white [text-shadow:0_0_24px_rgba(255,255,255,0.45)]">
      <motion.span className="text-[clamp(2.5rem,9vw,5rem)]">{label}</motion.span>
      <span className="mt-[0.35em] text-[clamp(0.9rem,2.4vw,1.4rem)] text-white/70">%</span>
    </div>
  );
}

/* --------------------------------- page --------------------------------- */

export default function AurevoLoadingCore({ progress, message }) {
  const stateRef = useRef({ prog: 0, pulse: 0, x: 0.5, y: 0.5 });
  const [sim, setSim] = useState(4);

  // self-running progress: eases toward 94% and waits for the real thing
  useEffect(() => {
    if (progress !== undefined) return undefined;
    const id = setInterval(
      () => setSim((v) => v + (94 - v) * 0.06 + Math.random() * 0.6),
      250,
    );
    return () => clearInterval(id);
  }, [progress]);

  const value = Math.max(0, Math.min(100, progress ?? sim));
  stateRef.current.prog = value / 100;

  useEffect(() => {
    const onMove = (e) => {
      stateRef.current.x = e.clientX / window.innerWidth;
      stateRef.current.y = e.clientY / window.innerHeight;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main
        role="status"
        aria-live="polite"
        onPointerDown={() => {
          stateRef.current.pulse = 1;
        }}
        className="relative min-h-dvh overflow-hidden bg-black text-white"
        style={{ fontFamily: '"Alata", "Segoe UI", system-ui, sans-serif' }}
      >
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Alata&display=swap');`}</style>

        {/* spotlight behind the core */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 46%, rgba(255,255,255,0.12), transparent 42%)",
          }}
        />

        <CoreScene stateRef={stateRef} />

        {/* soft vignette keeps the edges dark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.85) 100%)",
          }}
        />

        {/* HUD label */}
        <motion.p
          className="pointer-events-none absolute inset-x-0 top-[7vh] text-center text-[10px] font-semibold uppercase tracking-[0.4em] text-white/45"
          animate={{ opacity: [0.35, 0.8, 0.35] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          Initializing intelligence
        </motion.p>

        {/* percentage in the middle of the core */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <Percent value={value} />
        </div>

        {/* wordmark + status at the bottom */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[8vh] flex flex-col items-center px-6 text-center">
          <Wordmark />
          <Status message={message} />
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/35">
            Move to tilt · tap to pulse
          </p>
        </div>
      </main>
    </MotionConfig>
  );
}