import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Droplets,
  FileSearch,
  Globe2,
  Heart,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { getHistory, getReportHistory } from "../api/client";
import { useI18n } from "../context/useI18n";

const WAVE_BARS = [32, 68, 46, 94, 62, 86, 40, 90, 58, 76, 38, 82, 50, 72, 34, 64, 42];

const MINI_MARKERS = [
  { label: "HbA1c", width: "78%", color: "from-[#fb9276] to-amber-300" },
  { label: "KFT", width: "54%", color: "from-teal-300 to-cyan-300" },
  { label: "CBC", width: "42%", color: "from-sky-300 to-indigo-300" },
];

const DISEASE_CARDS = [
  {
    key: "heart",
    titleKey: "home.heartTitle",
    dataset: "UCI Heart · 302 unique rows",
    model: "XGBoost · Calibrated",
    descKey: "home.heartDesc",
    icon: Heart,
    accent: "border-[#fb9276]/30 bg-[#fb9276]/15 text-[#fed7c5]",
    glow: "bg-[#fb9276]/18",
    rim: "via-[#fda88a]/65",
    bar: "from-[#fb9276] to-rose-400",
    linkColor: "text-[#fed7c5]",
    hoverBorder: "hover:border-[#fda88a]/45 hover:shadow-[0_24px_60px_-20px_rgba(251,146,118,0.28)]",
  },
  {
    key: "diabetes",
    titleKey: "home.diabetesTitle",
    dataset: "Pima Indians · 768 rows",
    model: "LightGBM · Calibrated",
    descKey: "home.diabetesDesc",
    icon: Droplets,
    accent: "border-sky-400/30 bg-sky-500/15 text-sky-200",
    glow: "bg-sky-400/18",
    rim: "via-sky-300/65",
    bar: "from-sky-400 to-cyan-300",
    linkColor: "text-sky-300",
    hoverBorder: "hover:border-sky-300/45 hover:shadow-[0_24px_60px_-20px_rgba(56,189,248,0.28)]",
  },
  {
    key: "kidney",
    titleKey: "home.kidneyTitle",
    dataset: "UCI CKD · 400 rows",
    model: "XGBoost · Calibrated",
    descKey: "home.kidneyDesc",
    icon: Activity,
    accent: "border-teal-400/30 bg-teal-500/15 text-teal-200",
    glow: "bg-teal-400/18",
    rim: "via-teal-300/65",
    bar: "from-teal-300 to-emerald-300",
    linkColor: "text-teal-300",
    hoverBorder: "hover:border-teal-300/45 hover:shadow-[0_24px_60px_-20px_rgba(45,212,191,0.28)]",
  },
];

