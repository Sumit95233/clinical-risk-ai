import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "../context/I18nContext";

const FEATURE_LABELS = {
  age: "Age",
  sex: "Sex",
  cp: "Chest Pain",
  trestbps: "Resting BP",
  chol: "Cholesterol",
  fbs: "Fasting Sugar >120",
  restecg: "Resting ECG",
  thalach: "Max Heart Rate",
  exang: "Exercise Angina",
  oldpeak: "ST Depression",
  slope: "ST Slope",
  ca: "Major Vessels (CA)",
  thal: "Thalassemia",
  pregnancies: "Pregnancies",
  glucose: "Glucose",
  blood_pressure: "Diastolic BP",
  skin_thickness: "Skin Thickness",
  insulin: "Insulin",
  bmi: "BMI",
  diabetes_pedigree: "Pedigree Score",
  bp: "Blood Pressure",
  sg: "Specific Gravity",
  al: "Albumin",
  su: "Sugar",
  bgr: "Blood Glucose",
  bu: "Blood Urea",
  sc: "Serum Creatinine",
  sod: "Sodium",
  pot: "Potassium",
  hemo: "Hemoglobin",
  pcv: "Packed Cell Vol",
  wc: "WBC Count",
  rc: "RBC Count",
};

function formatFeatureLabel(name = "") {
  if (FEATURE_LABELS[name]) return FEATURE_LABELS[name];
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const increases = item.impact >= 0;
  return (
    <div className="rounded-xl border border-white/15 bg-slate-950/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-md">
      <p className="font-bold text-white">{item.label}</p>
      <p className="mt-0.5 text-slate-300">
        Patient value: <span className="font-semibold text-white">{String(item.value)}</span>
      </p>
      <p
        className={`mt-0.5 font-bold ${
          increases ? "text-rose-300" : "text-emerald-300"
        }`}
      >
        SHAP: {increases ? "+" : ""}
        {item.impact.toFixed(4)} ({increases ? "Raises risk" : "Lowers risk"})
      </p>
    </div>
  );
}

function ShapBarShape(props) {
  const isPositive = props.payload?.impact >= 0;
  return (
    <Rectangle
      {...props}
      fill={isPositive ? "#fb7185" : "#34d399"}
      radius={4}
    />
  );
}

export default function ShapChart({ factors = [], height = 280 }) {
  const { t } = useI18n();
  if (!factors.length) {
    return (
      <p className="py-8 text-center text-sm text-slate-400">
        No SHAP feature attributions available.
      </p>
    );
  }

  const data = factors.map((f) => ({
    label: formatFeatureLabel(f.feature),
    feature: f.feature,
    impact: Number(f.impact),
    value: f.value,
  }));

  const maxAbs = Math.max(...data.map((d) => Math.abs(d.impact)), 0.1);
  const bound = Number((maxAbs * 1.15).toFixed(2));

  return (
    <div className="w-full">
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 6, right: 20, left: 12, bottom: 6 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" horizontal={false} />
            <XAxis
              type="number"
              domain={[-bound, bound]}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={122}
              tick={{ fontSize: 11, fill: "#cbd5e1" }}
              axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <ReferenceLine x={0} stroke="rgba(148,163,184,0.55)" strokeWidth={1.5} />
            <Bar dataKey="impact" shape={ShapBarShape} barSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
          {t("pred.higher")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
          {t("pred.lower")}
        </span>
      </div>
    </div>
  );
}
