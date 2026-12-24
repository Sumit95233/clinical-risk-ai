import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Mic,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
} from "lucide-react";
import { loginUser, registerUser } from "../api/client";
import HeartOrbitCanvas from "./HeartOrbitCanvas";

const CONTACT_NAME = "Sumit Raj";
const CONTACT_EMAIL = "Sumitrajslm2018@gmail.com";
const CONTACT_PHONE_HREF = "+919523334322";
const CONTACT_PHONE_DISPLAY = "+91 95233 34322";
const WHATSAPP_URL = "https://wa.me/919523334322";

const SHOWCASE_TABS = [
  { id: "report", label: "Report Reader", icon: FileText },
  { id: "voice", label: "Voice Care", icon: Mic },
  { id: "radar", label: "Risk Radar", icon: Activity },
];

const RISK_RINGS = [
  { label: "Heart", pct: 24, status: "Low", color: "#2dd4bf", offset: 119.4 * 0.76 },
  { label: "Sugar", pct: 79, status: "Review", color: "#fb9276", offset: 119.4 * 0.21 },
  { label: "Kidney", pct: 18, status: "Low", color: "#38bdf8", offset: 119.4 * 0.82 },
];

const WAVE_HEIGHTS = [38, 72, 54, 96, 68, 86, 48, 92, 62, 78, 44, 88, 56, 70, 42];

