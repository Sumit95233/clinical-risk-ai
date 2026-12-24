import { useEffect, useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  FileSearch,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  deleteHistory,
  deleteReportHistory,
  getHistory,
  getReportHistory,
} from "../api/client";
import ClinicalReportCard from "../components/ClinicalReportCard";
import ShapChart from "../components/ShapChart";
import { useI18n } from "../context/useI18n";

const FILTERS = [
  { key: "", labelKey: "hist.all" },
  { key: "heart", labelKey: "home.heartTitle" },
  { key: "diabetes", labelKey: "home.diabetesTitle" },
  { key: "kidney", labelKey: "home.kidneyTitle" },
];

const URGENCY_BADGE = {
  emergency: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  urgent: "border-orange-400/40 bg-orange-500/15 text-orange-200",
  soon: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  routine: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
};

export default function History({ language = "hinglish" }) {
  const { t } = useI18n();
  const [section, setSection] = useState("reports");
  const [predItems, setPredItems] = useState([]);
  const [reportItems, setReportItems] = useState([]);
  const [filter, setFilter] = useState("");
  const [expandedPredId, setExpandedPredId] = useState(null);
  const [expandedReportId, setExpandedReportId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refreshAll(disease = filter) {
    setLoading(true);
    setError("");
    try {
      const [preds, reports] = await Promise.all([
        getHistory(disease, 50),
        getReportHistory(30),
      ]);
      setPredItems(preds);
      setReportItems(reports);
    } catch {
      setError("Could not load history from the API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([getHistory(filter, 50), getReportHistory(30)])
      .then(([preds, reports]) => {
        if (!active) return;
        setPredItems(preds);
        setReportItems(reports);
        setError("");
      })
      .catch(() => {
        if (active) setError("Could not load history from the API.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  async function handleDeletePred(id) {
    try {
      await deleteHistory(id);
      setPredItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Failed to delete prediction record.");
    }
  }

  async function handleDeleteReport(id) {
    try {
      await deleteReportHistory(id);
      setReportItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Failed to delete report analysis.");
    }
  }

  const highCount = predItems.filter((i) => i.risk_tier === "High").length;
  const avgRisk = predItems.length
    ? ((predItems.reduce((acc, i) => acc + i.risk_score, 0) / predItems.length) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-5 animate-fade-up">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="dark-glass rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">{t("hist.statReports")}</p>
          <p className="mt-1 text-2xl font-extrabold text-white">{reportItems.length}</p>
        </div>
        <div className="dark-glass rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">{t("hist.statPreds")}</p>
          <p className="mt-1 text-2xl font-extrabold text-white">{predItems.length}</p>
        </div>
        <div className="dark-glass rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">{t("hist.statAvg")}</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-300">{avgRisk}%</p>
        </div>
        <div className="dark-glass rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">{t("hist.statHigh")}</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-300">{highCount}</p>
        </div>
      </div>

      {/* Section Switcher + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-white/10 bg-black/35 p-1">
          <button
            onClick={() => setSection("reports")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition sm:text-sm ${
              section === "reports"
                ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white ring-1 ring-teal-400/40"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileSearch className="h-4 w-4" />
            {t("hist.tabReports")} ({reportItems.length})
          </button>
          <button
            onClick={() => setSection("predictions")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition sm:text-sm ${
              section === "predictions"
                ? "bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white ring-1 ring-teal-400/40"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Activity className="h-4 w-4" />
            {t("hist.tabPreds")} ({predItems.length})
          </button>
        </div>

        <button
          onClick={() => refreshAll(filter)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("hist.refresh")}
        </button>
      </div>

      {section === "predictions" && (
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key || "all"}
              onClick={() => {
                if (f.key !== filter) {
                  setLoading(true);
                  setFilter(f.key);
                }
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                filter === f.key
                  ? "border-teal-400/50 bg-teal-500/25 text-white"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
              }`}
            >
              {t(f.labelKey)}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </p>
      )}

      {loading ? (
        <div className="dark-glass flex items-center justify-center gap-2 rounded-2xl py-14 text-sm text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-teal-300" />
          {t("hist.loading")}
        </div>
      ) : section === "reports" ? (
        !reportItems.length ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 py-14 text-center text-sm text-slate-400">
            {t("hist.emptyReports")}
          </div>
        ) : (
          <div className="space-y-3">
            {reportItems.map((item) => {
              const open = expandedReportId === item.id;
              const badge = URGENCY_BADGE[item.urgency_level] || URGENCY_BADGE.routine;
              return (
                <div key={item.id} className="dark-glass overflow-hidden rounded-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <button
                      onClick={() => setExpandedReportId(open ? null : item.id)}
                      className="flex flex-1 flex-wrap items-center gap-3 text-left"
                    >
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badge}`}
                      >
                        {item.urgency_level}
                      </span>
                      <span className="text-sm font-bold text-white">
                        {item.headline || "Lab Report Analysis"}
                      </span>
                      {item.file_name && (
                        <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                          {item.file_name}
                        </span>
                      )}
                      <span className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400">
                        {new Date(item.created_at).toLocaleString()}
                        {open ? (
                          <ChevronUp className="h-4 w-4 text-teal-300" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </span>
                    </button>

                    <button
                      onClick={() => handleDeleteReport(item.id)}
                      title="Delete report"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {open && (
                    <div className="border-t border-white/10 bg-black/20 p-4">
                      <ClinicalReportCard
                        language={language}
                        data={{
                          file_name: item.file_name,
                          model_used: item.model_used,
                          extracted_symptoms: item.extracted_symptoms,
                          report_findings: item.report_findings,
                          clinical_report: item.clinical_report,
                          ml_assessments: item.ml_assessments,
                          reply: item.reply,
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : !predItems.length ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 py-14 text-center text-sm text-slate-400">
          {t("hist.emptyPreds")}
        </div>
      ) : (
        <div className="space-y-3">
          {predItems.map((item) => {
            const open = expandedPredId === item.id;
            const badge =
              item.risk_tier === "High"
                ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
                : item.risk_tier === "Moderate"
                ? "border-amber-400/35 bg-amber-500/15 text-amber-200"
                : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200";
            return (
              <div key={item.id} className="dark-glass rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => setExpandedPredId(open ? null : item.id)}
                    className="flex flex-1 flex-wrap items-center gap-3 text-left"
                  >
                    <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-extrabold uppercase text-teal-200">
                      {item.disease}
                    </span>
                    <span className="text-sm font-extrabold text-white">
                      {(item.risk_score * 100).toFixed(1)}%
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge}`}
                    >
                      {item.risk_tier}
                    </span>
                    <span className="text-xs text-slate-400">{item.model_name}</span>
                    <span className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                      {open ? (
                        <ChevronUp className="h-4 w-4 text-teal-300" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </span>
                  </button>

                  <button
                    onClick={() => handleDeletePred(item.id)}
                    title="Delete record"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {open && (
                  <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 text-xs lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <p className="mb-2 font-bold text-slate-200">{t("hist.shapImpact")}</p>
                      <ShapChart factors={(item.top_factors || []).slice(0, 6)} height={210} />
                    </div>
                    <div className="lg:col-span-5">
                      <p className="mb-2 font-bold text-slate-200">{t("hist.payload")}</p>
                      <pre className="max-h-56 overflow-auto rounded-xl border border-white/10 bg-black/35 p-3 text-[11px] text-slate-300">
                        {JSON.stringify(item.input_data, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
