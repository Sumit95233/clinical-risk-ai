import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FileSearch,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { analyzeChat, transcribeAudio } from "../api/client";
import ClinicalReportCard from "../components/ClinicalReportCard";
import FamilyMemberPicker from "../components/FamilyMemberPicker";
import { useI18n } from "../context/useI18n";
import { getLanguageConfig } from "../data/languages";
import { isMediaRecorderSupported, startAudioSession } from "../utils/audioRecorder";
import { stopSpeaking } from "../utils/speech";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const QUICK_PROMPTS = [
  {
    label: "Diabetes Panel",
    text: "Age 48, fasting glucose 168 mg/dL, HbA1c 7.4%, BMI 32.4, diastolic BP 88, frequent urination and fatigue",
  },
  {
    label: "Cardiac / Lipid",
    text: "58yo male, resting BP 152/94, total cholesterol 278, LDL 182, max heart rate 130, chest discomfort when walking",
  },
  {
    label: "Kidney (CKD) Labs",
    text: "Age 56, BP 90, serum creatinine 2.4 mg/dL, blood urea 68, hemoglobin 10.1 g/dL, albumin 3+, ankle swelling",
  },
  {
    label: "Hinglish Fever Check",
    text: "Mujhe 3 din se halka bukhar, gala kharab aur body ache hai — kya precautions aur OTC medicine options hain?",
  },
];

const PROGRESS_STAGES = [
  "Reading lab report & clinical symptoms...",
  "Extracting biomarkers & checking reference ranges...",
  "Running calibrated ML + SHAP risk models...",
  "Preparing conditions, precautions, meds & spoken summary...",
];

