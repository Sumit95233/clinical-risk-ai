import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FlaskConical,
  Globe2,
  HeartPulse,
  Loader2,
  PhoneCall,
  Pill,
  Printer,
  Share2,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Volume2,
  VolumeX,
} from "lucide-react";
import { translateContent } from "../api/client";
import { useI18n } from "../context/useI18n";
import { getLanguageConfig } from "../data/languages";
import { speakText, stopSpeaking } from "../utils/speech";
import RiskGauge from "./RiskGauge";
import ShapChart from "./ShapChart";

const URGENCY_STYLES = {
  emergency: {
    label: "Emergency Care Recommended",
    wrap: "border-rose-400/40 bg-rose-500/15 text-rose-100",
    badge: "bg-rose-500 text-white",
    icon: AlertOctagon,
  },
  urgent: {
    label: "Prompt Evaluation (Same Day)",
    wrap: "border-orange-400/40 bg-orange-500/15 text-orange-100",
    badge: "bg-orange-500 text-white",
    icon: AlertTriangle,
  },
  soon: {
    label: "Consult Doctor Soon",
    wrap: "border-amber-400/40 bg-amber-500/15 text-amber-100",
    badge: "bg-amber-500 text-slate-950",
    icon: ShieldAlert,
  },
  routine: {
    label: "Routine Follow-Up",
    wrap: "border-emerald-400/35 bg-emerald-500/12 text-emerald-100",
    badge: "bg-emerald-500 text-slate-950",
    icon: CheckCircle2,
  },
};

const LIKELIHOOD_BADGE = {
  high: "border-rose-400/35 bg-rose-500/15 text-rose-200",
  moderate: "border-amber-400/35 bg-amber-500/15 text-amber-200",
  low: "border-white/15 bg-white/5 text-slate-300",
};

const STATUS_BADGE = {
  critical: "border-rose-400/50 bg-rose-500/25 text-rose-100",
  high: "border-rose-400/35 bg-rose-500/15 text-rose-200",
  low: "border-sky-400/35 bg-sky-500/15 text-sky-200",
  borderline: "border-amber-400/35 bg-amber-500/15 text-amber-200",
  normal: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
};

const STATUS_ORDER = { critical: 0, high: 1, low: 2, borderline: 3, normal: 4 };

const MARKDOWN_COMPONENTS = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
  strong: ({ children }) => <strong className="font-bold text-white">{children}</strong>,
  h3: ({ children }) => <h3 className="mb-1 mt-3 text-sm font-bold text-teal-200">{children}</h3>,
};

function buildShareText(data) {
  const r = data?.clinical_report;
  if (!r) return data?.reply || "Clinical Risk AI summary";
  const lines = [
    `Clinical Risk AI Summary (${(r.urgency_level || "routine").toUpperCase()})`,
    r.headline,
    "",
    r.summary,
  ];
  if (r.possible_conditions?.length) {
    lines.push("", "Possible Conditions:");
    r.possible_conditions.slice(0, 4).forEach((c) => {
      lines.push(`- ${c.name} (${c.likelihood})`);
    });
  }
  if (r.precautions?.length) {
    lines.push("", "Precautions:");
    r.precautions.slice(0, 4).forEach((p) => lines.push(`- ${p}`));
  }
  if (r.recommended_specialists?.length) {
    lines.push("", `Consult: ${r.recommended_specialists.join(", ")}`);
  }
  lines.push("", "Note: Educational summary only — please confirm with a qualified doctor.");
  return lines.join("\n");
}

