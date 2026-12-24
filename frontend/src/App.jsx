import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  checkHealth,
  getMe,
  getMetadata,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "./api/client";
import AuthPage from "./components/AuthPage";
import Navbar from "./components/Navbar";
import ProfileModal from "./components/ProfileModal";
import ChatAssistant from "./pages/ChatAssistant";
import History from "./pages/History";
import Home from "./pages/Home";
import Predict from "./pages/Predict";

const PROTECTED_TABS = new Set(["chat", "predict", "history"]);

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [pendingTab, setPendingTab] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authNotice, setAuthNotice] = useState("");
  const [selectedDisease, setSelectedDisease] = useState("heart");
  const [apiStatus, setApiStatus] = useState("checking");
  const [metadata, setMetadata] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(() => !getStoredToken());
  const [showProfile, setShowProfile] = useState(false);

  const handleLogout = useCallback((notice = "") => {
    setStoredToken("");
    setUser(null);
    setShowProfile(false);
    if (notice) {
      setAuthNotice(notice);
      setActiveTab("auth");
      setAuthMode("login");
    } else {
      setAuthNotice("");
      setActiveTab("home");
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout("Your session expired. Please sign in again.");
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((res) => {
        if (active) setApiStatus(res.status === "ok" ? "ok" : "error");
      })
      .catch(() => {
        if (active) setApiStatus("error");
      });

    getMetadata()
      .then((res) => {
        if (active) setMetadata(res);
      })
      .catch(() => {});

    const token = getStoredToken();
    if (token) {
      getMe()
        .then((me) => {
          if (active) setUser(me);
        })
        .catch(() => {
          if (active) setStoredToken("");
        })
        .finally(() => {
          if (active) setAuthReady(true);
        });
    }

    return () => {
      active = false;
    };
  }, []);

  function navigate(tab) {
    if (PROTECTED_TABS.has(tab) && !user) {
      setPendingTab(tab);
      setAuthNotice("Please sign in or create an account to continue.");
      setAuthMode("login");
      setActiveTab("auth");
      return;
    }
    setAuthNotice("");
    setActiveTab(tab);
  }

  function handleSelectDisease(disease) {
    setSelectedDisease(disease);
    navigate("predict");
  }

  function handleOpenAuth(mode = "login") {
    setPendingTab(null);
    setAuthNotice("");
    setAuthMode(mode);
    setActiveTab("auth");
  }

  function handleAuthSuccess(res) {
    setStoredToken(res.access_token);
    setUser(res.user);
    setAuthNotice("");
    const dest = pendingTab || "home";
    setPendingTab(null);
    setActiveTab(dest);
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm font-medium text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading Clinical Risk AI...
      </div>
    );
  }

  if (!user) {
    return (
      <main className="auth-backdrop flex min-h-screen flex-col items-center justify-center px-4 py-5 sm:px-6">
        {/* Ambient lighting layers */}
        <div className="auth-grid pointer-events-none absolute inset-0" />
        <div className="animate-orb pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-teal-500/20 blur-[110px]" />
        <div className="animate-orb-slow pointer-events-none absolute -right-24 bottom-8 h-96 w-96 rounded-full bg-cyan-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-[130px]" />

        {/* Subtle ambient ECG waveform across lower backdrop */}
        <svg
          className="pointer-events-none absolute bottom-6 left-0 right-0 w-full opacity-35"
          viewBox="0 0 1200 120"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            className="animate-ecg"
            d="M0 70 H260 L290 70 L312 32 L336 102 L358 18 L382 88 L402 70 H720 L748 70 L768 38 L790 98 L814 26 L836 86 L856 70 H1200"
            stroke="url(#ecgGrad)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="ecgGrad" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0" />
              <stop offset="30%" stopColor="#2dd4bf" stopOpacity="0.8" />
              <stop offset="70%" stopColor="#22d3ee" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* Top floating status strip */}
        <div className="relative z-10 mb-3 flex w-full max-w-5xl items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-teal-100/90 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400 shadow-[0_0_8px_#2dd4bf]" />
            Explainable Healthcare AI Platform
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-slate-900/60 px-3 py-1 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === "ok"
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                  : apiStatus === "error"
                  ? "bg-rose-400 shadow-[0_0_8px_#fb7185]"
                  : "bg-amber-400"
              }`}
            />
            <span>
              {apiStatus === "ok"
                ? "API Connected"
                : apiStatus === "error"
                ? "API Offline"
                : "Checking API..."}
            </span>
          </div>
        </div>

        <div className="relative z-10 w-full">
          <AuthPage
            key={authMode}
            initialMode={authMode}
            notice={authNotice}
            onSuccess={handleAuthSuccess}
          />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar
        activeTab={activeTab}
        onNavigate={navigate}
        apiStatus={apiStatus}
        user={user}
        onOpenAuth={handleOpenAuth}
        onOpenProfile={() => setShowProfile(true)}
        onLogout={() => handleLogout("")}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === "home" ? (
          <Home
            metadata={metadata}
            user={user}
            onSelectDisease={handleSelectDisease}
            onOpenChat={() => navigate("chat")}
            onOpenAuth={handleOpenAuth}
          />
        ) : activeTab === "predict" ? (
          <Predict
            selectedDisease={selectedDisease}
            onDiseaseChange={setSelectedDisease}
            user={user}
          />
        ) : activeTab === "chat" ? (
          <ChatAssistant />
        ) : (
          <History />
        )}
      </main>

      {showProfile && user && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfile(false)}
          onUpdated={(updated) => setUser(updated)}
          onLogout={() => handleLogout("")}
        />
      )}
    </div>
  );
}
