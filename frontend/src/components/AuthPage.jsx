import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  FileSearch,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
} from "lucide-react";
import { loginUser, registerUser } from "../api/client";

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

const HIGHLIGHTS = [
  {
    icon: FileSearch,
    title: "Instant Lab Report Analysis",
    desc: "Upload PDF or photo lab reports to flag abnormal biomarkers and possible conditions.",
  },
  {
    icon: Activity,
    title: "Calibrated ML + SHAP Explanations",
    desc: "Platt-calibrated Heart, Diabetes & Kidney models with per-patient impact charts.",
  },
  {
    icon: Pill,
    title: "Precautions & Safe Medication Guidance",
    desc: "Actionable care steps, OTC supportive options, Rx classes to discuss, and red flags.",
  },
  {
    icon: Lock,
    title: "Private Per-User History",
    desc: "Saved assessments and analyzed reports stay isolated to your authenticated account.",
  },
];

export default function AuthPage({ initialMode = "login", notice = "", onSuccess }) {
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
    <div className="mx-auto w-full max-w-5xl animate-fade-up">
      <div className="relative grid overflow-hidden rounded-[28px] border border-white/12 bg-slate-950/60 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.8)] ring-1 ring-white/5 backdrop-blur-2xl lg:grid-cols-12">
        {/* Delicate top specular edge */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/50 to-transparent" />

        {/* Left Brand & Clinical Value Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-teal-950/80 via-slate-950/70 to-cyan-950/50 p-6 text-white sm:p-8 lg:col-span-6">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold text-teal-200">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              Clinical Intelligence Suite
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950 shadow-lg shadow-teal-500/30">
                <Stethoscope className="h-6 w-6 stroke-[2.3]" />
              </span>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-white">
                  Clinical Risk AI
                </h1>
                <p className="text-[11px] font-medium text-teal-200/80">
                  Explainable ML · SHAP · Multimodal Lab AI
                </p>
              </div>
            </div>

            <h2 className="mt-5 text-2xl font-extrabold leading-snug tracking-tight sm:text-[28px]">
              Understand lab reports &{" "}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-200 to-emerald-300 bg-clip-text text-transparent">
                clinical risks in seconds.
              </span>
            </h2>

            {/* Compact Model Metrics Strip */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center backdrop-blur">
                <p className="text-sm font-extrabold text-teal-300">3 Models</p>
                <p className="text-[10px] text-slate-400">Heart · Sugar · CKD</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center backdrop-blur">
                <p className="text-sm font-extrabold text-cyan-300">SHAP</p>
                <p className="text-[10px] text-slate-400">Explainable AI</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center backdrop-blur">
                <p className="text-sm font-extrabold text-emerald-300">PDF / Img</p>
                <p className="text-[10px] text-slate-400">Report OCR</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 transition hover:border-teal-400/20 hover:bg-white/[0.045]"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-400/20 bg-teal-400/10 text-teal-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white sm:text-[13px]">{title}</p>
                    <p className="text-[11px] leading-relaxed text-slate-300/85">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-5 flex items-start gap-2.5 rounded-xl border border-white/10 bg-slate-950/50 p-3 text-[11px] leading-relaxed text-slate-300/90">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
            <span>
              Educational clinical decision-support prototype. Always confirm
              diagnoses and medications with a qualified doctor or pharmacist.
            </span>
          </div>
        </div>

        {/* Right Frosted Dark Form Panel */}
        <div className="relative flex flex-col justify-center border-t border-white/10 bg-slate-900/65 p-6 sm:p-8 lg:col-span-6 lg:border-l lg:border-t-0">
          {notice && (
            <div className="mb-4 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5 text-xs font-medium text-teal-100">
              {notice}
            </div>
          )}

          {/* Segmented Mode Switcher */}
          <div className="inline-flex w-full rounded-xl border border-white/10 bg-slate-950/70 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
                !isSignup
                  ? "bg-gradient-to-r from-teal-500/25 to-cyan-500/20 text-white shadow-sm ring-1 ring-teal-400/35"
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
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
                isSignup
                  ? "bg-gradient-to-r from-teal-500/25 to-cyan-500/20 text-white shadow-sm ring-1 ring-teal-400/35"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mt-5">
            <h3 className="text-2xl font-extrabold tracking-tight text-white">
              {isSignup ? "Create your workspace" : "Welcome back"}
            </h3>
            <p className="mt-1 text-xs text-slate-400 sm:text-[13px]">
              {isSignup
                ? "Save lab report analyses, calibrated risk scores & SHAP histories securely."
                : "Sign in to access the Report Analyzer, Risk Predictor & private history."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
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
                    className="auth-input w-full rounded-xl border border-white/10 bg-slate-950/65 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-slate-950/90 focus:ring-4 focus:ring-teal-400/15"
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
                  className="auth-input w-full rounded-xl border border-white/10 bg-slate-950/65 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-slate-950/90 focus:ring-4 focus:ring-teal-400/15"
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
                  className="auth-input w-full rounded-xl border border-white/10 bg-slate-950/65 py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:bg-slate-950/90 focus:ring-4 focus:ring-teal-400/15"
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
                    className="auth-input w-full rounded-xl border border-white/10 bg-slate-950/65 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-300">
                    Sex <span className="font-normal text-slate-500">(optional)</span>
                  </span>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2 text-sm text-white outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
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
              className="group mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:from-teal-400 hover:to-cyan-400 hover:shadow-teal-400/35 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isSignup ? "Creating account..." : "Signing in..."}
                </>
              ) : (
                <>
                  {isSignup ? "Create Account & Continue" : "Sign In to Workspace"}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-400">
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

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-4 text-[10px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-teal-400" />
              Scrypt Salted Hash
            </span>
            <span className="text-slate-600">•</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-cyan-400" />
              Bearer JWT Session
            </span>
            <span className="text-slate-600">•</span>
            <span>Per-User Private Data</span>
          </div>
        </div>
      </div>
    </div>
  );
}