export default function ClinicalReportCard({
  data,
  language = "hinglish",
  sourceLang = "",
  allowPrint = true,
  autoReadBadge = false,
}) {
  const { t } = useI18n();
  const langCfg = getLanguageConfig(language);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [translatingCard, setTranslatingCard] = useState(false);
  const [translatedBundle, setTranslatedBundle] = useState(null);
  const cacheRef = useRef(new Map());

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const originalReport = data?.clinical_report;
  const originalSymptoms = data?.extracted_symptoms || [];
  const originalFindings = data?.report_findings || [];

  useEffect(() => {
    if (!originalReport || !language || language === "auto") return;
    if (sourceLang && sourceLang === language) return;

    const cached = cacheRef.current.get(language);
    if (cached) {
      let active = true;
      queueMicrotask(() => {
        if (active) {
          setTranslatedBundle({ lang: language, ...cached });
          setTranslatingCard(false);
          setShowOriginal(false);
        }
      });
      return () => {
        active = false;
      };
    }

    let active = true;
    queueMicrotask(() => {
      if (active) setTranslatingCard(true);
    });
    translateContent({
      target_language: language,
      clinical_report: originalReport,
      symptoms: originalSymptoms,
      findings: originalFindings,
    })
      .then((res) => {
        if (!active) return;
        const bundle = {
          clinical_report: res.clinical_report || originalReport,
          symptoms: res.symptoms?.length ? res.symptoms : originalSymptoms,
          findings: res.findings?.length ? res.findings : originalFindings,
        };
        cacheRef.current.set(language, bundle);
        setTranslatedBundle({ lang: language, ...bundle });
        setShowOriginal(false);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setTranslatingCard(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, sourceLang, originalReport]);

  const hasTranslationForCurrent =
    Boolean(translatedBundle) &&
    translatedBundle.lang === language &&
    (!sourceLang || sourceLang !== language);

  const usingTranslated = !showOriginal && hasTranslationForCurrent;

  const report = usingTranslated ? translatedBundle.clinical_report : originalReport;
  const mlAssessments = data?.ml_assessments || [];
  const symptoms = usingTranslated ? translatedBundle.symptoms : originalSymptoms;
  const findings = usingTranslated ? translatedBundle.findings : originalFindings;

  const speechText =
    report?.voice_script || report?.summary || data?.reply || "";

  function toggleSpeak() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speakText(speechText, {
      lang: langCfg.ttsLang,
      rate: 0.88,
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (ok) setSpeaking(true);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        buildShareText({ ...data, clinical_report: report })
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  }

  function handleWhatsAppShare() {
    const url = `https://wa.me/?text=${encodeURIComponent(
      buildShareText({ ...data, clinical_report: report })
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (!report) {
    return (
      <div className="dark-glass space-y-3 rounded-3xl p-5 print-card">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-bold text-teal-300">Clinical Assistant</span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
            {data?.model_used || "none"}
          </span>
        </div>
        <div className="text-sm leading-relaxed text-slate-200">
          <ReactMarkdown components={MARKDOWN_COMPONENTS}>{data?.reply || ""}</ReactMarkdown>
        </div>
      </div>
    );
  }

  const urgency = URGENCY_STYLES[report.urgency_level] || URGENCY_STYLES.routine;
  const UrgencyIcon = urgency.icon;
  const isCritical =
    report.urgency_level === "emergency" || report.urgency_level === "urgent";
  const sortedBiomarkers = [...(report.biomarkers || [])].sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 5) - (STATUS_ORDER[b.status] ?? 5)
  );
  const abnormalCount = sortedBiomarkers.filter((b) => b.status !== "normal").length;

  return (
    <div className="dark-glass animate-fade-up space-y-5 rounded-3xl p-5 sm:p-6 print-card">
      {/* Header + Urgency Triage Banner */}
      <div className={`flex flex-col gap-4 rounded-2xl border p-4 sm:p-5 ${urgency.wrap}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${urgency.badge}`}>
              <UrgencyIcon className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${urgency.badge}`}>
                  {t(`rep.urgency.${report.urgency_level}`, urgency.label)}
                </span>
                {data?.file_name && (
                  <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-0.5 text-[10px] font-semibold">
                    {data.file_name}
                  </span>
                )}
                {autoReadBadge && (
                  <span className="rounded-full border border-teal-400/35 bg-teal-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-teal-100">
                    Voice Ready
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-base font-extrabold leading-snug text-white sm:text-xl">
                {report.headline || "Clinical Report Summary"}
              </h3>
              {report.summary && (
                <p className="mt-1.5 text-xs leading-relaxed opacity-95 sm:text-sm">
                  {report.summary}
                </p>
              )}
            </div>
          </div>

          <div className="no-print flex items-center gap-1.5">
            {translatingCard && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-bold text-cyan-200">
                <Loader2 className="h-3 w-3 animate-spin" />
                {langCfg.nativeName}...
              </span>
            )}
            {!translatingCard && hasTranslationForCurrent && (
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-teal-400/30 bg-teal-500/15 px-2.5 py-1 text-[10px] font-bold text-teal-100 hover:bg-teal-500/25"
              >
                <Globe2 className="h-3 w-3" />
                {showOriginal ? langCfg.nativeName : "Original"}
              </button>
            )}
            <span className="rounded-lg border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-semibold text-slate-200">
              {data?.model_used || "ai"}
            </span>
          </div>
        </div>

        {/* Action Bar: Voice Listen + WhatsApp + Copy + Print PDF */}
        <div className="no-print flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={toggleSpeak}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              speaking
                ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30"
                : "bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 shadow-lg shadow-teal-500/25 hover:brightness-110"
            }`}
          >
            {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {speaking ? t("rep.stopAudio") : t("rep.listen")}
          </button>

          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/25"
          >
            <Share2 className="h-3.5 w-3.5" />
            {t("rep.whatsapp")}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t("rep.copied") : t("rep.copy")}
          </button>

          {allowPrint && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
            >
              <Printer className="h-3.5 w-3.5" />
              {t("rep.print")}
            </button>
          )}
        </div>

        {isCritical && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-100">
            <span className="inline-flex items-center gap-2 font-bold">
              <PhoneCall className="h-4 w-4 text-rose-300" />
              {t("voice.emergencyCall")}
            </span>
            <a
              href="tel:108"
              className="rounded-lg bg-rose-500 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-rose-400"
            >
              {t("voice.call108")}
            </a>
          </div>
        )}
      </div>

      {/* Extracted Symptom & Finding Tags */}
      {(symptoms.length > 0 || findings.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {symptoms.map((s) => (
            <span
              key={`s-${s}`}
              className="rounded-full border border-teal-400/25 bg-teal-500/12 px-2.5 py-1 text-[11px] font-semibold text-teal-200"
            >
              Symptom: {s}
            </span>
          ))}
          {findings.map((f) => (
            <span
              key={`f-${f}`}
              className="rounded-full border border-amber-400/25 bg-amber-500/12 px-2.5 py-1 text-[11px] font-semibold text-amber-200"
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
            <Stethoscope className="h-4 w-4 text-teal-300" />
            <h4 className="text-sm font-extrabold text-white">
              {t("rep.conditionsTitle")}
            </h4>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {report.possible_conditions.map((cond, idx) => (
              <div
                key={`${cond.name}-${idx}`}
                className="rounded-2xl border border-white/10 bg-black/25 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-white">{cond.name}</p>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      LIKELIHOOD_BADGE[cond.likelihood] || LIKELIHOOD_BADGE.moderate
                    }`}
                  >
                    {cond.likelihood}
                  </span>
                </div>
                {cond.reasoning && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {cond.reasoning}
                  </p>
                )}
                {cond.supporting_markers?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {cond.supporting_markers.map((m) => (
                      <span
                        key={m}
                        className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-slate-200"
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
              <FlaskConical className="h-4 w-4 text-cyan-300" />
              <h4 className="text-sm font-extrabold text-white">
                {t("rep.biomarkersTitle")}
              </h4>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {sortedBiomarkers.length} readings ·{" "}
              <span className={abnormalCount > 0 ? "text-rose-300" : "text-emerald-300"}>
                {abnormalCount} abnormal / borderline
              </span>
            </span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-bold">{t("rep.colParam")}</th>
                  <th className="px-4 py-2.5 font-bold">{t("rep.colResult")}</th>
                  <th className="px-4 py-2.5 font-bold">{t("rep.colRef")}</th>
                  <th className="px-4 py-2.5 font-bold">{t("rep.colStatus")}</th>
                  <th className="px-4 py-2.5 font-bold">{t("rep.colMeaning")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {sortedBiomarkers.map((b, idx) => (
                  <tr key={`${b.name}-${idx}`} className={b.status !== "normal" ? "bg-rose-500/[0.04]" : ""}>
                    <td className="px-4 py-2.5 font-semibold text-white">{b.name}</td>
                    <td className="px-4 py-2.5 font-extrabold text-teal-200">{b.value}</td>
                    <td className="px-4 py-2.5 text-slate-400">{b.reference_range || "—"}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_BADGE[b.status] || STATUS_BADGE.normal
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">{b.interpretation || "—"}</td>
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
            <Activity className="h-4 w-4 text-teal-300" />
            <h4 className="text-sm font-extrabold text-white">
              {t("rep.mlTitle")}
            </h4>
          </div>
          <div className="space-y-3">
            {mlAssessments.map((assess) => (
              <div
                key={assess.disease}
                className="rounded-2xl border border-teal-400/25 bg-gradient-to-br from-teal-950/40 to-black/30 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-teal-300">
                      {assess.disease} Risk Model · {assess.prediction.model_name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {assess.provided_fields.length} extracted fields ·{" "}
                      {assess.imputed_fields.length} median-imputed fields
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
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
            <section className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.06] p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-300" />
                <h4 className="text-sm font-bold text-white">{t("rep.precautionsTitle")}</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                {report.precautions.map((p, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {report.lifestyle_tips?.length > 0 && (
            <section className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-emerald-300" />
                <h4 className="text-sm font-bold text-white">{t("rep.lifestyleTitle")}</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                {report.lifestyle_tips.map((t, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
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
            <Pill className="h-4 w-4 text-indigo-300" />
            <h4 className="text-sm font-extrabold text-white">
              {t("rep.medsTitle")}
            </h4>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {report.medication_guidance.map((med, idx) => (
              <div
                key={`${med.name}-${idx}`}
                className="rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.08] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                      {med.category}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-white">{med.name}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      med.rx_required
                        ? "border-rose-400/35 bg-rose-500/20 text-rose-200"
                        : "border-emerald-400/35 bg-emerald-500/20 text-emerald-200"
                    }`}
                  >
                    {med.rx_required ? t("rep.rxOnly") : t("rep.otc")}
                  </span>
                </div>
                {med.purpose && (
                  <p className="mt-1.5 text-xs text-slate-200">{med.purpose}</p>
                )}
                {med.note && (
                  <p className="mt-1.5 text-[11px] font-medium text-indigo-200/85">
                    Note: {med.note}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-100">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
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
            <section className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4 lg:col-span-7">
              {report.recommended_tests?.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-white">
                    <ClipboardList className="h-3.5 w-3.5 text-teal-300" />
                    {t("rep.testsTitle")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {report.recommended_tests.map((test) => (
                      <span
                        key={test}
                        className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-slate-200"
                      >
                        {test}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {report.recommended_specialists?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold text-white">
                    {t("rep.specialistsTitle")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.recommended_specialists.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-lg border border-teal-400/30 bg-teal-500/15 px-2.5 py-1 text-[11px] font-bold text-teal-200"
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
            <section className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 lg:col-span-5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-rose-200">
                <AlertOctagon className="h-4 w-4 text-rose-300" />
                {t("rep.redFlagsTitle")}
              </div>
              <ul className="space-y-1.5 text-[11px] leading-relaxed text-rose-100">
                {report.red_flags.map((rf, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                    <span>{rf}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {data?.disclaimer && (
        <p className="border-t border-white/10 pt-3 text-[11px] text-slate-400">
          {data.disclaimer}
        </p>
      )}
    </div>
  );
}
