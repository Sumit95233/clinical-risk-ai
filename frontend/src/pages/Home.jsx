import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Droplets,
  FileSearch,
  Globe2,
  Heart,
  Mic,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { getHistory, getReportHistory } from "../api/client";
import { useI18n } from "../context/useI18n";

const DISEASE_CARDS = [
  {
    key: "heart",
    titleKey: "home.heartTitle",
    dataset: "UCI Heart · 302 unique rows",
    model: "XGBoost (Calibrated)",
    descKey: "home.heartDesc",
    icon: Heart,
    accent: "bg-rose-500/15 text-rose-300 border-rose-400/30",
  },
  {
    key: "diabetes",
    titleKey: "home.diabetesTitle",
    dataset: "Pima Indians · 768 rows",
    model: "LightGBM (Calibrated)",
    descKey: "home.diabetesDesc",
    icon: Droplets,
    accent: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  },
  {
    key: "kidney",
    titleKey: "home.kidneyTitle",
    dataset: "UCI CKD · 400 rows",
    model: "XGBoost (Calibrated)",
    descKey: "home.kidneyDesc",
    icon: Activity,
    accent: "bg-teal-500/15 text-teal-300 border-teal-400/30",
  },
];

const WORKFLOW_STEPS = [
  { step: "01", icon: Mic, titleKey: "home.step1Title", descKey: "home.step1Desc" },
  { step: "02", icon: FileSearch, titleKey: "home.step2Title", descKey: "home.step2Desc" },
  { step: "03", icon: Globe2, titleKey: "home.step3Title", descKey: "home.step3Desc" },
];

export default function Home({
  metadata,
  user,
  onSelectDisease,
  onOpenChat,
  onOpenVoice,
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

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Dark Premium Hero Banner */}
      <section className="dark-glass relative overflow-hidden rounded-[28px] p-7 sm:p-10">
        {/* Specular top edge highlight */}
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/60 to-transparent" />
        {/* Soft atmospheric frosted-glass heart echo linking seamlessly from login */}
        <img
          src="/hero-clinical.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 hidden h-[135%] w-auto max-w-none select-none object-cover opacity-30 mix-blend-screen lg:block"
          style={{
            maskImage: "radial-gradient(ellipse 68% 72% at 62% 50%, black 22%, transparent 82%)",
            WebkitMaskImage: "radial-gradient(ellipse 68% 72% at 62% 50%, black 22%, transparent 82%)",
          }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-400/20 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#fb9276]/12 blur-[115px]" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-200">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              {t("home.welcome")}, {user?.name?.split(" ")[0] || "Doctor"}
            </div>

            <h1 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-[-0.025em] text-white sm:text-5xl">
              {t("home.heroTitle1")}{" "}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-200 to-emerald-300 bg-clip-text text-transparent">
                {t("home.heroTitle2")}
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {t("home.heroDesc")}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={onOpenVoice}
                className="btn-shimmer relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-[0_10px_30px_-6px_rgba(45,212,191,0.5)] transition hover:brightness-110"
              >
                <Mic className="h-4 w-4" />
                {t("home.ctaVoice")}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={onOpenChat}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:border-teal-400/40 hover:bg-white/[0.1]"
              >
                <UploadCloud className="h-4 w-4 text-teal-300" />
                {t("home.ctaReport")}
              </button>
              <button
                onClick={() => onSelectDisease("heart")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-transparent px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
              >
                <Activity className="h-4 w-4 text-cyan-300" />
                {t("home.ctaPredict")}
              </button>
            </div>
          </div>

          {/* Live Personal Health Stats */}
          <div className="grid grid-cols-3 gap-3 lg:col-span-4 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
              <p className="text-[11px] font-medium text-slate-400">{t("home.statReports")}</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{stats.reports}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
              <p className="text-[11px] font-medium text-slate-400">{t("home.statPreds")}</p>
              <p className="mt-1 text-2xl font-extrabold text-teal-300">{stats.predictions}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
              <p className="text-[11px] font-medium text-slate-400">{t("home.statHigh")}</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-300">{stats.highFlags}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className="grid gap-4 md:grid-cols-3">
        {WORKFLOW_STEPS.map(({ step, icon: Icon, titleKey, descKey }) => (
          <div key={step} className="dark-glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-400/25 bg-teal-500/15 text-teal-300">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-extrabold tracking-widest text-slate-500">
                {step}
              </span>
            </div>
            <h2 className="mt-3 text-sm font-extrabold text-white">{t(titleKey)}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{t(descKey)}</p>
          </div>
        ))}
      </section>

      {/* Disease Model Cards */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-white">
            {t("home.modelsTitle")}
          </h2>
          <p className="text-xs text-slate-400">{t("home.modelsSub")}</p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {DISEASE_CARDS.map((card) => {
            const Icon = card.icon;
            const m = metadata?.[card.key]?.metrics?.calibrated;
            return (
              <button
                key={card.key}
                onClick={() => onSelectDisease(card.key)}
                className="dark-glass dark-glass-hover group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                      {card.model}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white group-hover:text-teal-200">
                    {t(card.titleKey)}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-400">
                    {card.dataset}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {t(card.descKey)}
                  </p>
                </div>

                <div className="mt-5 border-t border-white/10 pt-3">
                  {m ? (
                    <div className="mb-2.5 grid grid-cols-3 gap-2 text-center">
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
                        <p className="text-xs font-extrabold text-teal-300">
                          {(m.accuracy * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mb-2 text-xs text-slate-400">Connect API for live metrics</p>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-300">
                    {t("home.assessBtn")} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clinical Safety Notice */}
      <section className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p>
          <strong>{t("home.disclaimerTitle")}</strong> {t("home.disclaimerBody")}
        </p>
      </section>
    </div>
  );
}