function getPasswordStrength(pw = "") {
  if (!pw) return { score: 0, label: "", color: "bg-white/10" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-400" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-300" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-cyan-300" };
  return { score: 4, label: "Strong", color: "bg-emerald-300" };
}

export default function AuthPage({
  initialMode = "login",
  notice = "",
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [activeShowcase, setActiveShowcase] = useState("report");
  const [pauseCycle, setPauseCycle] = useState(false);
  const cardRef = useRef(null);
  const heroLayerRef = useRef(null);

  const isSignup = mode === "signup";
  const strength = getPasswordStrength(password);

  useEffect(() => {
    if (pauseCycle) return undefined;
    const ids = SHOWCASE_TABS.map((t) => t.id);
    const id = window.setInterval(() => {
      setActiveShowcase((prev) => ids[(ids.indexOf(prev) + 1) % ids.length]);
    }, 4500);
    return () => window.clearInterval(id);
  }, [pauseCycle]);

  function handleScenePointerMove(e) {
    const layer = heroLayerRef.current;
    if (!layer) return;
    const nx = e.clientX / Math.max(window.innerWidth, 1) - 0.5;
    const ny = e.clientY / Math.max(window.innerHeight, 1) - 0.5;
    layer.style.transform = `perspective(1200px) translate3d(${(nx * -18).toFixed(1)}px, ${(ny * -12).toFixed(1)}px, 0) rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(ny * -7).toFixed(2)}deg)`;
  }

  function handleCardPointerMove(e) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  function handleCopy(value, key) {
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? "" : prev));
      }, 1800);
    }).catch(() => {});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = isSignup
        ? await registerUser({
            name: name.trim(),
            email: email.trim(),
            password,
            age: age ? Number(age) : null,
            sex: sex || null,
          })
        : await loginUser({ email: email.trim(), password });

      onSuccess(res);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((d) => d.msg).join(" | ")
          : "Authentication failed. Please check that the API server is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      onPointerMove={handleScenePointerMove}
      className="auth-full-shell relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden text-white"
    >
      {/* CINEMATIC 3D ROTATING FROSTED-GLASS HEART + ORBITAL ENERGY STAGE */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Deep ambient aura locked behind center spotlight */}
        <div
          className="absolute left-1/2 top-1/2 h-[78vh] w-[78vh] -translate-x-1/2 -translate-y-1/2 rounded-full lg:left-[52%]"
          style={{
            background:
              "radial-gradient(circle, rgba(251,146,118,0.16) 0%, rgba(45,212,191,0.12) 38%, transparent 72%)",
          }}
        />

        {/* Pixel-locked 3D stage: heart photo + orbiting 3D gyroscopic rings share exact center */}
        <div className="absolute left-1/2 top-1/2 h-[88vh] w-[88vh] max-w-[110vw] -translate-x-1/2 -translate-y-1/2 opacity-50 lg:left-[52%] lg:opacity-100">
          <div
            ref={heroLayerRef}
            className="relative h-full w-full transition-transform duration-300 ease-out"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Continuously rotating 3D heart sculpture */}
            <div className="animate-heart-3d heart-stage-mask relative h-full w-full overflow-hidden">
              <div className="animate-heart-beat relative h-full w-full">
                <img
                  src="/hero-clinical.jpg"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-[108%] w-auto max-w-none -translate-x-[60.5%] -translate-y-[49%] select-none opacity-95"
                />
              </div>
            </div>

            {/* Live 60fps 3D gyroscopic rings, comet trails & lub-dub sonar pulses */}
            <div className="absolute -inset-[10%] mix-blend-screen">
              <HeartOrbitCanvas />
            </div>
          </div>
        </div>

        {/* Soft edge vignettes keeping the heart glowing bright between columns */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#02080d]/90 via-transparent to-[#02080d]/72" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#02080d]/75 via-[#02080d]/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#02080d]/92 via-[#02080d]/35 to-transparent" />
        <div className="auth-grain absolute inset-0" />

        {/* Whisper-light animated ECG heartbeat horizon line */}
        <svg
          className="absolute bottom-[58px] left-0 right-0 h-14 w-full opacity-30"
          viewBox="0 0 1440 80"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            className="animate-ecg"
            d="M0 44 H280 L300 44 L314 22 L330 66 L346 12 L362 56 L378 44 H760 L780 44 L794 26 L810 62 L826 16 L842 54 L858 44 H1440"
            stroke="url(#ecgWarm)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="ecgWarm" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0" />
              <stop offset="28%" stopColor="#5eead4" stopOpacity="0.7" />
              <stop offset="56%" stopColor="#fb9276" stopOpacity="0.85" />
              <stop offset="84%" stopColor="#38bdf8" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* MINIMAL, CONFIDENT TOP BAR */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-6 pb-2 pt-5 sm:px-10 lg:px-14">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-300 via-cyan-300 to-[#fda88a] text-slate-950 shadow-[0_0_32px_rgba(94,234,212,0.35)]">
            <Stethoscope className="h-5 w-5 stroke-[2.3]" />
          </span>
          <div>
            <p className="text-[16px] font-extrabold leading-tight tracking-tight text-white">
              Clinical Risk AI
            </p>
            <p className="text-[10px] font-medium tracking-[0.06em] text-slate-300/80">
              INTELLIGENT CARE · EVERY LANGUAGE
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-xl transition hover:border-emerald-300/45 hover:bg-emerald-400/10 hover:text-white sm:inline-flex"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-300" />
            <span>Connect with Sumit</span>
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fda88a]/25 bg-[#fda88a]/[0.08] px-3 py-1.5 text-[11px] font-semibold text-[#fed7c5] backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-[#fda88a]" />
            <span>v2.0</span>
          </span>
        </div>
      </header>

      {/* MAIN STAGE — BREATHING CENTER LEFT OPEN SO GLASS HEART SHINES */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-10 px-6 py-6 sm:px-10 lg:grid-cols-[1.05fr_0.45fr_0.9fr] lg:gap-4 lg:px-14 lg:py-4">
        {/* LEFT COLUMN: HUMAN STORY + COMPACT INTERACTIVE PREVIEW */}
        <section className="flex flex-col justify-center space-y-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/14 bg-black/30 px-3.5 py-1.5 text-[11px] font-medium text-slate-100 backdrop-blur-xl">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#fb9276] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#fb9276]" />
            </span>
            Your personal health companion · 45+ world languages
          </div>

          <div className="space-y-4">
            <h1 className="text-[42px] font-extrabold leading-[1.02] tracking-[-0.035em] text-white sm:text-[54px] xl:text-[64px]">
              Your health,
              <span className="mt-0.5 block">
                <span className="font-editorial pr-2.5 text-[52px] font-normal italic leading-[0.95] tracking-normal bg-gradient-to-r from-[#fed7c5] via-[#99f6e4] to-cyan-200 bg-clip-text text-transparent sm:text-[64px] xl:text-[78px]">
                  clearly
                </span>
                understood.
              </span>
            </h1>

            <p className="max-w-[440px] text-[14px] leading-[1.68] text-slate-200/85 sm:text-[15px]">
              Upload a lab report photo or speak naturally in your own language.
              Get calm, plain-language insights, early heart, sugar &amp; kidney
              screening, and safe next steps in seconds.
            </p>
          </div>

          {/* Interactive 3-Tab Product Moment Card (compact so the heart breathes freely) */}
          <div
            onMouseEnter={() => setPauseCycle(true)}
            onMouseLeave={() => setPauseCycle(false)}
            className="max-w-[430px] overflow-hidden rounded-2xl border border-white/12 bg-[#040d14]/65 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
          >
            <div className="flex items-center gap-1 border-b border-white/[0.08] bg-white/[0.025] p-1.5">
              {SHOWCASE_TABS.map(({ id, label, icon: Icon }) => {
                const active = activeShowcase === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveShowcase(id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? "bg-white/[0.11] text-white shadow-sm ring-1 ring-white/15"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? "text-teal-300" : "text-slate-500"}`} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative min-h-[118px] p-4">
              {activeShowcase === "report" && (
                <div key="report" className="relative animate-fade-up space-y-2.5 overflow-hidden">
                  <div className="animate-scan-beam pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-transparent via-teal-300/20 to-transparent" />
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-300">HbA1c · Fasting Sugar · Creatinine</span>
                    <span className="rounded-full border border-[#fb9276]/35 bg-[#fb9276]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#fed7c5]">
                      2 Flagged
                    </span>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-400/15 text-teal-300">
                      <Check className="h-4 w-4" />
                    </span>
                    <p className="text-[11.5px] leading-snug text-slate-200">
                      Blood sugar looks elevated (<strong className="text-white">8.1%</strong>). Cut refined sugar, stay hydrated &amp; discuss HbA1c review with your doctor.
                    </p>
                  </div>
                </div>
              )}

              {activeShowcase === "voice" && (
                <div key="voice" className="animate-fade-up space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {WAVE_HEIGHTS.map((h, i) => (
                        <span
                          key={i}
                          className="animate-wave-bar w-1 rounded-full bg-gradient-to-t from-teal-400 to-[#fda88a]"
                          style={{
                            height: `${Math.max(8, Math.round(h * 0.28))}px`,
                            animationDelay: `${i * 0.08}s`,
                          }}
                        />
                      ))}
                    </div>
                    <span className="rounded-full border border-teal-300/30 bg-teal-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-teal-200">
                      Auto-Detect
                    </span>
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-slate-300">
                    <span className="text-[#fed7c5]">“मुझे दो दिन से बुखार और खांसी है”</span>
                    <span className="mx-1.5 text-white/25">→</span>
                    <span className="text-white">Instant care advice, red flags &amp; audio readout in any language.</span>
                  </p>
                </div>
              )}

              {activeShowcase === "radar" && (
                <div key="radar" className="animate-fade-up grid grid-cols-3 gap-2">
                  {RISK_RINGS.map((ring) => (
                    <div
                      key={ring.label}
                      className="flex flex-col items-center rounded-xl border border-white/[0.07] bg-white/[0.03] py-2.5"
                    >
                      <div className="relative flex h-11 w-11 items-center justify-center">
                        <svg className="h-11 w-11 -rotate-90" viewBox="0 0 48 48">
                          <circle cx="24" cy="24" r="19" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
                          <circle
                            cx="24"
                            cy="24"
                            r="19"
                            fill="none"
                            stroke={ring.color}
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={119.4}
                            strokeDashoffset={ring.offset}
                          />
                        </svg>
                        <span className="absolute text-[10px] font-bold text-white">{ring.pct}%</span>
                      </div>
                      <p className="mt-1.5 text-[11px] font-semibold text-white">{ring.label}</p>
                      <p className="text-[9px] font-medium" style={{ color: ring.color }}>
                        {ring.status}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* CENTER BREATHING WINDOW FOR THE SCULPTURAL FROSTED-GLASS HEART */}
        <div className="hidden lg:block" aria-hidden="true" />

        {/* RIGHT COLUMN: JEWEL-LIKE FROSTED GLASS AUTH CARD */}
        <section className="flex w-full justify-center lg:justify-end">
          <div className="auth-card-shell w-full max-w-[420px] animate-fade-up">
            <div
              ref={cardRef}
              onPointerMove={handleCardPointerMove}
              className="auth-card-inner p-7 sm:p-8"
            >
              {/* Luminous warm-to-cool top specular hairline */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fed7c5]/70 to-transparent" />

              {notice && (
                <div className="mb-4 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5 text-xs font-medium text-teal-100">
                  {notice}
                </div>
              )}

              {/* Smooth Sliding Segmented Switcher */}
              <div className="relative grid w-full grid-cols-2 rounded-xl border border-white/10 bg-black/45 p-1">
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-gradient-to-r from-teal-400/25 via-cyan-400/18 to-[#fda88a]/20 shadow-sm ring-1 ring-white/20 transition-transform duration-300 ease-out ${
                    isSignup ? "translate-x-full" : "translate-x-0"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`relative z-10 rounded-lg py-2.5 text-xs font-bold transition sm:text-[13px] ${
                    !isSignup ? "text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  className={`relative z-10 rounded-lg py-2.5 text-xs font-bold transition sm:text-[13px] ${
                    isSignup ? "text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="mt-6">
                <h2 className="text-[28px] font-extrabold tracking-tight text-white">
                  {isSignup ? "Begin your journey" : "Welcome back"}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-300/75">
                  {isSignup
                    ? "Your reports, voice insights & history — private to you."
                    : "Sign in to open your private health workspace."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {isSignup && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-200/90">
                      Full Name
                    </span>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="auth-input w-full rounded-xl border border-white/12 bg-black/45 py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:bg-black/65 focus:ring-4 focus:ring-teal-400/15"
                      />
                    </div>
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-200/90">
                    Email Address
                  </span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="auth-input w-full rounded-xl border border-white/12 bg-black/45 py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:bg-black/65 focus:ring-4 focus:ring-teal-400/15"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-200/90">
                    Password
                  </span>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={isSignup ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSignup ? "Minimum 8 characters" : "Enter your password"}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      className="auth-input w-full rounded-xl border border-white/12 bg-black/45 py-3 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:bg-black/65 focus:ring-4 focus:ring-teal-400/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-teal-200"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {isSignup && password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((step) => (
                          <span
                            key={step}
                            className={`h-1 flex-1 rounded-full transition ${
                              strength.score >= step ? strength.color : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-slate-400">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </label>

                {isSignup && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold text-slate-200/90">
                        Age <span className="font-normal text-slate-500">(optional)</span>
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="e.g. 32"
                        className="auth-input w-full rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold text-slate-200/90">
                        Sex <span className="font-normal text-slate-500">(optional)</span>
                      </span>
                      <select
                        value={sex}
                        onChange={(e) => setSex(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-black/45 px-3 py-2.5 text-sm text-white outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
                      >
                        <option value="" className="bg-slate-900">Prefer not to say</option>
                        <option value="male" className="bg-slate-900">Male</option>
                        <option value="female" className="bg-slate-900">Female</option>
                        <option value="other" className="bg-slate-900">Other</option>
                      </select>
                    </label>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-shimmer relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#f8f4f0] via-[#b8f7ec] to-teal-300 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_14px_38px_-10px_rgba(153,246,228,0.5)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {isSignup ? "Creating workspace..." : "Signing in..."}
                    </>
                  ) : (
                    <>
                      {isSignup ? "Create Account & Continue" : "Continue to Workspace"}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-slate-400">
                {isSignup ? "Already have an account? " : "New here? "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(isSignup ? "login" : "signup");
                    setError("");
                  }}
                  className="font-semibold text-[#fed7c5] transition hover:text-white hover:underline"
                >
                  {isSignup ? "Sign in" : "Create your free account"}
                </button>
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-white/[0.08] pt-4 text-[10px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-teal-300/90" />
                  Scrypt Hash
                </span>
                <span className="text-white/15">•</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-[#fda88a]" />
                  Bearer JWT
                </span>
                <span className="text-white/15">•</span>
                <span>Private Health Data</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SEAMLESS GLASS FOOTER — HUMAN IDENTITY & ONE-TAP CONNECT */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#02070c]/55 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-3 px-6 py-3.5 sm:px-10 md:flex-row md:items-center lg:px-14">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-300/80" />
            Educational AI health companion — always confirm diagnoses with a qualified doctor.
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
            <div className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#fda88a] to-teal-300 text-[10px] font-extrabold text-slate-950 shadow-[0_0_16px_rgba(253,168,138,0.3)]">
                SR
              </span>
              <span className="text-slate-400">
                Crafted by <strong className="font-semibold text-white">{CONTACT_NAME}</strong>
              </span>
            </div>

            <span className="hidden h-3.5 w-px bg-white/12 sm:inline-block" />

            <div className="inline-flex items-center gap-1">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-200 transition hover:text-[#fed7c5]"
              >
                <Mail className="h-3.5 w-3.5 text-[#fda88a]" />
                <span>{CONTACT_EMAIL}</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopy(CONTACT_EMAIL, "email")}
                title="Copy email"
                aria-label="Copy email address"
                className="rounded p-1 text-slate-500 transition hover:bg-white/10 hover:text-[#fed7c5]"
              >
                {copiedKey === "email" ? (
                  <Check className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>

            <span className="hidden h-3.5 w-px bg-white/12 sm:inline-block" />

            <div className="inline-flex items-center gap-1">
              <a
                href={`tel:${CONTACT_PHONE_HREF}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-200 transition hover:text-teal-200"
              >
                <Phone className="h-3.5 w-3.5 text-teal-300" />
                <span>{CONTACT_PHONE_DISPLAY}</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopy(CONTACT_PHONE_HREF, "phone")}
                title="Copy phone number"
                aria-label="Copy phone number"
                className="rounded p-1 text-slate-500 transition hover:bg-white/10 hover:text-teal-200"
              >
                {copiedKey === "phone" ? (
                  <Check className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 transition hover:border-emerald-300/50 hover:bg-emerald-400/20 hover:text-white"
            >
              <MessageCircle className="h-3 w-3" />
              WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
