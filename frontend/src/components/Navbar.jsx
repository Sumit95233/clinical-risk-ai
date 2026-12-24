import { Activity, Home, MessageSquare, History, Stethoscope } from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Overview", icon: Home },
  { id: "predict", label: "Risk Predict", icon: Activity },
  { id: "chat", label: "AI Chat & Report", icon: MessageSquare },
  { id: "history", label: "History", icon: History },
];

export default function Navbar({ activeTab, onNavigate, apiStatus }) {
  const statusColor =
    apiStatus === "ok"
      ? "bg-emerald-500"
      : apiStatus === "error"
      ? "bg-rose-500"
      : "bg-amber-400";

  const statusText =
    apiStatus === "ok"
      ? "API Connected"
      : apiStatus === "error"
      ? "API Offline"
      : "Checking API...";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          onClick={() => onNavigate("home")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Stethoscope className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">
              Clinical Risk AI
            </p>
            <p className="text-[11px] text-slate-500">
              Explainable ML · SHAP · Gemini
            </p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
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

        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 md:flex">
          <span className={`h-2 w-2 rounded-full ${statusColor}`} />
          <span>{statusText}</span>
        </div>
      </div>
    </header>
  );
}