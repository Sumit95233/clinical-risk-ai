import { useEffect, useState } from "react";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { deleteHistory, getHistory } from "../api/client";

const FILTERS = [
  { key: "", label: "All" },
  { key: "heart", label: "Heart" },
  { key: "diabetes", label: "Diabetes" },
  { key: "kidney", label: "Kidney" },
];

export default function History() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(disease = filter) {
    setLoading(true);
    setError("");
    try {
      const data = await getHistory(disease, 50);
      setItems(data);
    } catch {
      setError("Could not load prediction history from the API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    getHistory(filter, 50)
      .then((data) => {
        if (!active) return;
        setItems(data);
        setError("");
      })
      .catch(() => {
        if (active) setError("Could not load prediction history from the API.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  async function handleDelete(id) {
    try {
      await deleteHistory(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Failed to delete record.");
    }
  }

  const highCount = items.filter((i) => i.risk_tier === "High").length;
  const avgRisk = items.length
    ? ((items.reduce((acc, i) => acc + i.risk_score, 0) / items.length) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Saved Assessments</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{items.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Average Risk</p>
          <p className="mt-1 text-2xl font-bold text-teal-700">{avgRisk}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">High-Risk Flags</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{highCount}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <button
          onClick={() => load(filter)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-14 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
          Loading history...
        </div>
      ) : !items.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          No assessments saved yet. Run a prediction or chat query first.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const open = expandedId === item.id;
            const badge =
              item.risk_tier === "High"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : item.risk_tier === "Moderate"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200";
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => setExpandedId(open ? null : item.id)}
                    className="flex flex-1 flex-wrap items-center gap-3 text-left"
                  >
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-700">
                      {item.disease}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {(item.risk_score * 100).toFixed(1)}%
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge}`}
                    >
                      {item.risk_tier}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.model_name}
                    </span>
                    <span className="ml-auto text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    title="Delete record"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {open && (
                  <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                    <div>
                      <p className="mb-1.5 font-semibold text-slate-700">
                        Top SHAP Factors
                      </p>
                      <ul className="space-y-1 text-slate-600">
                        {item.top_factors?.slice(0, 5).map((f) => (
                          <li key={f.feature} className="flex justify-between">
                            <span>
                              {f.feature} ({String(f.value)})
                            </span>
                            <span
                              className={
                                f.impact >= 0
                                  ? "font-semibold text-rose-600"
                                  : "font-semibold text-emerald-600"
                              }
                            >
                              {f.impact >= 0 ? "+" : ""}
                              {f.impact}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-1.5 font-semibold text-slate-700">
                        Input Payload
                      </p>
                      <pre className="max-h-36 overflow-auto rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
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