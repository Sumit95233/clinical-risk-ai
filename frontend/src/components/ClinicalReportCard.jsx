import ReactMarkdown from "react-markdown";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  HeartPulse,
  Pill,
  Printer,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import RiskGauge from "./RiskGauge";
import ShapChart from "./ShapChart";

const URGENCY_STYLES = {
  emergency: {
    label: "Emergency Care Recommended",
    wrap: "border-rose-300 bg-rose-50 text-rose-900",
    badge: "bg-rose-600 text-white",
    icon: AlertOctagon,
  },
  urgent: {
    label: "Prompt Evaluation (Same Day)",
    wrap: "border-orange-300 bg-orange-50 text-orange-900",
    badge: "bg-orange-600 text-white",
    icon: AlertTriangle,
  },
  soon: {
    label: "Consult Doctor Soon",
    wrap: "border-amber-300 bg-amber-50 text-amber-900",
    badge: "bg-amber-600 text-white",
    icon: ShieldAlert,
  },
  routine: {
    label: "Routine Follow-Up",
    wrap: "border-emerald-200 bg-emerald-50 text-emerald-900",
    badge: "bg-emerald-600 text-white",
    icon: CheckCircle2,
  },
};

const LIKELIHOOD_BADGE = {
  high: "border-rose-200 bg-rose-50 text-rose-700",
  moderate: "border-amber-200 bg-amber-50 text-amber-700",
  low: "border-slate-200 bg-slate-100 text-slate-600",
};

const STATUS_BADGE = {
  critical: "border-rose-300 bg-rose-100 text-rose-800",
  high: "border-rose-200 bg-rose-50 text-rose-700",
  low: "border-sky-200 bg-sky-50 text-sky-700",
  borderline: "border-amber-200 bg-amber-50 text-amber-700",
  normal: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const STATUS_ORDER = { critical: 0, high: 1, low: 2, borderline: 3, normal: 4 };

const MARKDOWN_COMPONENTS = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
  strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
  h3: ({ children }) => <h3 className="mb-1 mt-3 text-sm font-bold text-slate-900">{children}</h3>,
};

