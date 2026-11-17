import { useState } from "react";
import LoginLeft from "../components/LoginLeft";
import { Link, useNavigate } from "react-router-dom";
import { EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  useTransform,
} from "framer-motion";

/* ------------------------- shared motion variants ------------------------- */

const stagger = (delay = 0, gap = 0.08) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});

const rise = {
  hidden: { y: "115%", rotate: 5 },
  show: {
    y: 0,
    rotate: 0,
    transition: { type: "spring", damping: 18, stiffness: 110 },
  },
};

const fadeBlur = {
  hidden: { opacity: 0, y: 14, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

/* ------------------------------- Field ------------------------------- */

const Field = ({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  right,
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <motion.div
      variants={fadeBlur}
      whileHover={{ x: 3 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="pb-6"
    >
      <motion.label
        animate={{
          color: focused ? "#09090b" : "#a1a1aa",
          x: focused ? 4 : 0,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="block text-[11px] font-semibold uppercase tracking-widest mb-2"
      >
        {label}
      </motion.label>

      <div className="relative">
        <input
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          required
          placeholder={placeholder}
          className={`w-full pl-2 py-2 border-b border-zinc-200 focus:outline-none text-sm text-zinc-900 bg-transparent placeholder-zinc-300 ${
            right ? "pr-8" : ""
          }`}
        />

        <motion.span
          className="absolute bottom-0 left-0 h-px w-full origin-left bg-black"
          initial={false}
          animate={{ scaleX: focused ? 1 : 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 26 }}
        />

        {right}
      </div>
    </motion.div>
  );
};

/* --------------------------- Animated background --------------------------- */

const Blob = ({ mx, my, depth, className, color, dur, drift }) => {
  const x = useTransform(mx, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(my, [-0.5, 0.5], [-depth, depth]);

  return (
    <motion.div
      style={{ x, y }}
      className={`absolute rounded-full blur-3xl pointer-events-none ${className}`}
    >
      <motion.div
        className={`size-full rounded-full ${color}`}
        animate={{
          x: [0, drift, -drift * 0.6, 0],
          y: [0, -drift * 0.8, drift, 0],
          scale: [1, 1.18, 0.92, 1],
        }}
        transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
};

const Shape = ({ mx, my, depth, className, style, dur, rot, dy }) => {
  const x = useTransform(mx, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(my, [-0.5, 0.5], [-depth, depth]);

  return (
    <motion.div
      style={{ x, y }}
      className={`absolute pointer-events-none ${className}`}
    >
      <motion.div
        style={style}
        className="size-full"
        animate={{ y: [0, dy, 0], rotate: [0, rot, 0] }}
        transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
};

const AuroraBackground = ({ mx, my, px, py, spot }) => {
  const revealMask = useMotionTemplate`radial-gradient(260px circle at ${px}px ${py}px, black, transparent 70%)`;

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {/* Monochrome background */}
      <div className="absolute inset-0 bg-gradient-to-br from-white via-zinc-50 to-zinc-100/80" />

      {/* Black and grey animated blobs */}
      <Blob
        mx={mx}
        my={my}
        depth={40}
        dur={14}
        drift={60}
        className="-top-24 -right-16 size-[420px]"
        color="bg-zinc-900/10"
      />

      <Blob
        mx={mx}
        my={my}
        depth={-30}
        dur={18}
        drift={70}
        className="top-[40%] -left-24 size-[360px]"
        color="bg-zinc-500/15"
      />

      <Blob
        mx={mx}
        my={my}
        depth={55}
        dur={16}
        drift={50}
        className="-bottom-28 right-[15%] size-[400px]"
        color="bg-black/10"
      />

      {/* Faint dot grid */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(24,24,27,0.35) 1px, transparent 1.5px)",
          backgroundSize: "28px 28px",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 80%)",
          maskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 80%)",
        }}
      />

      {/* Monochrome cursor spotlight */}
      <motion.div
        className="absolute inset-0"
        style={{
          opacity: spot,
          backgroundImage:
            "radial-gradient(circle, rgba(24,24,27,0.8) 1.4px, transparent 2px)",
          backgroundSize: "28px 28px",
          WebkitMaskImage: revealMask,
          maskImage: revealMask,
        }}
      />

      {/* Pulse rings */}
      <div className="absolute -bottom-40 -right-40 size-[420px]">
        {[0, 1, 2].map((n) => (
          <motion.span
            key={n}
            className="absolute inset-0 rounded-full border border-zinc-900/20"
            animate={{ scale: [0.4, 2.2], opacity: [0.6, 0] }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeOut",
              delay: n * 2,
            }}
          />
        ))}
      </div>

      {/* Floating monochrome shapes */}
      <Shape
        mx={mx}
        my={my}
        depth={36}
        dur={8}
        rot={24}
        dy={-18}
        className="top-[14%] right-[10%] size-8"
        style={{
          background: "linear-gradient(135deg,#09090b,#71717a)",
          borderRadius: 6,
        }}
      />

      <Shape
        mx={mx}
        my={my}
        depth={-28}
        dur={10}
        rot={-28}
        dy={16}
        className="bottom-[18%] left-[8%] size-7"
        style={{
          background: "rgba(24,24,27,.55)",
          clipPath: "polygon(0 0,100% 100%,0 100%)",
        }}
      />

      <Shape
        mx={mx}
        my={my}
        depth={22}
        dur={9}
        rot={18}
        dy={-12}
        className="top-[10%] left-[18%] size-4"
        style={{
          background: "#18181b",
          borderRadius: 3,
          opacity: 0.85,
        }}
      />

      <Shape
        mx={mx}
        my={my}
        depth={-44}
        dur={12}
        rot={-16}
        dy={22}
        className="bottom-[30%] right-[6%] size-6"
        style={{
          background: "rgba(113,113,122,.6)",
          clipPath: "polygon(0 0,100% 100%,0 100%)",
        }}
      />
    </div>
  );
};

/* ------------------------------- Page ------------------------------- */

const AuthPage = ({ mode }) => {
  const { login, register } = useAppContext();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const isLogin = mode === "login";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }

      navigate("/");
    } catch (err) {
      setError(
        err.message ||
          (mode === "login"
            ? "Invalid Email or Password"
            : "Registration Failed"),
      );
    } finally {
      setLoading(false);
    }
  };

  // Cursor spotlight
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const px = useSpring(rawX, { stiffness: 140, damping: 22 });
  const py = useSpring(rawY, { stiffness: 140, damping: 22 });

  const spot = useSpring(0, { stiffness: 80, damping: 20 });

  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);

  const mx = useSpring(mxRaw, { stiffness: 60, damping: 16 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 16 });

  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${px}px ${py}px, rgba(0,0,0,0.08), transparent 65%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();

    rawX.set(e.clientX - r.left);
    rawY.set(e.clientY - r.top);

    mxRaw.set((e.clientX - r.left) / r.width - 0.5);
    myRaw.set((e.clientY - r.top) / r.height - 0.5);
  };

  const onLeave = () => {
    spot.set(0);
    mxRaw.set(0);
    myRaw.set(0);
  };

  const onEnter = (e) => {
    const r = e.currentTarget.getBoundingClientRect();

    px.jump(e.clientX - r.left);
    py.jump(e.clientY - r.top);

    spot.set(1);
  };

  const heading = (isLogin ? "Sign In" : "Create An Account").split(" ");

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white flex text-zinc-900 font-sans">
        {/* Left Panel */}
        <LoginLeft />

        {/* Right Panel */}
        <div
          onMouseMove={onMove}
          onMouseEnter={onEnter}
          onMouseLeave={onLeave}
          className="relative flex-1 flex items-center justify-center p-8 overflow-hidden"
        >
          <AuroraBackground mx={mx} my={my} px={px} py={py} spot={spot} />

          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{ background: spotlight, opacity: spot }}
          />

          {/* Auth Card */}
          <div className="relative w-full max-w-md rounded-3xl border border-zinc-200/80 bg-white/70 p-10 shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] backdrop-blur-xl">
            {/* Heading */}
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                variants={stagger(0.1, 0.07)}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
                transition={{ duration: 0.2 }}
                className="mb-10"
              >
                <h1 className="text-3xl font-medium tracking-tight text-black mb-1.5 font-sans">
                  {heading.map((w, n) => (
                    <span
                      key={n}
                      className="mr-[0.25em] inline-block overflow-hidden pb-[0.12em] align-bottom"
                    >
                      <motion.span variants={rise} className="inline-block">
                        {w}
                      </motion.span>
                    </span>
                  ))}
                </h1>

                <motion.p variants={fadeBlur} className="text-sm text-zinc-500">
                  {isLogin
                    ? "Enter your credentials to access Aurevo."
                    : "Register now to access your Aurevo experience."}
                </motion.p>
              </motion.div>
            </AnimatePresence>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{
                    opacity: 0,
                    height: 0,
                    y: -8,
                    filter: "blur(6px)",
                  }}
                  animate={{
                    opacity: 1,
                    height: "auto",
                    y: 0,
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    height: 0,
                    y: -8,
                    filter: "blur(6px)",
                  }}
                  transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  className="overflow-hidden"
                >
                  <div className="mb-6 p-3 border border-zinc-300 bg-zinc-100 text-zinc-800 text-xs rounded">
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <motion.form
              onSubmit={handleSubmit}
              variants={stagger(0.45, 0.1)}
              initial="hidden"
              animate="show"
              className="flex flex-col"
            >
              {/* Full Name */}
              <AnimatePresence initial={false}>
                {!isLogin && (
                  <motion.div
                    key="name"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ type: "spring", stiffness: 220, damping: 26 }}
                    className="overflow-hidden"
                  >
                    <Field
                      label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Monkey D.Luffy"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <Field
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />

              {/* Password */}
              <Field
                label="Password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="●●●●●●●●●●"
                right={
                  <motion.button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    whileHover={{ scale: 1.2, rotate: 8 }}
                    whileTap={{ scale: 0.85, rotate: -8 }}
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 15,
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={showPassword ? "off" : "on"}
                        initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
                        transition={{ duration: 0.15 }}
                        className="flex"
                      >
                        {showPassword ? (
                          <EyeOffIcon size={16} />
                        ) : (
                          <EyeIcon size={16} />
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </motion.button>
                }
              />

              {/* Submit Button */}
              <motion.button
                variants={fadeBlur}
                type="submit"
                disabled={loading}
                whileHover={
                  loading
                    ? undefined
                    : {
                        y: -4,
                        scale: 1.03,
                        boxShadow: "0 14px 34px -8px rgba(0,0,0,0.35)",
                      }
                }
                whileTap={loading ? undefined : { scale: 0.96, y: 0 }}
                style={{ backgroundSize: "200% 200%" }}
                className="relative w-full py-2.5 mt-2 bg-gradient-to-br from-black via-zinc-900 to-zinc-700 text-white font-semibold disabled:opacity-40 flex items-center justify-center cursor-pointer rounded-lg overflow-hidden"
              >
                {/* Sheen */}
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 pointer-events-none"
                  initial={{ x: "-150%" }}
                  whileHover={{ x: "450%" }}
                  transition={{ duration: 0.8, ease: "easeInOut" }}
                />

                <AnimatePresence>
                  {loading && (
                    <motion.span
                      initial={{ width: 0, opacity: 0, marginRight: 0 }}
                      animate={{ width: 16, opacity: 1, marginRight: 8 }}
                      exit={{ width: 0, opacity: 0, marginRight: 0 }}
                      className="flex overflow-hidden"
                    >
                      <Loader2Icon className="animate-spin h-4 w-4 shrink-0" />
                    </motion.span>
                  )}
                </AnimatePresence>

                <span className="relative">
                  {isLogin ? "Sign In" : "Sign Up"}
                </span>
              </motion.button>
            </motion.form>

            {/* Footer */}
            <motion.p
              initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 1.1, duration: 0.6, ease: "easeOut" }}
              className="text-sm text-zinc-500 mt-8 pt-6 border-t border-zinc-200 font-sans"
            >
              {isLogin ? "New To Aurevo ? " : "Already Have An Account ? "}

              <motion.span
                className="inline-block"
                whileHover={{ y: -2, scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
              >
                <Link
                  to={isLogin ? "/register" : "/login"}
                  className="text-black font-semibold hover:underline"
                >
                  {isLogin ? "Create An Account" : "Sign In Here"}
                </Link>
              </motion.span>
            </motion.p>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default AuthPage;
