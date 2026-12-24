import { useI18n } from "../context/I18nContext";

export default function RiskGauge({
  percent = 0,
  tier = "Low",
  compact = false,
}) {
  const { t } = useI18n();
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const size = compact ? 112 : 168;
  const strokeWidth = compact ? 10 : 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  const palette =
    tier === "High"
      ? {
          stroke: "#fb7185",
          glow: "drop-shadow(0 0 10px rgba(251, 113, 133, 0.5))",
          badge: "bg-rose-500/15 text-rose-200 border-rose-400/35",
        }
      : tier === "Moderate"
      ? {
          stroke: "#fbbf24",
          glow: "drop-shadow(0 0 10px rgba(251, 191, 36, 0.45))",
          badge: "bg-amber-500/15 text-amber-200 border-amber-400/35",
        }
      : {
          stroke: "#34d399",
          glow: "drop-shadow(0 0 10px rgba(52, 211, 153, 0.45))",
          badge: "bg-emerald-500/15 text-emerald-200 border-emerald-400/35",
        };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="-rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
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
            style={{ filter: palette.glow }}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-extrabold text-white ${
              compact ? "text-xl" : "text-3xl"
            }`}
          >
            {clamped.toFixed(1)}%
          </span>
          <span className="text-[11px] font-medium text-slate-400">
            {t("pred.riskScore")}
          </span>
        </div>
      </div>

      <span
        className={`rounded-full border px-3 py-0.5 text-xs font-bold ${palette.badge}`}
      >
        {tier} Risk
      </span>
    </div>
  );
}
