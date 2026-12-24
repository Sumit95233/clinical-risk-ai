import {
  Activity,
  FileSearch,
  Globe2,
  History,
  Home,
  LogOut,
  Mic,
  Stethoscope,
} from "lucide-react";
import { LANGUAGES } from "../data/languages";

const NAV_ITEMS = [
  { id: "home", label: "Overview", icon: Home },
  { id: "voice", label: "Voice Care", icon: Mic, highlight: true },
  { id: "chat", label: "Report Analyzer", icon: FileSearch },
  { id: "predict", label: "Risk Predict", icon: Activity },
  { id: "history", label: "History", icon: History },
];

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

export default function Navbar({
  activeTab,
  onNavigate,
  apiStatus,
  user,
  language,
  onLanguageChange,
  onOpenProfile,
  onLogout,
}) {
  const statusDot =
    apiStatus === "ok"
      ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
      : apiStatus === "error"
      ? "bg-rose-400 shadow-[0_0_8px_#fb7185]"
      : "bg-amber-400";

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#040d16]/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          onClick={() => onNavigate("home")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(45,212,191,0.35)]">
            <Stethoscope className="h-5 w-5 stroke-[2.3]" />
          </span>
          <div>
            <p className="text-sm font-extrabold leading-tight tracking-tight text-white">
              Clinical Risk AI
            </p>
            <p className="text-[10px] font-medium text-teal-200/70">
              Voice · Lab AI · SHAP
            </p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-black/35 p-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon, highlight }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white ring-1 ring-teal-400/40"
                    : highlight
                    ? "text-teal-300 hover:bg-teal-500/15 hover:text-teal-200"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Global Language Switcher */}
          <label className="relative hidden items-center rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[11px] font-semibold text-slate-200 sm:flex">
            <Globe2 className="mr-1.5 h-3.5 w-3.5 text-teal-300" />
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              aria-label="Select language"
              className="bg-transparent pr-1 text-[11px] font-bold text-white outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-slate-900 text-white">
                  {l.nativeName} ({l.short})
                </option>
              ))}
            </select>
          </label>

          <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-slate-300 xl:flex">
            <span className={`h-2 w-2 rounded-full ${statusDot}`} />
            <span>{apiStatus === "ok" ? "Live" : apiStatus === "error" ? "Offline" : "..."}</span>
          </div>

          {user && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={onOpenProfile}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:border-teal-400/40 hover:bg-white/[0.09]"
                title="Open Profile"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-cyan-400 text-[11px] font-extrabold text-slate-950">
                  {getInitials(user.name)}
                </span>
                <span className="hidden max-w-[100px] truncate md:inline">
                  {user.name}
                </span>
              </button>
              <button
                onClick={onLogout}
                title="Sign Out"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
