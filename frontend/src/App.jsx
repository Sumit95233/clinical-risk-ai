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
      <AuthPage
        key={authMode}
        initialMode={authMode}
        notice={authNotice}
        apiStatus={apiStatus}
        onSuccess={handleAuthSuccess}
      />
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
