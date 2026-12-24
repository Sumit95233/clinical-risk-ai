import {
  Activity,
  ArrowRight,
  Droplets,
  Heart,
  MessageSquare,
  ShieldCheck,
  Sparkles,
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
    desc: "Renal screening across creatinine, hemoglobin, albumin, specific gravity, and history indicators.",
    icon: Activity,
    accent: "bg-teal-50 text-teal-600 border-teal-100",
  },
];

export default function Home({ metadata, onSelectDisease, onOpenChat }) {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
          <Sparkles className="h-3.5 w-3.5" />
          Explainable Clinical Risk Platform
        </div>
        <h1 className="mt-4 max-w-2xl text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Calibrated multi-disease risk scoring with SHAP explanations & AI
          lab report triage
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Enter patient vitals for instant Heart, Diabetes, or CKD risk scores
          backed by Platt-calibrated gradient boosted trees and per-patient SHAP
          impact charts—or upload a lab report in the AI chat assistant.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => onSelectDisease("heart")}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            Start Risk Assessment
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={onOpenChat}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <MessageSquare className="h-4 w-4 text-teal-600" />
            Try AI Report & Symptom Chat
          </button>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        {DISEASE_CARDS.map((card) => {
          const Icon = card.icon;
          const m = metadata?.[card.key]?.metrics?.calibrated;
          return (
            <button
              key={card.key}
              onClick={() => onSelectDisease(card.key)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-teal-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {card.model}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-teal-700">
                  {card.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-400">
                  {card.dataset}
                </p>
                <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                {m ? (
                  <span className="font-medium text-slate-600">
                    AUC{" "}
                    <strong className="text-slate-900">{m.roc_auc}</strong> ·
                    Brier{" "}
                    <strong className="text-slate-900">{m.brier_score}</strong>
                  </span>
                ) : (
                  <span className="text-slate-400">Connect API for metrics</span>
                )}
                <span className="inline-flex items-center gap-1 font-semibold text-teal-600">
                  Assess <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </section>

      <section className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Educational Prototype Notice:</strong> Risk scores are
          generated from public research datasets (note: the small UCI CKD
          dataset has near-separable features yielding 1.0 test AUC) and are not
          a medical diagnosis. Always consult a qualified healthcare
          professional. Avoid uploading unredacted personal medical records on
          free-tier demos.
        </p>
      </section>
    </div>
  );
}