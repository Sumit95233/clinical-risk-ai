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
import VoiceCare from "./pages/VoiceCare";

const LANG_KEY = "clinical_risk_ai_lang";

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [authNotice, setAuthNotice] = useState("");
  const [selectedDisease, setSelectedDisease] = useState("heart");
  const [apiStatus, setApiStatus] = useState("checking");
  const [metadata, setMetadata] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(() => !getStoredToken());
  const [showProfile, setShowProfile] = useState(false);
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(LANG_KEY) || "hinglish";
    } catch {
      return "hinglish";
    }
  });

  function handleLanguageChange(code) {
    setLanguage(code);
    try {
      localStorage.setItem(LANG_KEY, code);
    } catch {
      // ignore storage errors
    }
  }

  const handleLogout = useCallback((notice = "") => {
    setStoredToken("");
    setUser(null);
    setShowProfile(false);
    setAuthNotice(notice);
    setActiveTab("home");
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

  function handleSelectDisease(disease) {
    setSelectedDisease(disease);
    setActiveTab("predict");
  }

  function handleAuthSuccess(res) {
    setStoredToken(res.access_token);
    setUser(res.user);
    setAuthNotice("");
    setActiveTab("home");
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm font-semibold text-teal-200">
        <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
        Loading Clinical Risk AI...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        notice={authNotice}
        apiStatus={apiStatus}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Cohesive dark ambient dot-grid & film grain inside the full app */}
      <div className="app-dot-grid pointer-events-none fixed inset-0 opacity-65" />
      <div className="auth-grain pointer-events-none fixed inset-0" />
      <div className="pointer-events-none fixed -left-28 top-16 h-96 w-96 rounded-full bg-teal-500/10 blur-[130px]" />
      <div className="pointer-events-none fixed -right-28 bottom-10 h-96 w-96 rounded-full bg-indigo-500/10 blur-[140px]" />

      <div className="relative z-10">
        <Navbar
          activeTab={activeTab}
          onNavigate={setActiveTab}
          apiStatus={apiStatus}
          user={user}
          language={language}
          onLanguageChange={handleLanguageChange}
          onOpenProfile={() => setShowProfile(true)}
          onLogout={() => handleLogout("")}
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {activeTab === "home" ? (
            <Home
              metadata={metadata}
              user={user}
              onSelectDisease={handleSelectDisease}
              onOpenChat={() => setActiveTab("chat")}
              onOpenVoice={() => setActiveTab("voice")}
            />
          ) : activeTab === "voice" ? (
            <VoiceCare
              language={language}
              onLanguageChange={handleLanguageChange}
            />
          ) : activeTab === "chat" ? (
            <ChatAssistant language={language} />
          ) : activeTab === "predict" ? (
            <Predict
              selectedDisease={selectedDisease}
              onDiseaseChange={setSelectedDisease}
              user={user}
            />
          ) : (
            <History language={language} />
          )}
        </main>
      </div>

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
