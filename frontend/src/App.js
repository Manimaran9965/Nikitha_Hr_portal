import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import UploadPage from "./components/pages/UploadPage";
import CandidatesPage from "./components/pages/CandidatesPage";
import FinalPage from "./components/pages/FinalPage";
import HistoryPage from "./components/pages/HistoryPage";
import SettingsPage from "./components/pages/SettingsPage";

import Layout from "./components/Layout";


import { Toaster } from "react-hot-toast";

import { AnimatePresence } from "framer-motion";

function App() {
  return (
    <Router>

      {/* 🔔 GLOBAL TOASTER (IMPORTANT) */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "rgba(17, 24, 39, 0.9)",
            color: "#fff",
            borderRadius: "12px",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,0.1)",
            padding: "12px 16px",
            fontSize: "14px",
          },
          success: {
            iconTheme: {
              primary: "#10b981",
              secondary: "#064e3b",
            },
          },
          error: {
            iconTheme: {
              primary: "#ef4444",
              secondary: "#7f1d1d",
            },
          },
        }}
      />

      <Layout>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<UploadPage />} />
            <Route path="/candidates" element={<CandidatesPage />} />
            <Route path="/final" element={<FinalPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </AnimatePresence>
      </Layout>

    </Router>
  );
}

export default App;