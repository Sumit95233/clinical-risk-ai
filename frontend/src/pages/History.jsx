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

const FILTERS = [
  { key: "", label: "All" },
  { key: "heart", label: "Heart" },
  { key: "diabetes", label: "Diabetes" },
  { key: "kidney", label: "Kidney" },
];

const URGENCY_BADGE = {
  emergency: "border-rose-200 bg-rose-50 text-rose-700",
  urgent: "border-orange-200 bg-orange-50 text-orange-700",
  soon: "border-amber-200 bg-amber-50 text-amber-700",
  routine: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default function History() {
  const [section, setSection] = useState("reports"); // "reports" | "predictions"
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Analyzed Lab Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{reportItems.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">ML Risk Assessments</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{predItems.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Average Risk Score</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-700">{avgRisk}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">High-Risk ML Flags</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{highCount}</p>
        </div>
      </div>

      {/* Section Switcher + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            onClick={() => setSection("reports")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              section === "reports"
                ? "bg-white text-teal-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileSearch className="h-4 w-4" />
            Lab Reports & AI ({reportItems.length})
          </button>
          <button
            onClick={() => setSection("predictions")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              section === "predictions"
                ? "bg-white text-teal-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Activity className="h-4 w-4" />
            ML Predictions ({predItems.length})
          </button>
        </div>

        <button
          onClick={() => refreshAll(filter)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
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
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                filter === f.key
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-14 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
          Loading your private history...
        </div>
      ) : section === "reports" ? (
        !reportItems.length ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
            No lab reports analyzed yet. Open the Report Analyzer tab to upload a report.
          </div>
        ) : (
          <div className="space-y-3">
            {reportItems.map((item) => {
              const open = expandedReportId === item.id;
              const badge = URGENCY_BADGE[item.urgency_level] || URGENCY_BADGE.routine;
              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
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
                      <span className="text-sm font-bold text-slate-900">
                        {item.headline || "Lab Report Analysis"}
                      </span>
                      {item.file_name && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {item.file_name}
                        </span>
                      )}
                      <span className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400">
                        {new Date(item.created_at).toLocaleString()}
                        {open ? (
                          <ChevronUp className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        )}
                      </span>
                    </button>

                    <button
                      onClick={() => handleDeleteReport(item.id)}
                      title="Delete report"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {open && (
                    <div className="border-t border-slate-100 bg-slate-50/70 p-4">
                      <ClinicalReportCard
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
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          No ML predictions saved yet for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {predItems.map((item) => {
            const open = expandedPredId === item.id;
            const badge =
              item.risk_tier === "High"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : item.risk_tier === "Moderate"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200";
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => setExpandedPredId(open ? null : item.id)}
                    className="flex flex-1 flex-wrap items-center gap-3 text-left"
                  >
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-extrabold uppercase text-slate-700">
                      {item.disease}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {(item.risk_score * 100).toFixed(1)}%
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge}`}
                    >
                      {item.risk_tier}
                    </span>
                    <span className="text-xs text-slate-500">{item.model_name}</span>
                    <span className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                      {open ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </span>
                  </button>

                  <button
                    onClick={() => handleDeletePred(item.id)}
                    title="Delete record"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {open && (
                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 text-xs lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <p className="mb-2 font-bold text-slate-700">SHAP Feature Impact</p>
                      <ShapChart factors={(item.top_factors || []).slice(0, 6)} height={210} />
                    </div>
                    <div className="lg:col-span-5">
                      <p className="mb-2 font-bold text-slate-700">Input Payload</p>
                      <pre className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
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
