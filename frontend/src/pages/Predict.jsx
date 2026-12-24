import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Droplets,
  Heart,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { predictDisease } from "../api/client";
import FamilyMemberPicker from "../components/FamilyMemberPicker";
import RiskGauge from "../components/RiskGauge";
import ShapChart from "../components/ShapChart";
import { useI18n } from "../context/useI18n";

const DISEASE_TABS = [
  { key: "heart", labelKey: "home.heartTitle", icon: Heart },
  { key: "diabetes", labelKey: "home.diabetesTitle", icon: Droplets },
  { key: "kidney", labelKey: "home.kidneyTitle", icon: Activity },
];

const FORM_CONFIG = {
  heart: {
    defaults: {
      age: 55,
      sex: 1,
      cp: 0,
      trestbps: 138,
      chol: 246,
      fbs: 0,
      restecg: 1,
      thalach: 142,
      exang: 1,
      oldpeak: 1.4,
      slope: 1,
      ca: 1,
      thal: 2,
    },
    fields: [
      { name: "age", label: "Age (years)", type: "number", min: 18, max: 120, required: true },
      { name: "sex", label: "Sex", type: "select", numeric: true, options: [{ value: 1, label: "Male (1)" }, { value: 0, label: "Female (0)" }] },
      { name: "cp", label: "Chest Pain Type", type: "select", numeric: true, options: [{ value: 0, label: "Typical Angina (0)" }, { value: 1, label: "Atypical Angina (1)" }, { value: 2, label: "Non-anginal (2)" }, { value: 3, label: "Asymptomatic (3)" }] },
      { name: "trestbps", label: "Resting BP (mm Hg)", type: "number", min: 70, max: 250, required: true },
      { name: "chol", label: "Cholesterol (mg/dL)", type: "number", min: 100, max: 600, required: true },
      { name: "fbs", label: "Fasting Sugar > 120 mg/dL", type: "select", numeric: true, options: [{ value: 0, label: "No (0)" }, { value: 1, label: "Yes (1)" }] },
      { name: "restecg", label: "Resting ECG", type: "select", numeric: true, options: [{ value: 0, label: "Normal (0)" }, { value: 1, label: "ST-T Abnormality (1)" }, { value: 2, label: "LV Hypertrophy (2)" }] },
      { name: "thalach", label: "Max Heart Rate", type: "number", min: 60, max: 220, required: true },
      { name: "exang", label: "Exercise-Induced Angina", type: "select", numeric: true, options: [{ value: 0, label: "No (0)" }, { value: 1, label: "Yes (1)" }] },
      { name: "oldpeak", label: "ST Depression (oldpeak)", type: "number", step: "0.1", min: 0, max: 7, required: true },
      { name: "slope", label: "ST Slope", type: "select", numeric: true, options: [{ value: 0, label: "Upsloping (0)" }, { value: 1, label: "Flat (1)" }, { value: 2, label: "Downsloping (2)" }] },
      { name: "ca", label: "Major Vessels (0–4)", type: "number", min: 0, max: 4, required: true },
      { name: "thal", label: "Thalassemia (0–3)", type: "select", numeric: true, options: [{ value: 0, label: "0" }, { value: 1, label: "Fixed Defect (1)" }, { value: 2, label: "Normal (2)" }, { value: 3, label: "Reversible (3)" }] },
    ],
  },
  diabetes: {
    defaults: {
      pregnancies: 2,
      glucose: 148,
      blood_pressure: 76,
      skin_thickness: 30,
      insulin: 125,
      bmi: 31.5,
      diabetes_pedigree: 0.48,
      age: 44,
    },
    fields: [
      { name: "pregnancies", label: "Pregnancies", type: "number", min: 0, max: 20, required: true },
      { name: "glucose", label: "Plasma Glucose (mg/dL)", type: "number", min: 40, max: 300, required: true },
      { name: "blood_pressure", label: "Diastolic BP (mm Hg)", type: "number", min: 30, max: 200, required: true },
      { name: "bmi", label: "BMI (kg/m²)", type: "number", step: "0.1", min: 10, max: 70, required: true },
      { name: "diabetes_pedigree", label: "Diabetes Pedigree Function", type: "number", step: "0.01", min: 0, max: 3, required: true },
      { name: "age", label: "Age (years)", type: "number", min: 18, max: 120, required: true },
      { name: "skin_thickness", label: "Skin Thickness (mm, optional)", type: "number", min: 0, max: 100, required: false },
      { name: "insulin", label: "Serum Insulin (μU/mL, optional)", type: "number", min: 0, max: 900, required: false },
    ],
  },
  kidney: {
    defaults: {
      age: 52,
      bp: 80,
      sg: 1.02,
      al: 1,
      su: 0,
      bgr: 140,
      bu: 48,
      sc: 1.3,
      sod: 138,
      pot: 4.4,
      hemo: 12.5,
      pcv: 39,
      wc: 8200,
      rc: 4.6,
      rbc: "normal",
      pc: "normal",
      pcc: "notpresent",
      ba: "notpresent",
      htn: "no",
      dm: "no",
      cad: "no",
      appet: "good",
      pe: "no",
      ane: "no",
    },
    fields: [
      { name: "age", label: "Age (years)", type: "number", min: 1, max: 120, required: true },
      { name: "bp", label: "Blood Pressure (mm Hg)", type: "number", min: 40, max: 200, required: true },
      { name: "sc", label: "Serum Creatinine (mg/dL)", type: "number", step: "0.1", min: 0.1, max: 80, required: false },
      { name: "bu", label: "Blood Urea (mg/dL)", type: "number", min: 1, max: 450, required: false },
      { name: "hemo", label: "Hemoglobin (g/dL)", type: "number", step: "0.1", min: 2, max: 20, required: false },
      { name: "pcv", label: "Packed Cell Volume (%)", type: "number", min: 5, max: 60, required: false },
      { name: "sg", label: "Specific Gravity", type: "number", step: "0.005", min: 1.0, max: 1.04, required: false },
      { name: "al", label: "Albumin (0–5)", type: "number", min: 0, max: 5, required: false },
      { name: "su", label: "Sugar (0–5)", type: "number", min: 0, max: 5, required: false },
      { name: "bgr", label: "Blood Glucose Random", type: "number", min: 20, max: 600, required: false },
      { name: "sod", label: "Sodium (mEq/L)", type: "number", min: 1, max: 200, required: false },
      { name: "pot", label: "Potassium (mEq/L)", type: "number", step: "0.1", min: 1, max: 50, required: false },
      { name: "wc", label: "WBC Count (/cmm)", type: "number", min: 1000, max: 30000, required: false },
      { name: "rc", label: "RBC Count (M/cmm)", type: "number", step: "0.1", min: 1.5, max: 9, required: false },
      { name: "rbc", label: "Red Blood Cells", type: "select", options: [{ value: "normal", label: "Normal" }, { value: "abnormal", label: "Abnormal" }] },
      { name: "pc", label: "Pus Cell", type: "select", options: [{ value: "normal", label: "Normal" }, { value: "abnormal", label: "Abnormal" }] },
      { name: "pcc", label: "Pus Cell Clumps", type: "select", options: [{ value: "notpresent", label: "Not Present" }, { value: "present", label: "Present" }] },
      { name: "ba", label: "Bacteria", type: "select", options: [{ value: "notpresent", label: "Not Present" }, { value: "present", label: "Present" }] },
      { name: "htn", label: "Hypertension", type: "select", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] },
      { name: "dm", label: "Diabetes Mellitus", type: "select", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] },
      { name: "cad", label: "Coronary Artery Disease", type: "select", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] },
      { name: "appet", label: "Appetite", type: "select", options: [{ value: "good", label: "Good" }, { value: "poor", label: "Poor" }] },
      { name: "pe", label: "Pedal Edema", type: "select", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] },
      { name: "ane", label: "Anemia", type: "select", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] },
    ],
  },
};

