import { useEffect, useState } from "react";
import { checkHealth, getMetadata } from "./api/client";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Predict from "./pages/Predict";
import ChatAssistant from "./pages/ChatAssistant";
import History from "./pages/History";

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [selectedDisease, setSelectedDisease] = useState("heart");
  const [apiStatus, setApiStatus] = useState("checking");
  const [metadata, setMetadata] = useState(null);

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

    return () => {
      active = false;
    };
  }, []);

  function handleSelectDisease(disease) {
    setSelectedDisease(disease);
    setActiveTab("predict");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onNavigate={setActiveTab}
        apiStatus={apiStatus}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === "home" && (
          <Home
            metadata={metadata}
            onSelectDisease={handleSelectDisease}
            onOpenChat={() => setActiveTab("chat")}
          />
        )}

        {activeTab === "predict" && (
          <Predict
            selectedDisease={selectedDisease}
            onDiseaseChange={setSelectedDisease}
          />
        )}

        {activeTab === "chat" && <ChatAssistant />}

        {activeTab === "history" && <History />}
      </main>
    </div>
  );
}