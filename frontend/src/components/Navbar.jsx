import {
  Activity,
  FileSearch,
  History,
  Home,
  LogOut,
  Mic,
  Stethoscope,
  Users,
} from "lucide-react";
import { useI18n } from "../context/useI18n";
import LanguagePicker from "./LanguagePicker";

const NAV_ITEMS = [
  { id: "home", labelKey: "nav.overview", mobileLabel: "Home", icon: Home },
  { id: "voice", labelKey: "nav.voice", mobileLabel: "Voice", icon: Mic, highlight: true },
  { id: "chat", labelKey: "nav.reports", mobileLabel: "Reports", icon: FileSearch },
  { id: "predict", labelKey: "nav.predict", mobileLabel: "Predict", icon: Activity },
  { id: "family", labelKey: "nav.family", mobileLabel: "Family", icon: Users },
  { id: "history", labelKey: "nav.history", mobileLabel: "History", icon: History },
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
  user,
  language,
  onLanguageChange,
  onOpenProfile,
  onLogout,
}) {
  const { t } = useI18n();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#040d16]/85 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <button
            onClick={() => onNavigate("home")}
            className="flex min-w-0 shrink items-center gap-2 text-left sm:gap-2.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(45,212,191,0.35)] sm:h-9 sm:w-9">
              <Stethoscope className="h-4 w-4 stroke-[2.3] sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-extrabold leading-tight tracking-tight text-white sm:text-sm">
                Clinical Risk AI
              </p>
              <p className="hidden truncate text-[10px] font-medium text-teal-200/70 sm:block">
                {t("brand.tagline")}
              </p>
            </div>
          </button>

          {/* Desktop Horizontal Navigation Pill Bar */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-black/35 p-1 lg:flex">
            {NAV_ITEMS.map(({ id, labelKey, icon: Icon, highlight }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => onNavigate(id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white ring-1 ring-teal-400/40"
                      : highlight
                      ? "text-teal-300 hover:bg-teal-500/15 hover:text-teal-200"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t(labelKey)}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Right Controls (fits cleanly on 360px phones) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguagePicker value={language} onChange={onLanguageChange} />

            {user && (
              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  onClick={onOpenProfile}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-1.5 py-1.5 text-xs font-semibold text-white transition hover:border-teal-400/40 hover:bg-white/[0.09] sm:gap-2 sm:px-2.5"
                  title={t("prof.title")}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-cyan-400 text-[10px] font-extrabold text-slate-950 sm:text-[11px]">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden max-w-[100px] truncate md:inline">
                    {user.name}
                  </span>
                </button>
                <button
                  onClick={onLogout}
                  title={t("nav.signOut")}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-300 sm:h-9 sm:w-9"
                >
                  <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Native Mobile / Tablet Bottom Dock Navigation (no stacked header overlap!) */}
      <nav
        aria-label="Primary navigation"
        className="mobile-bottom-nav safe-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#030b13]/92 px-1 pt-1.5 backdrop-blur-2xl lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-6 gap-0.5">
          {NAV_ITEMS.map(({ id, labelKey, mobileLabel, icon: Icon, highlight }) => {
            const active = activeTab === id;
            const rawLabel = t(labelKey);
            const shortLabel = rawLabel && rawLabel.length <= 10 ? rawLabel : mobileLabel;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition ${
                  active
                    ? "bg-gradient-to-b from-teal-500/25 to-cyan-500/10 text-teal-200 ring-1 ring-teal-400/35"
                    : highlight
                    ? "text-teal-300/90 hover:text-teal-200"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "stroke-[2.4]" : "stroke-[2]"}`} />
                <span className="max-w-full truncate text-[9px] font-bold leading-tight">
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
