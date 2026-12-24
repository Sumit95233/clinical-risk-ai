// Browser Web Speech API helpers (Speech-to-Text + Text-to-Speech)
// Works cleanly in Chrome, Edge, Android Chrome, and Safari with safe fallbacks.

export function isSpeechRecognitionSupported() {
  return Boolean(
    typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function isTtsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function createRecognizer({ lang = "hi-IN", onInterim, onFinal, onError, onEnd }) {
  const SpeechRec =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
  if (!SpeechRec) return null;

  const rec = new SpeechRec();
  rec.lang = lang;
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  rec.onresult = (event) => {
    let interim = "";
    let finalChunk = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const text = event.results[i][0]?.transcript || "";
      if (event.results[i].isFinal) {
        finalChunk += text + " ";
      } else {
        interim += text;
      }
    }
    if (finalChunk && onFinal) onFinal(finalChunk.trim());
    if (onInterim) onInterim(interim.trim());
  };

  rec.onerror = (event) => {
    if (onError) onError(event?.error || "speech-error");
  };

  rec.onend = () => {
    if (onEnd) onEnd();
  };

  return rec;
}

function pickVoice(langCode = "hi-IN") {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const target = langCode.toLowerCase();
  const base = target.split("-")[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === target) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base)) ||
    voices.find((v) => v.lang.toLowerCase().includes("en-in")) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
    voices[0]
  );
}

function splitIntoChunks(text = "", maxLen = 190) {
  const cleaned = String(text || "")
    .replace(/[#*_`>~]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks = [];
  let buf = "";
  for (const s of sentences) {
    if ((buf + " " + s).trim().length <= maxLen) {
      buf = (buf + " " + s).trim();
    } else {
      if (buf) chunks.push(buf);
      if (s.length > maxLen) {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        buf = "";
      } else {
        buf = s;
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function stopSpeaking() {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synth cancel errors on restricted browsers
  }
}

export function speakText(text, { lang = "hi-IN", rate = 0.92, onEnd, onError } = {}) {
  if (!isTtsSupported()) {
    if (onError) onError("tts-unsupported");
    return false;
  }
  stopSpeaking();
  const chunks = splitIntoChunks(text);
  if (!chunks.length) {
    if (onEnd) onEnd();
    return false;
  }

  const voice = pickVoice(lang);
  chunks.forEach((chunk, idx) => {
    const utter = new SpeechSynthesisUtterance(chunk);
    utter.lang = voice?.lang || lang;
    if (voice) utter.voice = voice;
    utter.rate = rate;
    utter.pitch = 1.0;
    if (idx === chunks.length - 1) {
      utter.onend = () => {
        if (onEnd) onEnd();
      };
    }
    utter.onerror = () => {
      if (onError) onError("tts-error");
    };
    window.speechSynthesis.speak(utter);
  });
  return true;
}
