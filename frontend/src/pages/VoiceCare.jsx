import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  FileText,
  Globe2,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { analyzeChat } from "../api/client";
import ClinicalReportCard from "../components/ClinicalReportCard";
import { getLanguageConfig, LANGUAGES, SYMPTOM_ICONS } from "../data/languages";
import {
  createRecognizer,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
} from "../utils/speech";

const WAVE_HEIGHTS = [16, 30, 22, 38, 26, 40, 20, 34, 18];

export default function VoiceCare({ language, onLanguageChange }) {
  const langCfg = getLanguageConfig(language);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [slowVoice, setSlowVoice] = useState(true);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [speechSupported] = useState(() => isSpeechRecognitionSupported());

  const recRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopSpeaking();
    };
  }, []);

  function toggleSymptom(sym) {
    setSelectedSymptoms((prev) =>
      prev.includes(sym.id) ? prev.filter((id) => id !== sym.id) : [...prev, sym.id]
    );
    // Gentle audio confirmation for low-literacy users
    if (autoSpeak && !selectedSymptoms.includes(sym.id)) {
      speakText(language === "hi-IN" ? sym.hi : sym.en, {
        lang: langCfg.ttsLang,
        rate: 0.95,
      });
    }
  }

  function startStopMic() {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      setInterim("");
      return;
    }

    stopSpeaking();
    setError("");
    if (!speechSupported) {
      setError(
        "Voice recognition is not supported in this browser. Please use Google Chrome / Edge, or tap the symptom icons below."
      );
      return;
    }

    const rec = createRecognizer({
      lang: langCfg.speechLang,
      onInterim: (txt) => setInterim(txt),
      onFinal: (chunk) => {
        setTranscript((prev) => (prev ? `${prev} ${chunk}` : chunk));
      },
      onError: (code) => {
        setListening(false);
        setInterim("");
        if (code === "not-allowed") {
          setError("Microphone permission denied. Please allow mic access in your browser.");
        } else if (code !== "aborted" && code !== "no-speech") {
          setError(`Voice input error (${code}). You can tap the symptom icons instead.`);
        }
      },
      onEnd: () => {
        setListening(false);
        setInterim("");
      },
    });

    if (!rec) return;
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Could not start microphone. Please try again.");
      setListening(false);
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

    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
    }

    setLoading(true);
    setError("");
    stopSpeaking();

    try {
      const data = await analyzeChat(combined, file, language);
      setResult(data);

      const spoken =
        data?.clinical_report?.voice_script ||
        data?.clinical_report?.summary ||
        data?.reply ||
        "";
      if (autoSpeak && spoken) {
        speakText(spoken, {
          lang: langCfg.ttsLang,
          rate: slowVoice ? 0.84 : 1.0,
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

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-up">
      {/* Emergency & Accessibility Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-100 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/25 text-rose-300">
            <PhoneCall className="h-4 w-4" />
          </span>
          <span className="font-semibold">{langCfg.ui.emergencyCall}</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="tel:108"
            className="rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-rose-400"
          >
            Call 108
          </a>
          <a
            href="tel:112"
            className="rounded-lg border border-rose-400/40 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-rose-100 transition hover:bg-white/10"
          >
            112
          </a>
        </div>
      </div>

      {/* Main Voice Hero Card */}
      <section className="no-print dark-glass relative overflow-hidden rounded-[28px] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-400/15 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-cyan-500/15 blur-[100px]" />

        {/* Language Picker Strip */}
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-200">
            <Globe2 className="h-3.5 w-3.5 text-teal-300" />
            Choose Your Language (अपनी भाषा चुनें)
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
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border-white/15 bg-white/5 text-slate-400"
              }`}
            >
              {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {langCfg.ui.autoSpeak}
            </button>
            <button
              type="button"
              onClick={() => setSlowVoice((v) => !v)}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              Speed: {slowVoice ? "Slow (Easy)" : "Normal"}
            </button>
          </div>
        </div>

        <div className="relative mt-3 flex flex-wrap gap-2">
          {LANGUAGES.map((l) => {
            const active = language === l.code;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => onLanguageChange(l.code)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "border-teal-400/60 bg-gradient-to-r from-teal-500/30 to-cyan-500/25 text-white shadow-[0_0_20px_rgba(45,212,191,0.2)]"
                    : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-teal-400/30 hover:bg-white/[0.08]"
                }`}
              >
                {l.nativeName}
                <span className="ml-1.5 text-[10px] font-medium opacity-70">{l.label}</span>
              </button>
            );
          })}
        </div>

        {/* Center Voice Orb & Camera CTA */}
        <div className="relative mt-8 grid items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col items-center text-center lg:col-span-5">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {langCfg.ui.voiceTitle}
            </h2>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-300 sm:text-sm">
              {langCfg.ui.voiceSubtitle}
            </p>

            {/* Giant Pulsing Voice Orb */}
            <div className="relative my-7 flex h-36 w-36 items-center justify-center">
              {listening && (
                <>
                  <span className="animate-voice-ring absolute inset-0 rounded-full border-2 border-teal-400/70" />
                  <span className="animate-voice-ring-delay absolute inset-0 rounded-full border-2 border-cyan-400/60" />
                </>
              )}
              <button
                type="button"
                onClick={startStopMic}
                className={`relative flex h-28 w-28 flex-col items-center justify-center rounded-full shadow-2xl transition-all duration-300 ${
                  listening
                    ? "scale-105 bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-[0_0_45px_rgba(244,63,94,0.55)]"
                    : "bg-gradient-to-br from-teal-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_42px_rgba(45,212,191,0.45)] hover:scale-105"
                }`}
                aria-label={listening ? "Stop recording" : "Start voice recording"}
              >
                {listening ? <MicOff className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
              </button>
            </div>

            {listening ? (
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-9 items-center gap-1">
                  {WAVE_HEIGHTS.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}px`, animationDelay: `${i * 0.08}s` }}
                      className="animate-wave-bar w-1.5 rounded-full bg-gradient-to-t from-teal-400 to-cyan-300"
                    />
                  ))}
                </div>
                <p className="text-sm font-bold text-teal-300">{langCfg.ui.listening}</p>
              </div>
            ) : (
              <p className="text-sm font-bold text-slate-200">{langCfg.ui.tapToSpeak}</p>
            )}

            {/* Big Camera / Photo Report Upload Button */}
            <div className="mt-5 w-full max-w-xs space-y-2.5">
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
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-3 text-sm font-bold text-cyan-100 transition hover:bg-cyan-500/20"
              >
                <Camera className="h-5 w-5 text-cyan-300" />
                {langCfg.ui.cameraBtn}
              </button>

              {file && (
                <div className="flex items-center gap-3 rounded-xl border border-teal-400/30 bg-slate-950/70 p-2.5 text-left">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Lab report preview"
                      className="h-11 w-11 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300">
                      <FileText className="h-5 w-5" />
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
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Transcript + Visual Symptom Icon Picker */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold text-teal-200">
                  Your Spoken / Typed Message ({langCfg.nativeName})
                </span>
                {transcript && (
                  <button
                    type="button"
                    onClick={() => setTranscript("")}
                    className="text-[11px] font-semibold text-slate-400 hover:text-rose-300"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={interim ? `${transcript}${transcript ? " " : ""}${interim}` : transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Bol kar batayein ya yahan likhein... (e.g., मुझे 3 दिन से बुखार और खाँसी है)"
                className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
              />
            </div>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-200">{langCfg.ui.tapSymptoms}</p>
                {selectedSymptoms.length > 0 && (
                  <span className="rounded-full border border-teal-400/30 bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
                    {selectedSymptoms.length} {langCfg.ui.selected}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {SYMPTOM_ICONS.map((sym) => {
                  const active = selectedSymptoms.includes(sym.id);
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-2xl border p-3 text-center transition ${
                        active
                          ? sym.urgent
                            ? "border-rose-400/70 bg-rose-500/20 text-white shadow-[0_0_20px_rgba(244,63,94,0.25)]"
                            : "border-teal-400/70 bg-teal-500/20 text-white shadow-[0_0_20px_rgba(45,212,191,0.22)]"
                          : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-teal-400/35 hover:bg-white/[0.08]"
                      }`}
                    >
                      <span className="text-2xl leading-none" role="img" aria-label={sym.en}>
                        {sym.emoji}
                      </span>
                      <span className="text-[11px] font-bold leading-tight">{sym.hi}</span>
                      <span className="text-[10px] text-slate-400">{sym.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading || !hasInput}
              onClick={handleAnalyze}
              className="btn-shimmer relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 px-6 py-4 text-base font-extrabold text-slate-950 shadow-[0_12px_34px_-8px_rgba(45,212,191,0.55)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Analyzing & preparing spoken guidance...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  {langCfg.ui.analyzeBtn} ({langCfg.nativeName})
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Spoken Clinical Report Output */}
      {result && <ClinicalReportCard data={result} language={language} autoReadBadge={autoSpeak} />}
    </div>
  );
}
