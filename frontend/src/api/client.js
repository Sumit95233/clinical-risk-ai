import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // Handles Render cold start & Gemini latency
});

export const checkHealth = () => api.get("/api/v1/health").then((r) => r.data);

export const getMetadata = () =>
  api.get("/api/v1/predict/metadata").then((r) => r.data);

export const predictDisease = (disease, payload) =>
  api.post(`/api/v1/predict/${disease}`, payload).then((r) => r.data);

export const getHistory = (disease = "", limit = 50) => {
  const params = { limit };
  if (disease) params.disease = disease;
  return api.get("/api/v1/history", { params }).then((r) => r.data);
};

export const deleteHistory = (id) =>
  api.delete(`/api/v1/history/${id}`).then((r) => r.data);

export const analyzeChat = (message, file = null) => {
  const formData = new FormData();
  formData.append("message", message);
  if (file) formData.append("report", file);
  // Do not manually set Content-Type; Axios adds the multipart boundary
  return api.post("/api/v1/chat/analyze", formData).then((r) => r.data);
};