export default function ChatAssistant({
  language = "hinglish",
  familyMembers = [],
  selectedMemberId = null,
  onSelectMember,
  onMemberAdded,
}) {
  const { t } = useI18n();
  const langCfg = getLanguageConfig(language);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const sessionRef = useRef(null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev + 1 < PROGRESS_STAGES.length ? prev + 1 : prev));
    }, 2600);
    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    return () => {
      sessionRef.current?.cancel();
      stopSpeaking();
    };
  }, []);

  function selectFile(picked) {
    if (!picked) return;
    if (!ALLOWED_TYPES.has(picked.type)) {
      setError("Unsupported file format. Please upload PDF, JPG, PNG, or WebP.");
      return;
    }
    if (picked.size > 5 * 1024 * 1024) {
      setError("File size must be 5 MB or less.");
      return;
    }
    setError("");
    setFile(picked);
    setPreviewUrl(picked.type.startsWith("image/") ? URL.createObjectURL(picked) : "");
  }

  function clearFile() {
    setFile(null);
    setPreviewUrl("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function toggleMic() {
    if (transcribing) return;
    if (listening) {
      setListening(false);
      setTranscribing(true);
      setError("");
      try {
        const audio = await sessionRef.current?.stop();
        sessionRef.current = null;
        if (audio?.blob && audio.blob.size >= 400) {
          const res = await transcribeAudio(audio.blob, audio.filename);
          if (res.transcript?.trim()) {
            setInput((prev) =>
              prev.trim() ? `${prev.trim()} ${res.transcript.trim()}` : res.transcript.trim()
            );
          }
        }
      } catch {
        setError("Voice transcription failed. Please try again.");
      } finally {
        setTranscribing(false);
      }
      return;
    }

    if (!isMediaRecorderSupported()) {
      setError("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      setError("");
      sessionRef.current = await startAudioSession();
      setListening(true);
    } catch {
      setError("Microphone permission denied.");
      setListening(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) selectFile(dropped);
  }

  async function sendMessage(textOverride = null) {
    const msg = (textOverride ?? input).trim();
    if (!msg && !file) return;

    const attachedName = file?.name || null;
    const fileToSend = file;

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        text: msg || "Analyze attached lab report and summarize disease risk, precautions, and medication options.",
        fileName: attachedName,
      },
    ]);
    setInput("");
    clearFile();
    setStageIdx(0);
    setLoading(true);
    setError("");

    try {
      const data = await analyzeChat(msg, fileToSend, language, selectedMemberId);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", data, sourceLang: language },
      ]);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Report analysis failed. Please check backend connectivity and GEMINI_API_KEY."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-fade-up">
      {/* Dark Frosted Upload & Composer Hero */}
      <section className="no-print dark-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[11px] font-bold text-teal-200">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              {t("chat.badge")}
            </div>
            <h2 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {t("chat.title")}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {t("chat.subtitle")}
            </p>
          </div>
          <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-teal-200">
            {langCfg.nativeName} · AI Voice
          </span>
        </div>

        {/* Optional Family Member Tag Strip */}
        {onSelectMember && (
          <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/25 px-3.5 py-2.5">
            <FamilyMemberPicker
              members={familyMembers}
              selectedId={selectedMemberId}
              onChange={onSelectMember}
              onMemberAdded={onMemberAdded}
              label="Save report for"
            />
          </div>
        )}

        {/* Drag-and-Drop Report Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`mt-4 rounded-2xl border-2 border-dashed p-5 text-center transition ${
            dragActive
              ? "border-teal-400 bg-teal-500/15"
              : file
              ? "border-teal-400/45 bg-teal-500/10"
              : "border-white/15 bg-black/25 hover:border-teal-400/40 hover:bg-teal-500/[0.06]"
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            onChange={(e) => selectFile(e.target.files?.[0])}
            className="hidden"
          />

          {file ? (
            <div className="flex flex-wrap items-center justify-center gap-4">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Report preview"
                  className="h-16 w-16 rounded-xl border border-white/15 object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                  <FileText className="h-7 w-7" />
                </span>
              )}
              <div className="text-left">
                <p className="max-w-xs truncate text-sm font-bold text-white">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400">
                  {(file.size / 1024).toFixed(1)} KB · Ready for clinical extraction
                </p>
              </div>
              <button
                type="button"
                onClick={clearFile}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
              >
                <X className="h-3.5 w-3.5" />
                {t("chat.remove")}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mx-auto flex flex-col items-center gap-1.5"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-400/25 bg-teal-500/15 text-teal-300 shadow-lg">
                <UploadCloud className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold text-white">
                {t("chat.dropTitle")}
              </span>
              <span className="text-[11px] text-slate-400">
                {t("chat.dropSub")}
              </span>
            </button>
          )}
        </div>

        {/* Message Composer with Inline Mic */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              disabled={transcribing}
              onClick={toggleMic}
              title="Speak in any language (Gemini AI auto-detect STT)"
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? "border-rose-400 bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.5)]"
                  : "border-white/15 bg-black/35 text-teal-300 hover:border-teal-400/50 hover:bg-teal-500/15"
              }`}
            >
              {transcribing ? (
                <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
              ) : listening ? (
                <MicOff className="h-5 w-5" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("chat.placeholder")}
              className="auth-input min-w-0 flex-1 rounded-xl border border-white/12 bg-black/35 px-3.5 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15 sm:px-4"
            />
          </div>
          <button
            type="submit"
            disabled={loading || (!input.trim() && !file)}
            className="btn-shimmer relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("chat.analyzing")}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {t("chat.analyze")}
              </>
            )}
          </button>
        </form>

        {/* Quick Sample Prompts */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500">{t("chat.trySample")}</span>
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(item.text)}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-teal-400/40 hover:bg-teal-500/15 hover:text-teal-200 disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Live Multi-Stage Progress */}
      {loading && (
        <div className="no-print flex items-center gap-3 rounded-2xl border border-teal-400/30 bg-teal-500/10 px-5 py-4 text-sm text-teal-100 backdrop-blur-md">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-teal-300" />
          <div>
            <p className="font-bold text-white">{t("chat.progressTitle")}</p>
            <p className="text-xs text-teal-200/90">{PROGRESS_STAGES[stageIdx]}</p>
          </div>
        </div>
      )}

      {/* Results Feed */}
      <div className="space-y-5">
        {!messages.length && !loading && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-black/20 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-400">
              <FileSearch className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-bold text-slate-200">
              {t("chat.emptyTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              {t("chat.emptySub")}
            </p>
          </div>
        )}

        {messages.map((m, idx) =>
          m.role === "user" ? (
            <div key={idx} className="no-print flex justify-end">
              <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-gradient-to-br from-teal-500 to-cyan-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
                <p>{m.text}</p>
                {m.fileName && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-black/20 px-2 py-0.5 text-[11px] font-medium">
                    <FileText className="h-3 w-3" />
                    {m.fileName}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <ClinicalReportCard
              key={idx}
              data={m.data}
              language={language}
              sourceLang={m.sourceLang || ""}
            />
          )
        )}
      </div>
    </div>
  );
}
