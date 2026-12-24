import {
  Activity,
  FileSearch,
  History,
  Home,
  LogIn,
  LogOut,
  Stethoscope,
  UserCircle2,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Overview", icon: Home },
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
  onOpenAuth,
  onOpenProfile,
  onLogout,
}) {
  const statusColor =
    apiStatus === "ok"
      ? "bg-emerald-500"
      : apiStatus === "error"
      ? "bg-rose-500"
      : "bg-amber-400";

  const statusText =
    apiStatus === "ok"
      ? "API Live"
      : apiStatus === "error"
      ? "API Offline"
      : "Checking...";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          onClick={() => onNavigate("home")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-sm shadow-teal-600/20">
            <Stethoscope className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold leading-tight tracking-tight text-slate-900">
              Clinical Risk AI
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              Explainable ML · Lab Report AI
            </p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/70 bg-slate-100/90 p-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-white text-teal-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 lg:flex">
            <span className={`h-2 w-2 rounded-full ${statusColor}`} />
            <span>{statusText}</span>
          </div>

          {user ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={onOpenProfile}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50/50"
                title="Open Profile"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-600 text-[11px] font-bold text-white">
                  {getInitials(user.name)}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {user.name}
                </span>
              </button>
              <button
                onClick={onLogout}
                title="Sign Out"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuth("login")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth("signup")}
                className="hidden items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:inline-flex"
              >
                <UserCircle2 className="h-3.5 w-3.5" />
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
