import {
  Activity,
  ArrowRight,
  Droplets,
  FileSearch,
  Heart,
  Pill,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";

const DISEASE_CARDS = [
  {
    key: "heart",
    title: "Heart Disease",
    dataset: "UCI Heart · 302 unique rows",
    model: "XGBoost (Calibrated)",
    desc: "Cardiovascular risk using chest pain type, cholesterol, BP, ST depression, vessels, and thalassemia.",
    icon: Heart,
    accent: "bg-rose-50 text-rose-600 border-rose-100",
  },
  {
    key: "diabetes",
    title: "Diabetes",
    dataset: "Pima Indians · 768 rows",
    model: "LightGBM (Calibrated)",
    desc: "Type 2 diabetes probability with zero-as-missing clinical imputation on glucose, BMI, BP, and insulin.",
    icon: Droplets,
    accent: "bg-sky-50 text-sky-600 border-sky-100",
  },
  {
    key: "kidney",
    title: "Chronic Kidney Disease",
    dataset: "UCI CKD · 400 rows",
    model: "XGBoost (Calibrated)",
    desc: "Renal screening across creatinine, hemoglobin, albumin, specific gravity, and clinical history markers.",
    icon: Activity,
    accent: "bg-teal-50 text-teal-600 border-teal-100",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: UploadCloud,
    title: "Upload Report or Vitals",
    desc: "Drop any PDF/photo lab report (CBC, KFT, Lipid, HbA1c) or describe symptoms in English, Hindi, or Hinglish.",
  },
  {
    step: "02",
    icon: FileSearch,
    title: "Biomarker + ML Analysis",
    desc: "Abnormal labs are flagged against reference ranges while calibrated ML + SHAP models run automatically.",
  },
  {
    step: "03",
    icon: Pill,
    title: "Conditions, Care & Guidance",
    desc: "See possible conditions, precautions, diet tips, safe OTC/Rx-class medication guidance, and urgent red flags.",
  },
];

export default function Home({ metadata, user, onSelectDisease, onOpenChat, onOpenAuth }) {
  return (
    <div className="space-y-8 animate-fade-up">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-7 text-white shadow-xl shadow-slate-200/60 sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-teal-100">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            {user ? `Welcome back, ${user.name.split(" ")[0]}` : "Explainable Clinical Risk Platform"}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Upload any lab report.{" "}
            <span className="bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">
              Know the risks, precautions & next steps.
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Industry-grade clinical triage combining multimodal lab report extraction,
            Platt-calibrated Heart / Diabetes / CKD ML models, per-patient SHAP charts,
            and structured medication & precaution guidance.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              onClick={onOpenChat}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-teal-500/25 transition hover:bg-teal-400"
            >
              <UploadCloud className="h-4 w-4" />
              Analyze Lab Report
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onSelectDisease("heart")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <Activity className="h-4 w-4 text-teal-300" />
              Run ML Risk Predict
            </button>
            {!user && (
              <button
                onClick={() => onOpenAuth("signup")}
                className="inline-flex items-center gap-2 rounded-xl border border-teal-400/40 px-4 py-3 text-sm font-semibold text-teal-200 transition hover:bg-teal-500/20"
              >
                Create Free Account
              </button>
            )}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:grid-cols-4">
            <div>
              <p className="text-xl font-extrabold text-white">3 Models</p>
              <p className="text-[11px] text-slate-300">Heart · Diabetes · CKD</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">SHAP</p>
              <p className="text-[11px] text-slate-300">Per-patient explainability</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">PDF / Photo</p>
              <p className="text-[11px] text-slate-300">Multimodal report OCR</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">Private</p>
              <p className="text-[11px] text-slate-300">Authenticated user history</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className="grid gap-4 md:grid-cols-3">
        {WORKFLOW_STEPS.map(({ step, icon: Icon, title, desc }) => (
          <div
            key={step}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-extrabold tracking-widest text-slate-300">
                {step}
              </span>
            </div>
            <h2 className="mt-3 text-sm font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
          </div>
        ))}
      </section>

      {/* Disease Model Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
              Calibrated Disease Screening Models
            </h2>
            <p className="text-xs text-slate-500">
              Select a model to enter patient vitals and view live SHAP risk drivers.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {DISEASE_CARDS.map((card) => {
            const Icon = card.icon;
            const m = metadata?.[card.key]?.metrics?.calibrated;
            return (
              <button
                key={card.key}
                onClick={() => onSelectDisease(card.key)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {card.model}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-teal-700">
                    {card.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-400">
                    {card.dataset}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3">
                  {m ? (
                    <div className="mb-2.5 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                        <p className="text-[10px] text-slate-400">AUC</p>
                        <p className="text-xs font-extrabold text-slate-900">{m.roc_auc}</p>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                        <p className="text-[10px] text-slate-400">Brier</p>
                        <p className="text-xs font-extrabold text-slate-900">{m.brier_score}</p>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                        <p className="text-[10px] text-slate-400">Acc</p>
                        <p className="text-xs font-extrabold text-slate-900">
                          {(m.accuracy * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mb-2 text-xs text-slate-400">Connect API for live metrics</p>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-600">
                    Assess patient <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clinical Notice */}
      <section className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Educational Prototype Notice:</strong> Risk scores and report insights
          are generated from public research datasets (note: the small UCI CKD dataset has
          near-separable features yielding 1.0 test AUC) and are <strong>not</strong> a
          confirmed medical diagnosis or prescription. Always consult a qualified doctor
          or pharmacist before taking any medication.
        </p>
      </section>
    </div>
  );
}
