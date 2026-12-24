export default function RiskGauge({
  percent = 0,
  tier = "Low",
  compact = false,
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const size = compact ? 112 : 168;
  const strokeWidth = compact ? 10 : 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  const palette =
    tier === "High"
      ? { stroke: "#e11d48", badge: "bg-rose-50 text-rose-700 border-rose-200" }
      : tier === "Moderate"
      ? { stroke: "#d97706", badge: "bg-amber-50 text-amber-700 border-amber-200" }
      : { stroke: "#059669", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="-rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-bold text-slate-900 ${
              compact ? "text-xl" : "text-3xl"
            }`}
          >
            {clamped.toFixed(1)}%
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            Risk Score
          </span>
        </div>
      </div>

      <span
        className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${palette.badge}`}
      >
        {tier} Risk
      </span>
    </div>
  );
}