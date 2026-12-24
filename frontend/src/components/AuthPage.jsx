import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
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

  const isSignup = mode === "signup";
  const strength = getPasswordStrength(password);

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
    <div className="auth-full-shell relative grid min-h-screen w-full text-white lg:h-screen lg:grid-cols-[1.28fr_0.92fr] lg:overflow-hidden">
      {/* FULL-BLEED LEFT VISUAL SHOWCASE CANVAS */}
      <section className="relative flex flex-col justify-between overflow-hidden px-6 py-7 sm:px-10 lg:px-12 lg:py-8 xl:px-16">
        {/* Live 60FPS 3D Bioluminescent DNA Helix + Neural Constellation */}
        <BioCanvas />
        <div className="auth-dot-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="auth-grain pointer-events-none absolute inset-0" />
        {/* Left legibility scrim so text pops sharply over glowing helix */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#02080e]/90 via-[#02080e]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#02080e]/85 to-transparent" />

        {/* Subtle ECG pulse ribbon along the lower horizon */}
        <svg
          className="pointer-events-none absolute bottom-14 left-0 right-0 h-20 w-full opacity-40"
          viewBox="0 0 1000 100"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            className="animate-ecg"
            d="M0 56 H190 L212 56 L230 28 L250 86 L268 14 L288 72 L305 56 H620 L642 56 L660 32 L680 82 L698 18 L718 70 L736 56 H1000"
            stroke="url(#ecgLeft)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="ecgLeft" x1="0" y1="0" x2="1000" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0" />
              <stop offset="35%" stopColor="#2dd4bf" stopOpacity="0.9" />
              <stop offset="75%" stopColor="#38bdf8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* Top Brand Header */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_28px_rgba(45,212,191,0.45)]">
              <Stethoscope className="h-6 w-6 stroke-[2.3]" />
            </span>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-white">
                Clinical Risk AI
              </p>
              <p className="text-[11px] font-medium tracking-wide text-teal-200/80">
                Explainable ML · SHAP · Lab Intelligence
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-teal-400/25 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold text-teal-200 backdrop-blur-md sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            v2.0 Suite
          </div>
        </div>

        {/* Center Hero Headline + Floating Live Glass Telemetry Cards */}
        <div className="relative z-10 my-8 grid items-center gap-7 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-medium text-cyan-100 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Calibrated Multi-Disease Diagnostics
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl xl:text-[54px]">
              Clinical insight,{" "}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-200 to-emerald-300 bg-clip-text text-transparent">
                decoded in seconds.
              </span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-300/90 sm:text-[15px]">
              Upload any pathology report photo or PDF to instantly flag abnormal
              biomarkers, possible conditions, calibrated ML + SHAP risk scores,
              precautions, and safe medication guidance.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1 text-[11px] font-semibold text-slate-200">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 backdrop-blur-md">
                <FileSearch className="h-3.5 w-3.5 text-teal-300" />
                PDF & Photo OCR
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 backdrop-blur-md">
                <Activity className="h-3.5 w-3.5 text-cyan-300" />
                XGBoost & LightGBM
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 backdrop-blur-md">
                <Pill className="h-3.5 w-3.5 text-emerald-300" />
                Precautions & Meds
              </span>
            </div>
          </div>

          {/* Floating Glass Product Preview Cards (desktop showcase) */}
          <div className="hidden flex-col gap-3.5 xl:col-span-5 xl:flex">
            {/* Mini Report Triage Card */}
            <div className="animate-float rounded-2xl border border-white/15 bg-slate-950/60 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl">
              <div className="flex items-center justify-between">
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
                    className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 py-1.5 text-[11px]"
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

            {/* Mini Risk Gauge + SHAP Impact Card */}
            <div className="animate-float-delayed ml-6 rounded-2xl border border-white/15 bg-slate-950/65 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">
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
                  <div key={row.label} className="grid grid-cols-[56px_1fr_36px] items-center gap-2 text-[10px]">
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
        </div>

        {/* Bottom Trust Strip */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-5">
            <div>
              <span className="font-extrabold text-white">3</span> Calibrated Models
            </div>
            <div>
              <span className="font-extrabold text-teal-300">SHAP</span> Explainability
            </div>
            <div>
              <span className="font-extrabold text-cyan-300">EN · HI</span> Hinglish Support
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-400" />
            Educational AI prototype — always consult a qualified clinician.
          </div>
        </div>
      </section>

      {/* FULL-BLEED RIGHT OBSIDIAN AUTH PANEL */}
      <section className="relative flex flex-col justify-between border-t border-white/10 bg-[#050d16]/90 px-6 py-6 backdrop-blur-2xl sm:px-12 lg:overflow-y-auto lg:border-l lg:border-t-0 lg:px-10 lg:py-6 xl:px-14">
        {/* Luminous hairline left divider accent */}
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-px bg-gradient-to-b from-transparent via-teal-400/50 to-transparent lg:block" />
        {/* Soft corner glow inside right panel */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/12 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-teal-500/10 blur-[100px]" />

        {/* Centered Form Core */}
        <div className="relative z-10 mx-auto my-auto w-full max-w-[396px] animate-fade-up py-4">
          {notice && (
            <div className="mb-4 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5 text-xs font-medium text-teal-100">
              {notice}
            </div>
          )}

          {/* Segmented Mode Switcher */}
          <div className="inline-flex w-full rounded-xl border border-white/10 bg-black/35 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition sm:text-sm ${
                !isSignup
                  ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white shadow-sm ring-1 ring-teal-400/40"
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
              className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition sm:text-sm ${
                isSignup
                  ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white shadow-sm ring-1 ring-teal-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mt-6">
            <h2 className="text-[28px] font-extrabold tracking-tight text-white">
              {isSignup ? "Create your workspace" : "Welcome back"}
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
              {isSignup
                ? "Start analyzing lab reports and saving private clinical insights."
                : "Sign in to open the Report Analyzer, Risk Predictor & history."}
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
                    className="auth-input w-full rounded-xl border border-white/12 bg-black/35 py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-black/55 focus:ring-4 focus:ring-teal-400/15"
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
                  className="auth-input w-full rounded-xl border border-white/12 bg-black/35 py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-black/55 focus:ring-4 focus:ring-teal-400/15"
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
                  className="auth-input w-full rounded-xl border border-white/12 bg-black/35 py-3 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-black/55 focus:ring-4 focus:ring-teal-400/15"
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
                    className="auth-input w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-300">
                    Sex <span className="font-normal text-slate-500">(optional)</span>
                  </span>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2.5 text-sm text-white outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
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
              className="btn-shimmer relative mt-2 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_10px_30px_-6px_rgba(45,212,191,0.55)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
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
        </div>

        {/* Bottom Contact Card & Security Strip */}
        <div className="relative z-10 mx-auto w-full max-w-[440px] space-y-3 border-t border-white/10 pt-4">
          <div className="rounded-2xl border border-teal-400/20 bg-gradient-to-br from-white/[0.05] via-teal-500/[0.04] to-cyan-500/[0.04] px-4 py-3 shadow-[0_8px_28px_rgba(0,0,0,0.3)] backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-300">
                Contact &amp; Support
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400/80 shadow-[0_0_8px_#2dd4bf]" />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <a
                href="mailto:Sumitrajslm2018@gmail.com"
                className="group inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-teal-400/45 hover:bg-teal-500/10 hover:text-white"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-400/15 text-teal-300 transition group-hover:bg-teal-400/25">
                  <Mail className="h-3.5 w-3.5" />
                </span>
                <span className="break-all sm:break-normal">Sumitrajslm2018@gmail.com</span>
              </a>
              <a
                href="tel:+919523334322"
                className="group inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/45 hover:bg-cyan-500/10 hover:text-white"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-400/15 text-cyan-300 transition group-hover:bg-cyan-400/25">
                  <Phone className="h-3.5 w-3.5" />
                </span>
                <span>+91 95233 34322</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-teal-400" />
              Scrypt Salted Hash
            </span>
            <span className="text-slate-700">•</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-cyan-400" />
              Bearer JWT
            </span>
            <span className="text-slate-700">•</span>
            <span>Isolated User Data</span>
          </div>
        </div>
      </section>
    </div>
  );
}
