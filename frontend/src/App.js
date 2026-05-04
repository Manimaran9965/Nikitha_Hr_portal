import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import UploadPage from "./components/pages/UploadPage";
import CandidatesPage from "./components/pages/CandidatesPage";
import FinalPage from "./components/pages/FinalPage";
import HistoryPage from "./components/pages/HistoryPage";
import SettingsPage from "./components/pages/SettingsPage";

import Layout from "./components/Layout";


import { Toaster } from "react-hot-toast";

function App() {
  return (
    <Router>

      {/* 🔔 GLOBAL TOASTER (IMPORTANT) */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "rgba(30,30,50,0.9)",
            color: "#fff",
            borderRadius: "12px",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.1)",
            padding: "12px 16px",
            fontSize: "14px",
          },
          success: {
            iconTheme: {
              primary: "#00ffcc",
              secondary: "#001f1f",
            },
          },
          error: {
            iconTheme: {
              primary: "#ff4d4d",
              secondary: "#2a0000",
            },
          },
        }}
      />

      <Layout>
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/candidates" element={<CandidatesPage />} />
          <Route path="/final" element={<FinalPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </Layout>

    </Router>
  );
}

export default App;