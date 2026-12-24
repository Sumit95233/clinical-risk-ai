import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  getFamilyMembers,
  getMe,
  getMetadata,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "./api/client";
import AuthPage from "./components/AuthPage";
import BioCanvas from "./components/BioCanvas";
import Navbar from "./components/Navbar";
import ProfileModal from "./components/ProfileModal";
import { useI18n } from "./context/useI18n";
import ChatAssistant from "./pages/ChatAssistant";
import FamilyHub from "./pages/FamilyHub";
import History from "./pages/History";
import Home from "./pages/Home";
import Predict from "./pages/Predict";
import VoiceCare from "./pages/VoiceCare";

export default function App() {
  const { language, setLanguage } = useI18n();
  const [activeTab, setActiveTab] = useState("home");
  const [authNotice, setAuthNotice] = useState("");
  const [selectedDisease, setSelectedDisease] = useState("heart");
  const [metadata, setMetadata] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(() => !getStoredToken());
  const [showProfile, setShowProfile] = useState(false);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const handleLogout = useCallback((notice = "") => {
    setStoredToken("");
    setUser(null);
    setFamilyMembers([]);
    setSelectedMemberId(null);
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

  useEffect(() => {
    if (!user) return;
    let active = true;
    getFamilyMembers()
      .then((list) => {
        if (active) setFamilyMembers(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const handleMemberAdded = useCallback((member) => {
    setFamilyMembers((prev) => {
      if (prev.some((m) => m.id === member.id)) {
        return prev.map((m) => (m.id === member.id ? member : m));
      }
      return [...prev, member].sort((a, b) => a.name.localeCompare(b.name));
    });
  }, []);

  function handleFamilyStartAction(targetTab, member) {
    setSelectedMemberId(member?.id ?? null);
    setActiveTab(targetTab);
  }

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
        onSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* FULL-VIEWPORT LIVING BIOTECH WORKSPACE BACKDROP */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Drifting multi-tone obsidian aurora blooms */}
        <div className="animate-aurora-a absolute -left-32 -top-24 h-[520px] w-[520px] rounded-full bg-teal-400/18 blur-[135px]" />
        <div className="animate-aurora-b absolute -right-28 top-12 h-[540px] w-[540px] rounded-full bg-cyan-400/15 blur-[145px]" />
        <div className="animate-aurora-c absolute bottom-[-140px] left-[28%] h-[460px] w-[520px] rounded-full bg-[#fb9276]/11 blur-[145px]" />
        <div className="animate-aurora-a absolute -bottom-24 right-[12%] h-[460px] w-[460px] rounded-full bg-indigo-500/16 blur-[145px]" />

        {/* 60fps interactive 3D DNA double helix + neural constellation */}
        <div className="absolute inset-0 opacity-65">
          <BioCanvas />
        </div>

        {/* Fine dot matrix + OLED film grain for silky depth */}
        <div className="app-dot-grid absolute inset-0 opacity-55" />
        <div className="auth-grain absolute inset-0" />

        {/* Legibility vignette so content cards stay razor crisp */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_92%_86%_at_50%_40%,transparent_28%,rgba(2,7,13,0.68)_100%)]" />

        {/* Subtle animated ECG pulse horizon gliding quietly at bottom */}
        <svg
          className="absolute bottom-6 left-0 right-0 h-16 w-full opacity-25"
          viewBox="0 0 1440 80"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            className="animate-ecg"
            d="M0 44 H260 L282 44 L298 22 L314 66 L330 12 L346 56 L362 44 H720 L742 44 L758 24 L774 64 L790 14 L806 56 L822 44 H1140 L1162 44 L1178 26 L1194 62 L1210 18 L1226 54 L1242 44 H1440"
            stroke="url(#ecgApp)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="ecgApp" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0" />
              <stop offset="30%" stopColor="#5eead4" stopOpacity="0.8" />
              <stop offset="56%" stopColor="#fb9276" stopOpacity="0.7" />
              <stop offset="82%" stopColor="#38bdf8" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="relative z-10">
        <Navbar
          activeTab={activeTab}
          onNavigate={setActiveTab}
          user={user}
          language={language}
          onLanguageChange={setLanguage}
          onOpenProfile={() => setShowProfile(true)}
          onLogout={() => handleLogout("")}
        />

        <main className="mx-auto max-w-7xl px-3.5 pb-24 pt-4 sm:px-6 sm:pt-7 lg:pb-10">
          {activeTab === "home" ? (
            <Home
              metadata={metadata}
              user={user}
              familyCount={familyMembers.length}
              onSelectDisease={handleSelectDisease}
              onOpenChat={() => setActiveTab("chat")}
              onOpenVoice={() => setActiveTab("voice")}
              onOpenFamily={() => setActiveTab("family")}
            />
          ) : activeTab === "voice" ? (
            <VoiceCare
              language={language}
              familyMembers={familyMembers}
              selectedMemberId={selectedMemberId}
              onSelectMember={setSelectedMemberId}
              onMemberAdded={handleMemberAdded}
            />
          ) : activeTab === "chat" ? (
            <ChatAssistant
              language={language}
              familyMembers={familyMembers}
              selectedMemberId={selectedMemberId}
              onSelectMember={setSelectedMemberId}
              onMemberAdded={handleMemberAdded}
            />
          ) : activeTab === "predict" ? (
            <Predict
              selectedDisease={selectedDisease}
              onDiseaseChange={setSelectedDisease}
              user={user}
              familyMembers={familyMembers}
              selectedMemberId={selectedMemberId}
              onSelectMember={setSelectedMemberId}
              onMemberAdded={handleMemberAdded}
            />
          ) : activeTab === "family" ? (
            <FamilyHub
              language={language}
              onMembersChanged={setFamilyMembers}
              onStartAction={handleFamilyStartAction}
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