export default function ClinicalReportCard({ data, allowPrint = true }) {
  const report = data?.clinical_report;
  const mlAssessments = data?.ml_assessments || [];
  const symptoms = data?.extracted_symptoms || [];
  const findings = data?.report_findings || [];

  if (!report) {
    return (
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print-card">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-teal-700">Clinical Assistant</span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5">
            model: {data?.model_used || "none"}
          </span>
        </div>
        <div className="text-sm leading-relaxed text-slate-700">
          <ReactMarkdown components={MARKDOWN_COMPONENTS}>{data?.reply || ""}</ReactMarkdown>
        </div>
      </div>
    );
  }

  const urgency = URGENCY_STYLES[report.urgency_level] || URGENCY_STYLES.routine;
  const UrgencyIcon = urgency.icon;
  const sortedBiomarkers = [...(report.biomarkers || [])].sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 5) - (STATUS_ORDER[b.status] ?? 5)
  );
  const abnormalCount = sortedBiomarkers.filter((b) => b.status !== "normal").length;

  return (
    <div className="animate-fade-up space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 print-card">
      {/* Header + Urgency Triage Banner */}
      <div className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 ${urgency.wrap}`}>
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${urgency.badge}`}>
            <UrgencyIcon className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${urgency.badge}`}>
                {urgency.label}
              </span>
              {data?.file_name && (
                <span className="rounded-full border border-black/10 bg-white/70 px-2.5 py-0.5 text-[10px] font-semibold">
                  Report: {data.file_name}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-base font-extrabold leading-snug sm:text-lg">
              {report.headline || "Clinical Report Summary"}
            </h3>
            {report.summary && (
              <p className="mt-1 text-xs leading-relaxed opacity-90 sm:text-sm">
                {report.summary}
              </p>
            )}
          </div>
        </div>

        <div className="no-print flex shrink-0 items-center gap-2">
          <span className="rounded-lg border border-black/10 bg-white/75 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            {data?.model_used || "ai"}
          </span>
          {allowPrint && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
          )}
        </div>
      </div>

      {/* Extracted Symptom & Finding Tags */}
      {(symptoms.length > 0 || findings.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {symptoms.map((s) => (
            <span
              key={`s-${s}`}
              className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-800"
            >
              Symptom: {s}
            </span>
          ))}
          {findings.map((f) => (
            <span
              key={`f-${f}`}
              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900"
            >
              {f}
            </span>
          ))}
        </div>
      )}

      {/* 1. Possible Conditions */}
      {report.possible_conditions?.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-teal-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Possible Conditions to Discuss With a Doctor
            </h4>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {report.possible_conditions.map((cond, idx) => (
              <div
                key={`${cond.name}-${idx}`}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{cond.name}</p>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      LIKELIHOOD_BADGE[cond.likelihood] || LIKELIHOOD_BADGE.moderate
                    }`}
                  >
                    {cond.likelihood} likelihood
                  </span>
                </div>
                {cond.reasoning && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {cond.reasoning}
                  </p>
                )}
                {cond.supporting_markers?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {cond.supporting_markers.map((m) => (
                      <span
                        key={m}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Extracted Lab Biomarkers Table */}
      {sortedBiomarkers.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-cyan-600" />
              <h4 className="text-sm font-bold text-slate-900">
                Lab Biomarkers Breakdown
              </h4>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {sortedBiomarkers.length} readings ·{" "}
              <span className={abnormalCount > 0 ? "text-rose-600" : "text-emerald-600"}>
                {abnormalCount} abnormal / borderline
              </span>
            </span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Parameter</th>
                  <th className="px-4 py-2.5 font-semibold">Result</th>
                  <th className="px-4 py-2.5 font-semibold">Reference</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Clinical Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {sortedBiomarkers.map((b, idx) => (
                  <tr key={`${b.name}-${idx}`} className={b.status !== "normal" ? "bg-rose-50/20" : ""}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{b.name}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">{b.value}</td>
                    <td className="px-4 py-2.5 text-slate-500">{b.reference_range || "—"}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_BADGE[b.status] || STATUS_BADGE.normal
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{b.interpretation || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 3. Auto-Triggered ML + SHAP Assessments */}
      {mlAssessments.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Auto-Triggered Calibrated ML + SHAP Risk Models
            </h4>
          </div>
          <div className="space-y-3">
            {mlAssessments.map((assess) => (
              <div
                key={assess.disease}
                className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/40 to-white p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-teal-700">
                      {assess.disease} Risk Model · {assess.prediction.model_name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {assess.provided_fields.length} extracted fields ·{" "}
                      {assess.imputed_fields.length} median-imputed fields
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200">
                    AUC {assess.prediction.model_metrics?.roc_auc}
                  </span>
                </div>
                <div className="grid items-center gap-4 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <RiskGauge
                      compact
                      percent={assess.prediction.risk_percent}
                      tier={assess.prediction.risk_tier}
                    />
                  </div>
                  <div className="md:col-span-8">
                    <ShapChart
                      factors={(assess.prediction.top_factors || []).slice(0, 6)}
                      height={210}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Precautions & Lifestyle Grid */}
      {(report.precautions?.length > 0 || report.lifestyle_tips?.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {report.precautions?.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <h4 className="text-sm font-bold text-slate-900">Precautions to Take</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
                {report.precautions.map((p, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {report.lifestyle_tips?.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">Diet & Lifestyle Guidance</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
                {report.lifestyle_tips.map((t, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* 5. Medication Guidance (Educational) */}
      {report.medication_guidance?.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Pill className="h-4 w-4 text-indigo-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Medication & Treatment Options (Educational)
            </h4>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {report.medication_guidance.map((med, idx) => (
              <div
                key={`${med.name}-${idx}`}
                className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {med.category}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">{med.name}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      med.rx_required
                        ? "bg-rose-100 text-rose-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {med.rx_required ? "Rx Only" : "OTC / Supportive"}
                  </span>
                </div>
                {med.purpose && (
                  <p className="mt-1.5 text-xs text-slate-700">{med.purpose}</p>
                )}
                {med.note && (
                  <p className="mt-1.5 text-[11px] font-medium text-indigo-900/80">
                    Note: {med.note}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{report.medicine_disclaimer}</span>
          </div>
        </section>
      )}

      {/* 6. Recommended Tests, Specialists & Red Flags */}
      {(report.recommended_tests?.length > 0 ||
        report.recommended_specialists?.length > 0 ||
        report.red_flags?.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-12">
          {(report.recommended_tests?.length > 0 ||
            report.recommended_specialists?.length > 0) && (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-7">
              {report.recommended_tests?.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <ClipboardList className="h-3.5 w-3.5 text-teal-600" />
                    Suggested Confirmatory / Follow-up Tests
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {report.recommended_tests.map((test) => (
                      <span
                        key={test}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {test}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {report.recommended_specialists?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold text-slate-800">
                    Specialists to Consult
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.recommended_specialists.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {report.red_flags?.length > 0 && (
            <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 lg:col-span-5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-rose-800">
                <AlertOctagon className="h-4 w-4" />
                Red Flags — Seek Urgent Care If
              </div>
              <ul className="space-y-1.5 text-[11px] leading-relaxed text-rose-900">
                {report.red_flags.map((rf, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                    <span>{rf}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {data?.disclaimer && (
        <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          {data.disclaimer}
        </p>
      )}
    </div>
  );
}