function buildInitialForms(user, selectedMember = null) {
  const heart = { ...FORM_CONFIG.heart.defaults };
  const diabetes = { ...FORM_CONFIG.diabetes.defaults };
  const kidney = { ...FORM_CONFIG.kidney.defaults };
  const source = selectedMember || user;
  if (source?.age && source.age >= 18 && source.age <= 120) {
    heart.age = source.age;
    diabetes.age = source.age;
    kidney.age = source.age;
  }
  if (source?.sex === "male") heart.sex = 1;
  if (source?.sex === "female") heart.sex = 0;
  return { heart, diabetes, kidney };
}

export default function Predict({
  selectedDisease,
  onDiseaseChange,
  user,
  familyMembers = [],
  selectedMemberId = null,
  onSelectMember,
  onMemberAdded,
}) {
  const { t } = useI18n();
  const [forms, setForms] = useState(() => {
    const initialMember = familyMembers.find((m) => Number(m.id) === Number(selectedMemberId));
    return buildInitialForms(user, initialMember || null);
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleSelectFamilyMember(id) {
    onSelectMember?.(id);
    const member = familyMembers.find((m) => Number(m.id) === Number(id));
    if (!member) return;
    setForms((prev) => {
      const next = {
        heart: { ...prev.heart },
        diabetes: { ...prev.diabetes },
        kidney: { ...prev.kidney },
      };
      if (member.age && member.age >= 18 && member.age <= 120) {
        next.heart.age = member.age;
        next.diabetes.age = member.age;
        next.kidney.age = member.age;
      }
      if (member.sex === "male") next.heart.sex = 1;
      if (member.sex === "female") next.heart.sex = 0;
      return next;
    });
  }

  const activeConfig = FORM_CONFIG[selectedDisease];
  const currentValues = forms[selectedDisease];

  function handleChange(field, rawValue) {
    let value = rawValue;
    if (field.type === "select" && field.numeric) {
      value = Number(rawValue);
    }
    setForms((prev) => ({
      ...prev,
      [selectedDisease]: { ...prev[selectedDisease], [field.name]: value },
    }));
  }

  function handleReset() {
    setForms((prev) => ({
      ...prev,
      [selectedDisease]: { ...activeConfig.defaults },
    }));
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const payload = {};
    for (const f of activeConfig.fields) {
      const val = currentValues[f.name];
      if (f.type === "number") {
        if (val === "" || val === null || val === undefined) {
          payload[f.name] = f.required ? 0 : null;
        } else {
          payload[f.name] = Number(val);
        }
      } else {
        payload[f.name] = val;
      }
    }

    try {
      const data = await predictDisease(selectedDisease, payload, selectedMemberId);
      setResult(data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((d) => `${d.loc?.slice(-1)}: ${d.msg}`).join(" | ")
          : "Prediction request failed. Check that the backend server is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {DISEASE_TABS.map(({ key, labelKey, icon: Icon }) => {
            const active = selectedDisease === key;
            return (
              <button
                key={key}
                onClick={() => {
                  onDiseaseChange(key);
                  setResult(null);
                  setError("");
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition ${
                  active
                    ? "border-teal-400/50 bg-gradient-to-r from-teal-500/30 to-cyan-500/20 text-white shadow-[0_0_24px_rgba(45,212,191,0.18)]"
                    : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-teal-400/30 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(labelKey)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("pred.reset")}
        </button>
      </div>

      {/* Optional Family Member Tag Strip (auto-fills age & sex) */}
      {onSelectMember && (
        <div className="dark-glass rounded-2xl px-4 py-3">
          <FamilyMemberPicker
            members={familyMembers}
            selectedId={selectedMemberId}
            onChange={handleSelectFamilyMember}
            onMemberAdded={(saved) => {
              onMemberAdded?.(saved);
              setForms((prev) => {
                const next = {
                  heart: { ...prev.heart },
                  diabetes: { ...prev.diabetes },
                  kidney: { ...prev.kidney },
                };
                if (saved.age && saved.age >= 18 && saved.age <= 120) {
                  next.heart.age = saved.age;
                  next.diabetes.age = saved.age;
                  next.kidney.age = saved.age;
                }
                if (saved.sex === "male") next.heart.sex = 1;
                if (saved.sex === "female") next.heart.sex = 0;
                return next;
              });
            }}
            label="Assess & save for"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="dark-glass rounded-3xl p-6 lg:col-span-6"
        >
          <h2 className="text-base font-extrabold text-white">
            {t("pred.formTitle")}
          </h2>
          <p className="mt-1 text-xs text-slate-400">{t("pred.formSub")}</p>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            {activeConfig.fields.map((field) => (
              <label key={field.name} className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-300">
                  {field.label}
                </span>
                {field.type === "select" ? (
                  <select
                    value={currentValues[field.name]}
                    onChange={(e) => handleChange(field, e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2 text-sm text-white outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
                  >
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-slate-900">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    step={field.step || "any"}
                    min={field.min}
                    max={field.max}
                    required={field.required}
                    value={currentValues[field.name] ?? ""}
                    onChange={(e) => handleChange(field, e.target.value)}
                    className="auth-input w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2 text-sm text-white outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
                  />
                )}
              </label>
            ))}
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-shimmer relative mt-5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("pred.running")}
              </>
            ) : (
              t("pred.submit")
            )}
          </button>
        </form>

        <div className="space-y-5 lg:col-span-6">
          {!result ? (
            <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-black/20 p-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-400">
                <Activity className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm font-bold text-slate-200">
                {t("pred.readyTitle")}
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                {t("pred.readySub")}
              </p>
            </div>
          ) : (
            <div className="space-y-5 lg:sticky lg:top-24">
              <div className="dark-glass rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
                      {result.disease} Assessment · #{result.id}
                    </p>
                    <h3 className="mt-1 text-lg font-extrabold text-white">
                      {result.model_name}
                    </h3>
                    <div className="mt-3 grid grid-cols-3 gap-1.5 text-center sm:gap-2">
                      <div className="min-w-0 rounded-xl border border-white/10 bg-black/30 px-2 py-2 sm:px-3">
                        <p className="text-[10px] font-medium text-slate-400">ROC AUC</p>
                        <p className="text-sm font-extrabold text-white">
                          {result.model_metrics?.roc_auc}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                        <p className="text-[10px] font-medium text-slate-400">Brier</p>
                        <p className="text-sm font-extrabold text-white">
                          {result.model_metrics?.brier_score}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                        <p className="text-[10px] font-medium text-slate-400">LogLoss</p>
                        <p className="text-sm font-extrabold text-teal-300">
                          {result.model_metrics?.log_loss}
                        </p>
                      </div>
                    </div>
                  </div>
                  <RiskGauge percent={result.risk_percent} tier={result.risk_tier} />
                </div>

                {result.top_factors?.length > 0 && (
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <p className="mb-2 text-xs font-bold text-slate-300">
                      {t("pred.driversTitle")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.top_factors.slice(0, 4).map((f) => {
                        const up = f.impact >= 0;
                        return (
                          <span
                            key={f.feature}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                              up
                                ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
                                : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                            }`}
                          >
                            {up ? (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowDownRight className="h-3.5 w-3.5" />
                            )}
                            {f.feature} ({String(f.value)})
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="dark-glass rounded-3xl p-6">
                <h3 className="text-sm font-extrabold text-white">
                  {t("pred.shapTitle")}
                </h3>
                <p className="mb-3 text-xs text-slate-400">
                  {t("pred.shapSub")} ({result.base_value}).
                </p>
                <ShapChart factors={result.top_factors} />
              </div>

              <p className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
                {result.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
