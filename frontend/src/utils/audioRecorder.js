// High-accuracy microphone recording via MediaRecorder + live AudioContext waveform levels.
// Audio is sent to Gemini multimodal STT on the backend so ANY language, accent, or
// mixed-language medical term is transcribed accurately with ZERO manual locale selection.

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported?.(candidate)) {
      return candidate;
    }
  }
  return "";
}

function extensionForMime(mime = "") {
  if (mime.includes("mp4")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("wav")) return "wav";
  return "webm";
}

export function isMediaRecorderSupported() {
  return Boolean(
    typeof window !== "undefined" &&
      navigator?.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== "undefined"
  );
}

export async function startAudioSession({ onLevels, barCount = 12 } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const mimeType = pickMimeType();
  const options = mimeType ? { mimeType } : undefined;
  const recorder = new MediaRecorder(stream, options);
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  // Real-time audio level visualizer
  let audioCtx = null;
  let rafId = 0;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (AudioCtx && onLevels) {
    try {
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const levels = [];
        const step = Math.max(1, Math.floor(data.length / barCount));
        for (let i = 0; i < barCount; i++) {
          const val = data[i * step] || 0;
          levels.push(Math.max(0.14, Math.min(1, val / 180)));
        }
        onLevels(levels);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch {
      // Visualizer optional
    }
  }

  recorder.start(250);

  return {
    stop: () =>
      new Promise((resolve) => {
        if (rafId) cancelAnimationFrame(rafId);
        const cleanup = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (audioCtx) {
            audioCtx.close().catch(() => {});
          }
        };

        if (recorder.state === "inactive") {
          cleanup();
          resolve(null);
          return;
        }

        recorder.onstop = () => {
          const actualMime = (recorder.mimeType || mimeType || "audio/webm").split(";")[0];
          const blob = new Blob(chunks, { type: actualMime });
          const filename = `voice.${extensionForMime(actualMime)}`;
          cleanup();
          resolve({ blob, mimeType: actualMime, filename });
        };

        recorder.stop();
      }),
    cancel: () => {
      if (rafId) cancelAnimationFrame(rafId);
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        // ignore
      }
      stream.getTracks().forEach((t) => t.stop());
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    },
  };
}
