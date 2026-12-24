import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Eye,
  EyeOff,
  FileSearch,
  Loader2,
  Lock,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { loginUser, registerUser } from "../api/client";

function getPasswordStrength(pw = "") {
  if (!pw) return { score: 0, label: "", color: "bg-slate-200" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-cyan-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-500" };
}

const HIGHLIGHTS = [
  {
    icon: FileSearch,
    title: "Instant Lab Report Analysis",
    desc: "Upload PDF or photo lab reports to extract abnormal biomarkers and possible conditions.",
  },
  {
    icon: Activity,
    title: "Calibrated ML + SHAP Explanations",
    desc: "Platt-calibrated Heart, Diabetes & Kidney models with per-patient feature attribution charts.",
  },
  {
    icon: Pill,
    title: "Precautions & Safe Medication Guidance",
    desc: "Actionable care steps, OTC supportive options, Rx classes to discuss, and urgent red flags.",
  },
  {
    icon: Lock,
    title: "Private Per-User History",
    desc: "Your saved assessments and analyzed reports remain isolated to your authenticated account.",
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
    <div className="mx-auto max-w-5xl animate-fade-up py-4 sm:py-8">
      <div className="grid overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-200/50 lg:grid-cols-12">
        {/* Left Brand & Clinical Value Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-7 text-white sm:p-9 lg:col-span-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-60 w-60 rounded-full bg-cyan-500/15 blur-3xl" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              Clinical Intelligence Suite
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500 text-white shadow-lg shadow-teal-500/30">
                <Stethoscope className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">Clinical Risk AI</h1>
                <p className="text-xs text-teal-200/80">
                  Explainable ML · SHAP · Multimodal Lab AI
                </p>
              </div>
            </div>

            <h2 className="mt-6 text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
              Understand lab reports & clinical risks in seconds.
            </h2>

            <div className="mt-7 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-teal-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="text-xs leading-relaxed text-slate-300">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-8 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-[11px] leading-relaxed text-slate-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
            <span>
              Educational clinical decision-support prototype. Always confirm
              diagnoses and medications with a qualified doctor or pharmacist.
            </span>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6">
          {notice && (
            <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800">
              {notice}
            </div>
          )}

          <div className="inline-flex w-full rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                !isSignup
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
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
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                isSignup
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mt-6">
            <h3 className="text-xl font-bold text-slate-900">
              {isSignup ? "Create your patient workspace" : "Welcome back"}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {isSignup
                ? "Save lab report analyses, risk assessments, and SHAP histories securely."
                : "Sign in to access the Report Analyzer, Risk Predictor, and your private history."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {isSignup && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Full Name
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                />
              </label>
            )}

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isSignup ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? "Minimum 8 characters" : "Enter your password"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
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
                          strength.score >= step ? strength.color : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {strength.label}
                  </span>
                </div>
              )}
            </label>

            {isSignup && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Age <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 32"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Sex <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </label>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isSignup ? "Creating account..." : "Signing in..."}
                </>
              ) : isSignup ? (
                "Create Account & Continue"
              ) : (
                "Sign In to Workspace"
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            {isSignup ? "Already have an account? " : "New to Clinical Risk AI? "}
            <button
              type="button"
              onClick={() => {
                setMode(isSignup ? "login" : "signup");
                setError("");
              }}
              className="font-semibold text-teal-700 hover:underline"
            >
              {isSignup ? "Sign in" : "Create a free account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
