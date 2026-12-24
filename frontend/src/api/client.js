import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://127.0.0.1:8000";

const TOKEN_KEY = "clinical_risk_ai_token";

let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000, // Handles Render cold start & multimodal Gemini lab report analysis
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthRoute = url.includes("/api/v1/auth/login") || url.includes("/api/v1/auth/register");
    if (error.response?.status === 401 && !isAuthRoute && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

// Public endpoints
export const checkHealth = () => api.get("/api/v1/health").then((r) => r.data);
export const getMetadata = () => api.get("/api/v1/predict/metadata").then((r) => r.data);

export const translateUiStrings = (targetLanguage, strings) =>
  api
    .post("/api/v1/i18n/translate", {
      target_language: targetLanguage,
      strings,
    })
    .then((r) => r.data);

export const translateContent = (payload) =>
  api.post("/api/v1/i18n/translate-content", payload).then((r) => r.data);

// Auth endpoints
export const registerUser = (payload) =>
  api.post("/api/v1/auth/register", payload).then((r) => r.data);

export const loginUser = (payload) =>
  api.post("/api/v1/auth/login", payload).then((r) => r.data);

export const getMe = () => api.get("/api/v1/auth/me").then((r) => r.data);

export const updateMe = (payload) =>
  api.patch("/api/v1/auth/me", payload).then((r) => r.data);

// Prediction endpoints (auth required)
export const predictDisease = (disease, payload) =>
  api.post(`/api/v1/predict/${disease}`, payload).then((r) => r.data);

export const getHistory = (disease = "", limit = 50) => {
  const params = { limit };
  if (disease) params.disease = disease;
  return api.get("/api/v1/history", { params }).then((r) => r.data);
};

export const deleteHistory = (id) =>
  api.delete(`/api/v1/history/${id}`).then((r) => r.data);

// AI Report Analyzer, Voice Care & Chat endpoints (auth required)
export const transcribeAudio = (audioBlob, filename = "voice.webm") => {
  const formData = new FormData();
  formData.append("audio", audioBlob, filename);
  return api.post("/api/v1/chat/transcribe", formData).then((r) => r.data);
};

export const analyzeChat = (message, file = null, language = "auto") => {
  const formData = new FormData();
  formData.append("message", message);
  formData.append("language", language);
  if (file) formData.append("report", file);
  return api.post("/api/v1/chat/analyze", formData).then((r) => r.data);
};

export const getReportHistory = (limit = 30) =>
  api.get("/api/v1/chat/history", { params: { limit } }).then((r) => r.data);

export const deleteReportHistory = (id) =>
  api.delete(`/api/v1/chat/history/${id}`).then((r) => r.data);