export default function Home({
  metadata,
  user,
  familyCount = 0,
  onSelectDisease,
  onOpenChat,
  onOpenVoice,
  onOpenFamily,
}) {
  const { t } = useI18n();
  const [stats, setStats] = useState({ reports: 0, predictions: 0, highFlags: 0 });

  useEffect(() => {
    let active = true;
    Promise.all([getReportHistory(50), getHistory("", 50)])
      .then(([reports, preds]) => {
        if (!active) return;
        setStats({
          reports: reports.length,
          predictions: preds.length,
          highFlags: preds.filter((p) => p.risk_tier === "High").length,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(" ")[0] || "Doctor";

  const quickActions = [
    {
      step: "01",
      icon: Mic,
      titleKey: "home.step1Title",
      descKey: "home.step1Desc",
      onClick: onOpenVoice,
      iconCls: "border-teal-300/30 bg-teal-400/15 text-teal-200",
      glowCls: "bg-teal-400/16",
      hoverCls: "hover:border-teal-300/45",
      arrowCls: "text-teal-300",
    },
    {
      step: "02",
      icon: FileSearch,
      titleKey: "home.step2Title",
      descKey: "home.step2Desc",
      onClick: onOpenChat,
      iconCls: "border-sky-300/30 bg-sky-400/15 text-sky-200",
      glowCls: "bg-sky-400/16",
      hoverCls: "hover:border-sky-300/45",
      arrowCls: "text-sky-300",
    },
    {
      step: "03",
      icon: Globe2,
      titleKey: "home.step3Title",
      descKey: "home.step3Desc",
      onClick: onOpenVoice,
      iconCls: "border-[#fda88a]/30 bg-[#fb9276]/15 text-[#fed7c5]",
      glowCls: "bg-[#fb9276]/16",
      hoverCls: "hover:border-[#fda88a]/45",
      arrowCls: "text-[#fed7c5]",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* BENTO COMMAND HERO — EDITORIAL WARMTH + LIVE INTERACTIVE TILES */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Left Main Editorial Hero Card */}
        <div className="dark-glass relative min-w-0 overflow-hidden rounded-3xl p-5 sm:rounded-[28px] sm:p-9 lg:col-span-7">
          <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#fed7c5]/60 to-transparent" />
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-teal-400/20 blur-[110px]" />
          <div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[#fb9276]/14 blur-[115px]" />

          <div className="relative flex h-full flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-xl">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#fb9276] opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#fb9276]" />
                </span>
                <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                <span>
                  {t("home.welcome")}, {firstName}
                </span>
              </div>

              <h1 className="mt-5 break-words text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl">
                {t("home.heroTitle1")}{" "}
                <span className="font-editorial block bg-gradient-to-r from-[#fed7c5] via-[#99f6e4] to-cyan-200 bg-clip-text text-[38px] font-normal italic leading-[1.04] tracking-normal text-transparent sm:text-[58px]">
                  {t("home.heroTitle2")}
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                {t("home.heroDesc")}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={onOpenVoice}
                  className="btn-shimmer relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#f8f4f0] via-[#b8f7ec] to-teal-300 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-[0_12px_32px_-8px_rgba(153,246,228,0.48)] transition hover:brightness-105"
                >
                  <Mic className="h-4 w-4" />
                  {t("home.ctaVoice")}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-bold text-white backdrop-blur transition hover:border-teal-300/45 hover:bg-white/[0.11]"
                >
                  <UploadCloud className="h-4 w-4 text-teal-300" />
                  {t("home.ctaReport")}
                </button>
                <button
                  onClick={() => onSelectDisease("heart")}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-black/25 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-[#fda88a]/40 hover:bg-white/[0.06]"
                >
                  <Activity className="h-4 w-4 text-[#fda88a]" />
                  {t("home.ctaPredict")}
                </button>
                {onOpenFamily && (
                  <button
                    onClick={onOpenFamily}
                    className="inline-flex items-center gap-2 rounded-xl border border-teal-400/25 bg-teal-500/[0.08] px-4 py-3 text-sm font-semibold text-teal-100 transition hover:border-teal-300/50 hover:bg-teal-500/15"
                  >
                    <Users className="h-4 w-4 text-teal-300" />
                    Family Vault{familyCount > 0 ? ` (${familyCount})` : ""}
                  </button>
                )}
              </div>
            </div>

            {/* Compact Live Activity Micro-Ribbon (replaces boring giant 0/0/0 boxes) */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-4 text-xs">
              <div className="inline-flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] text-teal-300">
                  <FileSearch className="h-3.5 w-3.5" />
                </span>
                <span className="font-extrabold text-white">{stats.reports}</span>
                <span className="text-slate-400">{t("home.statReports")}</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] text-sky-300">
                  <Activity className="h-3.5 w-3.5" />
                </span>
                <span className="font-extrabold text-sky-200">{stats.predictions}</span>
                <span className="text-slate-400">{t("home.statPreds")}</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] text-[#fda88a]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                </span>
                <span className="font-extrabold text-[#fed7c5]">{stats.highFlags}</span>
                <span className="text-slate-400">{t("home.statHigh")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive Command Bento Showcase */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {/* Top Big Interactive Voice Care Live Card */}
          <button
            type="button"
            onClick={onOpenVoice}
            className="dark-glass group relative flex flex-col justify-between overflow-hidden rounded-[26px] p-6 text-left transition duration-300 hover:-translate-y-0.5 hover:border-teal-300/45 hover:shadow-[0_28px_68px_-20px_rgba(45,212,191,0.3)] sm:col-span-2 lg:col-span-1"
          >
            {/* Atmospheric glass heart glow peeking cleanly in corner */}
            <img
              src="/hero-clinical.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-8 h-[135%] w-auto max-w-none select-none object-cover opacity-35 mix-blend-screen transition duration-500 group-hover:scale-105 group-hover:opacity-45"
              style={{
                maskImage: "radial-gradient(ellipse 68% 72% at 62% 48%, black 22%, transparent 82%)",
                WebkitMaskImage: "radial-gradient(ellipse 68% 72% at 62% 48%, black 22%, transparent 82%)",
              }}
            />
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/65 to-transparent" />

            <div className="relative flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-300 via-cyan-300 to-[#fda88a] text-slate-950 shadow-[0_0_32px_rgba(94,234,212,0.45)]">
                  <Mic className="h-5 w-5 stroke-[2.3]" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-teal-200/90">
                    45+ Languages · AI Voice
                  </p>
                  <p className="text-lg font-extrabold text-white">Voice Care Studio</p>
                </div>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition group-hover:border-teal-300/50 group-hover:bg-teal-400/20">
                <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </div>

            <div className="relative mt-6 flex min-w-0 items-center justify-between gap-3">
              <div className="flex h-10 min-w-0 items-center gap-1 overflow-hidden sm:gap-1.5">
                {WAVE_BARS.map((h, i) => (
                  <span
                    key={i}
                    className={`animate-wave-bar w-1 shrink-0 rounded-full bg-gradient-to-t from-teal-400 via-cyan-200 to-[#fda88a] sm:w-1.5 ${
                      i >= 12 ? "hidden sm:block" : ""
                    }`}
                    style={{
                      height: `${Math.max(10, Math.round(h * 0.4))}px`,
                      animationDelay: `${i * 0.07}s`,
                    }}
                  />
                ))}
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10px] font-bold text-teal-200 backdrop-blur sm:px-3">
                Tap to Speak
              </span>
            </div>
          </button>

          {/* Bottom Duo: Report Analyzer + Risk Radar */}
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:col-span-2 sm:gap-4 lg:col-span-1">
            <button
              type="button"
              onClick={onOpenChat}
              className="dark-glass group relative overflow-hidden rounded-2xl p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-sky-300/45 hover:shadow-[0_20px_50px_-18px_rgba(56,189,248,0.28)]"
            >
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-sky-400/20 blur-2xl" />
              <div className="relative flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/30 bg-sky-400/15 text-sky-200">
                  <UploadCloud className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-sky-300" />
              </div>
              <p className="relative mt-3 text-sm font-extrabold text-white">Report AI</p>
              <div className="relative mt-2.5 space-y-1.5">
                {MINI_MARKERS.map((m) => (
                  <div key={m.label} className="flex items-center gap-2 text-[9px] text-slate-400">
                    <span className="w-8 shrink-0 font-semibold">{m.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className={`h-full rounded-full bg-gradient-to-r ${m.color}`} style={{ width: m.width }} />
                    </div>
                  </div>
                ))}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectDisease("heart")}
              className="dark-glass group relative overflow-hidden rounded-2xl p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-[#fda88a]/45 hover:shadow-[0_20px_50px_-18px_rgba(251,146,118,0.28)]"
            >
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#fb9276]/20 blur-2xl" />
              <div className="relative flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#fda88a]/30 bg-[#fb9276]/15 text-[#fed7c5]">
                  <Heart className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-[#fed7c5]" />
              </div>
              <p className="relative mt-3 text-sm font-extrabold text-white">Risk Radar</p>
              <div className="relative mt-2.5 flex items-center gap-2">
                {[
                  { label: "H", color: "#fb9276", off: 30 },
                  { label: "D", color: "#38bdf8", off: 44 },
                  { label: "K", color: "#2dd4bf", off: 20 },
                ].map((r) => (
                  <div key={r.label} className="relative flex h-9 w-9 items-center justify-center">
                    <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3.5" />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke={r.color}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={88}
                        strokeDashoffset={r.off}
                      />
                    </svg>
                    <span className="absolute text-[9px] font-extrabold text-white">{r.label}</span>
                  </div>
                ))}
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Interactive 3-Step Workflow Row */}
      <section className="grid gap-4 md:grid-cols-3">
        {quickActions.map(({ step, icon: Icon, titleKey, descKey, onClick, iconCls, glowCls, hoverCls, arrowCls }) => (
          <button
            key={step}
            type="button"
            onClick={onClick}
            className={`dark-glass group relative overflow-hidden rounded-2xl p-5 text-left transition duration-300 hover:-translate-y-0.5 ${hoverCls}`}
          >
            <div className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full blur-2xl ${glowCls}`} />
            <div className="relative flex items-center justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${iconCls}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-extrabold tracking-widest text-slate-500 transition group-hover:text-slate-300">
                {step}
              </span>
            </div>
            <h2 className="relative mt-3.5 flex items-center justify-between gap-2 text-sm font-extrabold text-white">
              <span>{t(titleKey)}</span>
              <ArrowRight className={`h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 ${arrowCls}`} />
            </h2>
            <p className="relative mt-1 text-xs leading-relaxed text-slate-300">{t(descKey)}</p>
          </button>
        ))}
      </section>

      {/* Disease Model Cards with Signature Color Identities */}
      <section className="space-y-4 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              {t("home.modelsTitle")}
            </h2>
            <p className="text-xs text-slate-400">{t("home.modelsSub")}</p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold text-slate-300">
            SHAP Explainable AI · 3 Models
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {DISEASE_CARDS.map((card) => {
            const Icon = card.icon;
            const m = metadata?.[card.key]?.metrics?.calibrated;
            const aucPct = m?.roc_auc ? `${Math.round(Math.min(m.roc_auc, 1) * 100)}%` : "0%";
            return (
              <button
                key={card.key}
                onClick={() => onSelectDisease(card.key)}
                className={`dark-glass group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left transition duration-300 hover:-translate-y-1 ${card.hoverBorder}`}
              >
                <div className={`pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${card.rim}`} />
                <div className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full blur-3xl ${card.glow}`} />

                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.accent}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                      {card.model}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-white">
                    {t(card.titleKey)}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    {card.dataset}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                    {t(card.descKey)}
                  </p>
                </div>

                <div className="relative mt-5 border-t border-white/10 pt-3.5">
                  {m ? (
                    <>
                      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-slate-400">
                        <span>Model ROC-AUC</span>
                        <span className="text-white">{m.roc_auc}</span>
                      </div>
                      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className={`h-full rounded-full bg-gradient-to-r ${card.bar}`} style={{ width: aucPct }} />
                      </div>
                      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
                          <p className="text-[10px] text-slate-400">AUC</p>
                          <p className="text-xs font-extrabold text-white">{m.roc_auc}</p>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
                          <p className="text-[10px] text-slate-400">Brier</p>
                          <p className="text-xs font-extrabold text-white">{m.brier_score}</p>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
                          <p className="text-[10px] text-slate-400">Acc</p>
                          <p className={`text-xs font-extrabold ${card.linkColor}`}>
                            {(m.accuracy * 100).toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="mb-2 text-xs text-slate-400">Loading live metrics...</p>
                  )}
                  <span className={`inline-flex items-center gap-1 text-xs font-bold ${card.linkColor}`}>
                    {t("home.assessBtn")} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clinical Safety Notice */}
      <section className="flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-500/[0.08] p-4 text-xs leading-relaxed text-amber-100/90 backdrop-blur-xl">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p>
          <strong>{t("home.disclaimerTitle")}</strong> {t("home.disclaimerBody")}
        </p>
      </section>
    </div>
  );
}
