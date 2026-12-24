import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  Loader2,
  Mic,
  PhoneCall,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { analyzeChat, transcribeAudio, translateContent } from "../api/client";
import ClinicalReportCard from "../components/ClinicalReportCard";
import FamilyMemberPicker from "../components/FamilyMemberPicker";
import { useI18n } from "../context/useI18n";
import { getLanguageConfig, SYMPTOM_ICONS } from "../data/languages";
import { isMediaRecorderSupported, startAudioSession } from "../utils/audioRecorder";
import { speakText, stopSpeaking } from "../utils/speech";

const DEFAULT_LEVELS = Array.from({ length: 14 }, () => 0.16);

function formatTimer(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VoiceCare({
  language,
  familyMembers = [],
  selectedMemberId = null,
  onSelectMember,
  onMemberAdded,
}) {
  const { t } = useI18n();
  const langCfg = getLanguageConfig(language);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [transcript, setTranscript] = useState("");
  const [originTranscript, setOriginTranscript] = useState("");
  const [originLang, setOriginLang] = useState("");
  const [showOrigTranscript, setShowOrigTranscript] = useState(false);
  const [translatingText, setTranslatingText] = useState(false);
  const [detected, setDetected] = useState(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [levels, setLevels] = useState(DEFAULT_LEVELS);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [slowVoice, setSlowVoice] = useState(true);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [resultLang, setResultLang] = useState("");

  const sessionRef = useRef(null);
  const fileRef = useRef(null);
  const transcriptCacheRef = useRef(new Map());

  // Live-translate patient's spoken transcript whenever top Navbar language changes!
  useEffect(() => {
    const cleanOrig = originTranscript.trim();
    if (!cleanOrig || !language || language === "auto") return;
    if (originLang && originLang === language) {
      let active = true;
      queueMicrotask(() => {
        if (active) {
          setTranscript(originTranscript);
          setTranslatingText(false);
          setShowOrigTranscript(false);
        }
      });
      return () => {
        active = false;
      };
    }

    const cacheKey = `${language}:${cleanOrig}`;
    const hit = transcriptCacheRef.current.get(cacheKey);
    if (hit) {
      let active = true;
      queueMicrotask(() => {
        if (active) {
          setTranscript(hit);
          setTranslatingText(false);
          setShowOrigTranscript(false);
        }
      });
      return () => {
        active = false;
      };
    }

    let active = true;
    queueMicrotask(() => {
      if (active) setTranslatingText(true);
    });
    translateContent({
      target_language: language,
      transcript: cleanOrig,
    })
      .then((res) => {
        if (!active) return;
        const translated = (res.transcript || cleanOrig).trim();
        transcriptCacheRef.current.set(cacheKey, translated);
        setTranscript(translated);
        setShowOrigTranscript(false);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setTranslatingText(false);
      });

    return () => {
      active = false;
    };
  }, [language, originTranscript, originLang]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      setRecSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => {
      sessionRef.current?.cancel();
      stopSpeaking();
    };
  }, []);

  function toggleSymptom(sym) {
    const adding = !selectedSymptoms.includes(sym.id);
    setSelectedSymptoms((prev) =>
      adding ? [...prev, sym.id] : prev.filter((id) => id !== sym.id)
    );
    if (autoSpeak && adding) {
      speakText(t(`sym.${sym.id}`, sym.en), {
        lang: langCfg.ttsLang,
        rate: 0.95,
      });
    }
  }

  async function toggleRecording() {
    if (transcribing) return;

    if (recording) {
      setRecording(false);
      setLevels(DEFAULT_LEVELS);
      setTranscribing(true);
      setError("");
      try {
        const audio = await sessionRef.current?.stop();
        sessionRef.current = null;
        if (!audio || !audio.blob || audio.blob.size < 400) {
          setError("No clear audio captured. Please speak for at least 1–2 seconds.");
          return;
        }
        const res = await transcribeAudio(audio.blob, audio.filename);
        if (res.transcript?.trim()) {
          const spoken = res.transcript.trim();
          const nextOrig = originTranscript.trim()
            ? `${originTranscript.trim()} ${spoken}`
            : spoken;
          setOriginTranscript(nextOrig);
          setOriginLang(res.detected_bcp47 || "");
          setTranscript(nextOrig);
          setShowOrigTranscript(false);
          setDetected({
            language: res.detected_language,
            bcp47: res.detected_bcp47,
            model: res.model_used,
          });
        } else {
          setError("Could not hear clear speech. Please speak a little closer to the mic.");
        }
      } catch (err) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Voice transcription failed. Please check backend connection and try again."
        );
      } finally {
        setTranscribing(false);
      }
      return;
    }

    stopSpeaking();
    setError("");
    if (!isMediaRecorderSupported()) {
      setError("Microphone recording requires Chrome, Edge, or Safari.");
      return;
    }
    try {
      setRecSeconds(0);
      const session = await startAudioSession({
        barCount: 14,
        onLevels: (lvl) => setLevels(lvl),
      });
      sessionRef.current = session;
      setRecording(true);
    } catch {
      setError("Microphone access denied. Please allow microphone permission.");
      setRecording(false);
    }
  }

  function handleFilePick(picked) {
    if (!picked) return;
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

  async function handleAnalyze() {
    const symptomTexts = selectedSymptoms
      .map((id) => SYMPTOM_ICONS.find((s) => s.id === id)?.prompt)
      .filter(Boolean);

    const combined = [
      transcript.trim(),
      symptomTexts.length ? `Selected symptoms: ${symptomTexts.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join(". ");

    if (!combined && !file) {
      setError("Speak into the mic, tap any symptom icon, or attach a lab report photo first.");
      return;
    }

    if (recording) {
      sessionRef.current?.cancel();
      sessionRef.current = null;
      setRecording(false);
      setLevels(DEFAULT_LEVELS);
    }

    setLoading(true);
    setError("");
    stopSpeaking();

    try {
      const responseLang = language === "auto" && detected?.language ? "auto" : language;
      const data = await analyzeChat(combined, file, responseLang, selectedMemberId);
      setResult(data);
      setResultLang(
        responseLang === "auto" ? detected?.bcp47 || "en-IN" : responseLang
      );

      const spoken =
        data?.clinical_report?.voice_script ||
        data?.clinical_report?.summary ||
        data?.reply ||
        "";
      const ttsLocale =
        language === "auto" ? detected?.bcp47 || "en-IN" : langCfg.ttsLang;
      if (autoSpeak && spoken) {
        speakText(spoken, {
          lang: ttsLocale,
          rate: slowVoice ? 0.85 : 1.0,
        });
      }
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Analysis failed. Please check backend server connectivity."
      );
    } finally {
      setLoading(false);
    }
  }

  const hasInput = Boolean(transcript.trim() || selectedSymptoms.length || file);
  const effectiveCardLang = language === "auto" ? detected?.bcp47 || "en-IN" : language;

  return (
    <div className="mx-auto max-w-6xl space-y-4 animate-fade-up">
      {/* Sleek Compact Emergency Strip */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-rose-400/20 bg-gradient-to-r from-rose-500/12 via-rose-500/8 to-transparent px-4 py-2 text-xs text-rose-100 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-500/25 text-rose-300">
            <PhoneCall className="h-3.5 w-3.5" />
          </span>
          <span className="font-semibold">{t("voice.emergencyCall")}</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="tel:108"
            className="rounded-lg bg-rose-500 px-3 py-1 text-[11px] font-extrabold text-white shadow-[0_0_16px_rgba(244,63,94,0.35)] transition hover:bg-rose-400"
          >
            {t("voice.call108")}
          </a>
          <a
            href="tel:112"
            className="rounded-lg border border-rose-400/35 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-rose-100 transition hover:bg-white/10"
          >
            112
          </a>
        </div>
      </div>

      {/* Flagship Studio Voice Console (Fits cleanly on 1 desktop screen!) */}
      <section className="no-print dark-glass relative overflow-hidden rounded-3xl p-4 sm:rounded-[28px] sm:p-6">
        {/* Specular top beam */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/65 to-transparent" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-400/16 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-500/14 blur-[120px]" />

        {/* Clean Top Utility Strip */}
        <div className="relative flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] pb-3.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-400/[0.08] px-3 py-1 text-[11px] font-bold text-teal-200">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-300 shadow-[0_0_8px_#5eead4]" />
            {t("voice.badge")}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAutoSpeak((v) => !v);
                if (autoSpeak) stopSpeaking();
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                autoSpeak
                  ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200 shadow-[0_0_14px_rgba(52,211,153,0.18)]"
                  : "border-white/12 bg-white/5 text-slate-400"
              }`}
            >
              {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {t("voice.autoSpeak")}
            </button>
            <button
              type="button"
              onClick={() => setSlowVoice((v) => !v)}
              className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/[0.08]"
            >
              {slowVoice ? t("voice.speedSlow") : t("voice.speedNormal")}
            </button>
          </div>
        </div>

        {/* Optional Family Member Tag Strip */}
        {onSelectMember && (
          <div className="relative mt-3.5 border-b border-white/[0.06] pb-3">
            <FamilyMemberPicker
              members={familyMembers}
              selectedId={selectedMemberId}
              onChange={onSelectMember}
              onMemberAdded={onMemberAdded}
              label="Patient profile"
            />
          </div>
        )}

        {/* Main Studio Grid */}
        <div className="relative mt-5 grid items-center gap-6 lg:grid-cols-12">
          {/* Left: Precision Orbital Voice Studio */}
          <div className="flex flex-col items-center text-center lg:col-span-5">
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-[28px]">
              {t("voice.title")}
            </h2>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-300/90">
              {t("voice.subtitle")}
            </p>

            {/* 3-Layer Orbital Mic Orb */}
            <div className="relative my-5 flex h-44 w-44 items-center justify-center">
              {/* Outer diffuse aurora halo */}
              <div
                className={`pointer-events-none absolute inset-4 rounded-full blur-2xl transition-all duration-500 ${
                  recording
                    ? "bg-rose-500/40 scale-110"
                    : transcribing
                    ? "bg-cyan-400/35"
                    : "bg-teal-400/30"
                }`}
              />

              {/* Rotating dashed telemetry ring */}
              <svg
                className={`pointer-events-none absolute inset-0 h-full w-full ${
                  recording ? "animate-spin" : "animate-spin-slow"
                }`}
                viewBox="0 0 180 180"
                fill="none"
                style={{ animationDuration: recording ? "5s" : "18s" }}
              >
                <circle
                  cx="90"
                  cy="90"
                  r="82"
                  stroke={recording ? "rgba(251,113,133,0.5)" : "rgba(94,234,212,0.3)"}
                  strokeWidth="1.25"
                  strokeDasharray="6 10"
                />
                <circle
                  cx="90"
                  cy="90"
                  r="70"
                  stroke={recording ? "rgba(251,146,60,0.45)" : "rgba(34,211,238,0.22)"}
                  strokeWidth="1"
                  strokeDasharray="24 44"
                />
              </svg>

              {recording && (
                <>
                  <span className="animate-voice-ring absolute h-28 w-28 rounded-full border-2 border-rose-400/75" />
                  <span className="animate-voice-ring-delay absolute h-28 w-28 rounded-full border-2 border-orange-400/60" />
                </>
              )}

              <button
                type="button"
                disabled={transcribing}
                onClick={toggleRecording}
                className={`relative flex h-28 w-28 items-center justify-center rounded-full ring-1 ring-white/25 transition-all duration-300 ${
                  recording
                    ? "scale-105 bg-gradient-to-br from-rose-500 via-orange-500 to-amber-400 text-white shadow-[0_0_55px_rgba(244,63,94,0.65)]"
                    : transcribing
                    ? "bg-slate-900/90 text-cyan-300 shadow-[0_0_40px_rgba(34,211,238,0.35)]"
                    : "bg-gradient-to-br from-teal-300 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_50px_rgba(45,212,191,0.5)] hover:scale-105 hover:shadow-[0_0_65px_rgba(45,212,191,0.7)]"
                }`}
                aria-label={recording ? "Stop recording" : "Start recording"}
              >
                {transcribing ? (
                  <Loader2 className="h-9 w-9 animate-spin" />
                ) : recording ? (
                  <Square className="h-8 w-8 fill-current" />
                ) : (
                  <Mic className="h-10 w-10 stroke-[2.2]" />
                )}
              </button>
            </div>

            {/* Live Reactive Visualizer / Status */}
            {recording ? (
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-9 items-center gap-1">
                  {levels.map((lvl, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${Math.round(7 + lvl * 28)}px` }}
                      className="w-1.5 rounded-full bg-gradient-to-t from-rose-500 via-orange-400 to-amber-200 transition-all duration-75"
                    />
                  ))}
                </div>
                <p className="text-xs font-extrabold tabular-nums text-rose-300">
                  {t("voice.recording")} · {formatTimer(recSeconds)}
                </p>
                <p className="text-[11px] text-slate-400">{t("voice.stopHint")}</p>
              </div>
            ) : transcribing ? (
              <p className="text-xs font-bold text-cyan-300">{t("voice.transcribing")}</p>
            ) : (
              <p className="text-xs font-bold text-slate-200">{t("voice.tapToSpeak")}</p>
            )}

            {/* Camera / Lab Report Upload */}
            <div className="mt-4 w-full max-w-xs space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,application/pdf"
                capture="environment"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-cyan-500/12 to-teal-500/10 px-4 py-2.5 text-xs font-bold text-cyan-100 shadow-inner transition hover:border-cyan-300/50 hover:from-cyan-500/20 hover:to-teal-500/18"
              >
                <Camera className="h-4 w-4 text-cyan-300" />
                {t("voice.cameraBtn")}
              </button>

              {file && (
                <div className="flex items-center gap-2.5 rounded-xl border border-teal-400/30 bg-slate-950/75 p-2 text-left">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Lab report preview"
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300">
                      <FileText className="h-4 w-4" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{file.name}</p>
                    <p className="text-[10px] text-slate-400">{(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFile}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Transcript Console + Glass Symptom Icon Grid + CTA */}
          <div className="space-y-3.5 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5 shadow-inner">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-teal-200">{t("voice.messageLabel")}</span>
                  {detected && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      {t("voice.detected")}: {detected.language}
                    </span>
                  )}
                  {translatingText && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {langCfg.nativeName}...
                    </span>
                  )}
                  {!translatingText && originTranscript && originLang !== language && language !== "auto" && (
                    <button
                      type="button"
                      onClick={() => setShowOrigTranscript((v) => !v)}
                      className="rounded-full border border-teal-400/30 bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-200 hover:bg-teal-500/25"
                    >
                      {showOrigTranscript ? langCfg.nativeName : "Original"}
                    </button>
                  )}
                </div>
                {(transcript || originTranscript) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTranscript("");
                      setOriginTranscript("");
                      setOriginLang("");
                      setShowOrigTranscript(false);
                      setDetected(null);
                    }}
                    className="text-[11px] font-semibold text-slate-400 hover:text-rose-300"
                  >
                    {t("voice.clear")}
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                value={showOrigTranscript ? originTranscript : transcript}
                onChange={(e) => {
                  setShowOrigTranscript(false);
                  setTranscript(e.target.value);
                  setOriginTranscript(e.target.value);
                  setOriginLang(language === "auto" ? "" : language);
                }}
                placeholder={t("voice.placeholder")}
                className="w-full resize-none rounded-xl border border-white/[0.08] bg-slate-950/65 px-3.5 py-2 text-sm leading-relaxed text-white placeholder-slate-500 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
              />
              <p className="mt-1 text-[10px] text-slate-400/90">{t("voice.tip")}</p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-200">{t("voice.tapSymptoms")}</p>
                {selectedSymptoms.length > 0 && (
                  <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
                    {selectedSymptoms.length} {t("voice.selected")}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {SYMPTOM_ICONS.map((sym) => {
                  const active = selectedSymptoms.includes(sym.id);
                  const label = t(`sym.${sym.id}`, sym.en);
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-2.5 text-center ${
                        active
                          ? sym.urgent
                            ? "border border-rose-400/75 bg-gradient-to-b from-rose-500/25 to-rose-500/10 text-white shadow-[0_0_22px_rgba(244,63,94,0.28)]"
                            : "border border-teal-400/75 bg-gradient-to-b from-teal-500/25 to-cyan-500/10 text-white shadow-[0_0_22px_rgba(45,212,191,0.24)]"
                          : "symptom-tile text-slate-200"
                      }`}
                    >
                      {sym.urgent && !active && (
                        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-400/80" />
                      )}
                      {active && (
                        <span
                          className={`absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full ${
                            sym.urgent ? "bg-rose-400 text-slate-950" : "bg-teal-300 text-slate-950"
                          }`}
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                      <span className="text-[22px] leading-none" role="img" aria-label={label}>
                        {sym.emoji}
                      </span>
                      <span className="text-[11px] font-bold leading-snug">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading || transcribing || !hasInput}
              onClick={handleAnalyze}
              className="btn-shimmer relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_12px_34px_-8px_rgba(45,212,191,0.55)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {t("voice.analyzing")}
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  {t("voice.analyzeBtn")}
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {result && (
        <ClinicalReportCard
          data={result}
          language={effectiveCardLang}
          sourceLang={resultLang}
          autoReadBadge={autoSpeak}
        />
      )}
    </div>
  );
}
