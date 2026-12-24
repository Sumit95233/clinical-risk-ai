import { useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileSearch,
  FlaskConical,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
} from "lucide-react";
import { loginUser, registerUser } from "../api/client";
import BioCanvas from "./BioCanvas";

const CONTACT_EMAIL = "Sumitrajslm2018@gmail.com";
const CONTACT_PHONE_HREF = "+919523334322";
const CONTACT_PHONE_DISPLAY = "+91 95233 34322";

function getPasswordStrength(pw = "") {
  if (!pw) return { score: 0, label: "", color: "bg-white/10" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-400" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-cyan-400" };
  return { score: 4, label: "Strong", color: "bg-emerald-400" };
}

const PREVIEW_BIOMARKERS = [
  { label: "HbA1c", value: "8.1%", status: "HIGH", cls: "border-rose-400/30 bg-rose-500/15 text-rose-200" },
  { label: "Creatinine", value: "1.9 mg/dL", status: "HIGH", cls: "border-amber-400/30 bg-amber-500/15 text-amber-200" },
  { label: "Hemoglobin", value: "10.8 g/dL", status: "LOW", cls: "border-sky-400/30 bg-sky-500/15 text-sky-200" },
];

const PREVIEW_SHAP = [
  { label: "Glucose", pct: 86, impact: "+0.62", pos: true },
  { label: "BMI", pct: 60, impact: "+0.41", pos: true },
  { label: "Age", pct: 34, impact: "+0.19", pos: true },
  { label: "Activity", pct: 28, impact: "-0.14", pos: false },
];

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
  const cardRef = useRef(null);

  const isSignup = mode === "signup";
  const strength = getPasswordStrength(password);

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
    <div className="auth-full-shell relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden text-white">
      {/* ONE UNIFIED FULL-VIEWPORT LIVING BIOTECH CANVAS */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <BioCanvas />
        <div className="auth-dot-grid absolute inset-0 opacity-65" />
        <div className="auth-grain absolute inset-0" />
        {/* Soft cinematic vignette preserving center-right DNA luminescence */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#02070d]/80 via-transparent to-[#02070d]/45" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#02070d]/90 via-[#02070d]/35 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#02070d]/70 to-transparent" />

        {/* Full-bleed animated ECG pulse horizon running behind both columns */}
        <svg
          className="absolute bottom-14 left-0 right-0 h-24 w-full opacity-35"
          viewBox="0 0 1440 100"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            className="animate-ecg"
            d="M0 58 H220 L242 58 L260 28 L280 86 L298 14 L318 72 L336 58 H740 L762 58 L780 30 L800 84 L818 16 L838 70 L856 58 H1160 L1182 58 L1200 34 L1220 80 L1238 22 L1258 68 L1276 58 H1440"
            stroke="url(#ecgFull)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="ecgFull" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0" />
              <stop offset="25%" stopColor="#2dd4bf" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.8" />
              <stop offset="82%" stopColor="#818cf8" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* SEAMLESS FULL-WIDTH TOP HEADER */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-6 pb-2 pt-5 sm:px-10 lg:px-12">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_30px_rgba(45,212,191,0.48)]">
            <Stethoscope className="h-5 w-5 stroke-[2.3]" />
          </span>
          <div>
            <p className="text-[17px] font-extrabold leading-tight tracking-tight text-white">
              Clinical Risk AI
            </p>
            <p className="text-[11px] font-medium tracking-wide text-teal-200/75">
              Explainable ML · SHAP · Lab Intelligence
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-xl transition hover:border-teal-400/40 hover:bg-teal-500/10 hover:text-white md:inline-flex"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-teal-400/30 to-cyan-400/20 text-[9px] font-extrabold text-teal-200 ring-1 ring-teal-300/30">
              SR
            </span>
            <span>Sumit Raj</span>
            <span className="text-white/20">·</span>
            <span className="text-teal-200/90">Support</span>
          </a>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/25 bg-teal-400/10 px-3 py-1.5 text-[11px] font-semibold text-teal-200 backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            <span>v2.0 Suite</span>
          </div>
        </div>
      </header>

      {/* UNIFIED CENTER STAGE: HERO + TELEMETRY + FLOATING JEWEL GLASS AUTH CARD */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-10 px-6 py-6 sm:px-10 lg:grid-cols-[1.18fr_0.82fr] lg:gap-12 lg:px-12 lg:py-4 xl:gap-14">
        {/* LEFT: Editorial Hero + Compact Live Preview Cards */}
        <section className="flex flex-col justify-center space-y-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1 text-[11px] font-medium text-cyan-100 backdrop-blur-xl">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            Calibrated Multi-Disease Diagnostics · 45+ Languages
          </div>

          <div className="max-w-2xl space-y-4">
            <h1 className="text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] text-white sm:text-5xl xl:text-[62px]">
              Clinical insight,{" "}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-200 to-emerald-300 bg-clip-text text-transparent">
                decoded in seconds.
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-[15px]">
              Upload any pathology report PDF or photo — or speak in any language — to
              flag abnormal biomarkers, calibrated ML + SHAP risk scores, precautions,
              and safe medication guidance.
            </p>
          </div>

          {/* Balanced single-row capability strip */}
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-slate-200">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 backdrop-blur-xl">
              <FileSearch className="h-3.5 w-3.5 text-teal-300" />
              PDF &amp; Photo OCR
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 backdrop-blur-xl">
              <Activity className="h-3.5 w-3.5 text-cyan-300" />
              XGBoost · LightGBM
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 backdrop-blur-xl">
              <Pill className="h-3.5 w-3.5 text-emerald-300" />
              Precautions &amp; Meds
            </span>
          </div>

          {/* Sleek side-by-side glass telemetry showcase cards */}
          <div className="hidden max-w-[640px] grid-cols-2 gap-4 pt-2 sm:grid">
            <div className="animate-float rounded-2xl border border-white/12 bg-[#06131f]/65 p-4 shadow-[0_22px_54px_-16px_rgba(0,0,0,0.72)] backdrop-blur-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-200">
                  <FlaskConical className="h-3.5 w-3.5 text-teal-300" />
                  Live Report Extraction
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                  Auto-ML
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {PREVIEW_BIOMARKERS.map((b) => (
                  <div
                    key={b.label}
                    className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.035] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="font-medium text-slate-300">{b.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{b.value}</span>
                      <span className={`rounded border px-1.5 py-0.5 text-[9px] font-extrabold ${b.cls}`}>
                        {b.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="animate-float-delayed rounded-2xl border border-white/12 bg-[#06131f]/68 p-4 shadow-[0_22px_54px_-16px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    SHAP Attribution
                  </p>
                  <p className="text-xs font-extrabold text-white">Diabetes Risk Model</p>
                </div>
                <div className="relative flex h-12 w-12 items-center justify-center">
                  <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="19" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4.5" />
                    <circle
                      cx="24"
                      cy="24"
                      r="19"
                      fill="none"
                      stroke="#fb7185"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={119.4}
                      strokeDashoffset={119.4 * 0.21}
                    />
                  </svg>
                  <span className="absolute text-[10px] font-extrabold text-white">79.6%</span>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {PREVIEW_SHAP.map((row) => (
                  <div key={row.label} className="grid grid-cols-[54px_1fr_34px] items-center gap-2 text-[10px]">
                    <span className="text-slate-400">{row.label}</span>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${
                          row.pos
                            ? "bg-gradient-to-r from-rose-500 to-orange-400"
                            : "bg-gradient-to-r from-emerald-500 to-teal-400"
                        }`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className={`text-right font-bold ${row.pos ? "text-rose-300" : "text-emerald-300"}`}>
                      {row.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT: FLOATING LUMINOUS GLASS AUTH CARD */}
        <section className="flex w-full justify-center lg:justify-end">
          <div className="auth-card-shell w-full max-w-[440px] animate-fade-up">
            <div
              ref={cardRef}
              onPointerMove={handleCardPointerMove}
              className="auth-card-inner p-7 sm:p-8"
            >
              {/* Soft specular top edge shimmer */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/75 to-transparent" />

              {notice && (
                <div className="mb-4 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5 text-xs font-medium text-teal-100">
                  {notice}
                </div>
              )}

              {/* Segmented Mode Switcher */}
              <div className="inline-flex w-full rounded-xl border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition sm:text-[13px] ${
                    !isSignup
                      ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white shadow-sm ring-1 ring-teal-400/45"
                      : "text-slate-400 hover:text-slate-200"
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
                  className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition sm:text-[13px] ${
                    isSignup
                      ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white shadow-sm ring-1 ring-teal-400/45"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="mt-6">
                <h2 className="text-[27px] font-extrabold tracking-tight text-white">
                  {isSignup ? "Create your workspace" : "Welcome back"}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                  {isSignup
                    ? "Start analyzing lab reports and saving private clinical insights."
                    : "Sign in to access Report Analyzer, Voice Care & Risk Predictor."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {isSignup && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-300">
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
                        className="auth-input w-full rounded-xl border border-white/12 bg-black/40 py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-black/60 focus:ring-4 focus:ring-teal-400/15"
                      />
                    </div>
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-300">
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
                      className="auth-input w-full rounded-xl border border-white/12 bg-black/40 py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-black/60 focus:ring-4 focus:ring-teal-400/15"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-300">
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
                      className="auth-input w-full rounded-xl border border-white/12 bg-black/40 py-3 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-black/60 focus:ring-4 focus:ring-teal-400/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-teal-300"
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
                      <span className="mb-1 block text-xs font-semibold text-slate-300">
                        Age <span className="font-normal text-slate-500">(optional)</span>
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="e.g. 32"
                        className="auth-input w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold text-slate-300">
                        Sex <span className="font-normal text-slate-500">(optional)</span>
                      </span>
                      <select
                        value={sex}
                        onChange={(e) => setSex(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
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
                  <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-shimmer relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_12px_34px_-6px_rgba(45,212,191,0.58)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {isSignup ? "Creating workspace..." : "Signing in..."}
                    </>
                  ) : (
                    <>
                      {isSignup ? "Create Account & Continue" : "Sign In to Workspace"}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-slate-400">
                {isSignup ? "Already have an account? " : "New to Clinical Risk AI? "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(isSignup ? "login" : "signup");
                    setError("");
                  }}
                  className="font-semibold text-teal-300 transition hover:text-teal-200 hover:underline"
                >
                  {isSignup ? "Sign in" : "Create a free account"}
                </button>
              </p>

              {/* Whisper-light inline security line inside card */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-white/[0.07] pt-4 text-[10px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-teal-400/90" />
                  Scrypt Hash
                </span>
                <span className="text-white/15">•</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-cyan-400/90" />
                  Bearer JWT
                </span>
                <span className="text-white/15">•</span>
                <span>Private User Data</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SEAMLESS FULL-WIDTH GLASS FOOTER DOCK — CREATOR DETAILS BLENDED ACROSS PAGE */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#02080f]/55 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-3 px-6 py-3.5 sm:px-10 md:flex-row md:items-center lg:px-12">
          {/* Left: Platform metrics & clinical note */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
            <span>
              <strong className="font-bold text-white">3</strong> Calibrated Models
            </span>
            <span className="text-white/15">·</span>
            <span>
              <strong className="font-bold text-teal-300">SHAP</strong> Explainability
            </span>
            <span className="hidden text-white/15 sm:inline">·</span>
            <span className="hidden items-center gap-1 text-[10px] text-slate-400/90 sm:inline-flex">
              <ShieldCheck className="h-3 w-3 text-teal-400/80" />
              Educational AI prototype — always consult a clinician
            </span>
          </div>

          {/* Right: Effortlessly blended Sumit Raj identity & contact links */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
            <div className="inline-flex items-center gap-2 text-slate-300">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 via-cyan-400 to-emerald-400 text-[10px] font-extrabold text-slate-950 shadow-[0_0_16px_rgba(45,212,191,0.35)]">
                SR
              </span>
              <span className="text-slate-400">
                Built by <strong className="font-semibold text-white">Sumit Raj</strong>
              </span>
            </div>

            <span className="hidden h-3.5 w-px bg-white/12 sm:inline-block" />

            <div className="inline-flex items-center gap-1.5">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition hover:text-teal-300"
              >
                <Mail className="h-3.5 w-3.5 text-teal-400" />
                <span>{CONTACT_EMAIL}</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopy(CONTACT_EMAIL, "email")}
                title="Copy email"
                aria-label="Copy email address"
                className="rounded p-1 text-slate-500 transition hover:bg-white/10 hover:text-teal-300"
              >
                {copiedKey === "email" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>

            <span className="hidden h-3.5 w-px bg-white/12 sm:inline-block" />

            <div className="inline-flex items-center gap-1.5">
              <a
                href={`tel:${CONTACT_PHONE_HREF}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition hover:text-cyan-300"
              >
                <Phone className="h-3.5 w-3.5 text-cyan-400" />
                <span>{CONTACT_PHONE_DISPLAY}</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopy(CONTACT_PHONE_HREF, "phone")}
                title="Copy phone number"
                aria-label="Copy phone number"
                className="rounded p-1 text-slate-500 transition hover:bg-white/10 hover:text-cyan-300"
              >
                {copiedKey === "phone" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
