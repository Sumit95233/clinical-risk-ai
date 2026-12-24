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
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const increases = item.impact >= 0;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">{item.label}</p>
      <p className="mt-0.5 text-slate-600">
        Patient value: <span className="font-medium">{String(item.value)}</span>
      </p>
      <p
        className={`mt-0.5 font-semibold ${
          increases ? "text-rose-600" : "text-emerald-600"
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
      fill={isPositive ? "#e11d48" : "#059669"}
      radius={4}
    />
  );
}

export default function ShapChart({ factors = [], height = 280 }) {
  if (!factors.length) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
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
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis
              type="number"
              domain={[-bound, bound]}
              tick={{ fontSize: 11, fill: "#64748b" }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={122}
              tick={{ fontSize: 11, fill: "#334155" }}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine x={0} stroke="#64748b" strokeWidth={1.5} />
            <Bar dataKey="impact" shape={ShapBarShape} barSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" />
          Pushes risk higher (+)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
          Pushes risk lower (−)
        </span>
      </div>
    </div>
  );
}