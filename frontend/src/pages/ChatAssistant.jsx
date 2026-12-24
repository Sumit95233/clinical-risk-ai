import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertTriangle,
  FileText,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { analyzeChat } from "../api/client";
import RiskGauge from "../components/RiskGauge";
import ShapChart from "../components/ShapChart";

const QUICK_PROMPTS = [
  "Age 48, fasting glucose 168, BMI 32.4, diastolic BP 88, frequent urination and fatigue",
  "58yo male, resting BP 152, cholesterol 278, max heart rate 130, chest pain during walking",
  "Age 56, BP 90, serum creatinine 2.4, hemoglobin 10.1, albumin 3, swelling in ankles",
  "Mujhe 3 din se halka bukhar, gala kharab aur body ache hai — kya precautions loon?",
];

const MARKDOWN_COMPONENTS = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900">{children}</strong>
  ),
  h3: ({ children }) => (
    <h3 className="mb-1 mt-3 text-sm font-bold text-slate-900">{children}</h3>
  ),
};

export default function ChatAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  function handleFileChange(e) {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (picked.size > 5 * 1024 * 1024) {
      setError("File size must be 5 MB or less.");
      e.target.value = "";
      return;
    }
    setError("");
    setFile(picked);
  }

  async function sendMessage(textOverride = null) {
    const msg = (textOverride ?? input).trim();
    if (!msg && !file) return;

    const attachedName = file?.name || null;
    setMessages((prev) => [
      ...prev,
      { role: "user", text: msg || "Analyze attached lab report.", fileName: attachedName },
    ]);
    setInput("");
    setLoading(true);
    setError("");

    const fileToSend = file;
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";

    try {
      const data = await analyzeChat(msg, fileToSend);
      setMessages((prev) => [...prev, { role: "assistant", data }]);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "AI triage request failed. Check backend logs and GEMINI_API_KEY."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-teal-700">
          <Sparkles className="h-5 w-5" />
          <h2 className="text-lg font-bold text-slate-900">
            AI Symptom & Lab Report Assistant
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Describe symptoms in English, Hindi, or Hinglish—or attach a dummy /
          anonymised lab report (PDF, JPG, PNG, WebP up to 5 MB). When enough
          vitals are found, our trained ML + SHAP models run automatically.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(prompt)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-left text-[11px] text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              {prompt.slice(0, 62)}
              {prompt.length > 62 ? "..." : ""}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[340px] space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {!messages.length && !loading && (
          <div className="py-12 text-center text-sm text-slate-400">
            Start by picking a sample prompt above or uploading a lab report.
          </div>
        )}

        {messages.map((m, idx) =>
          m.role === "user" ? (
            <div key={idx} className="flex justify-end">
              <div className="max-w-xl rounded-2xl rounded-tr-sm bg-teal-600 px-4 py-3 text-sm text-white shadow-sm">
                <p>{m.text}</p>
                {m.fileName && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-teal-700 px-2 py-0.5 text-[11px]">
                    <FileText className="h-3 w-3" />
                    {m.fileName}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div key={idx} className="space-y-3 rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="font-semibold text-teal-700">
                  Clinical Triage Assistant
                </span>
                <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                  model: {m.data.model_used}
                </span>
              </div>

              {(m.data.extracted_symptoms?.length > 0 ||
                m.data.report_findings?.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {m.data.extracted_symptoms?.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-medium text-teal-800"
                    >
                      {s}
                    </span>
                  ))}
                  {m.data.report_findings?.map((f) => (
                    <span
                      key={f}
                      className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}

              <div className="leading-relaxed">
                <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                  {m.data.reply}
                </ReactMarkdown>
              </div>

              {m.data.ml_assessments?.map((assess) => (
                <div
                  key={assess.disease}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
                        Auto-triggered ML Model: {assess.disease}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {assess.provided_fields.length} provided ·{" "}
                        {assess.imputed_fields.length} median-imputed fields
                      </p>
                    </div>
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
                        factors={assess.prediction.top_factors.slice(0, 6)}
                        height={210}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                {m.data.disclaimer}
              </p>
            </div>
          )
        )}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
            Extracting clinical values, checking ML models & generating reply...
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
      >
        {file && (
          <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs text-teal-800">
            <FileText className="h-3.5 w-3.5" />
            <span className="max-w-xs truncate">{file.name}</span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="text-teal-700 hover:text-rose-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Attach PDF/Image Lab Report"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-teal-700"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe symptoms or lab values (e.g., glucose 168, BMI 32, fatigue)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
          />

          <button
            type="submit"
            disabled={loading || (!input.trim() && !file)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Analyze</span>
          </button>
        </div>
      </form>
    </div>
  );
}