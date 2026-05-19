import { useEffect, useState } from "react";
import "../styles.css";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

export default function Header({ onMenuToggle }) {
  const [time, setTime] = useState(new Date());
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const date = time.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const day = time.toLocaleDateString("en-IN", {
    weekday: "long",
  });

  const clock = time.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const getPageTitle = (pathname) => {
    switch (pathname) {
      case "/":
        return "Upload Portal";
      case "/candidates":
        return "Candidates Panel";
      case "/final":
        return "Hiring Pipeline";
      case "/history":
        return "Hired History";
      case "/settings":
        return "HR Settings";
      default:
        return "Dashboard";
    }
  };

  return (
    <motion.div 
      className="top-header"
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      
      {/* LEFT */}
      <div className="header-left" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <button 
          className="mobile-menu-btn" 
          onClick={onMenuToggle}
          aria-label="Toggle Menu"
          style={{
            background: "rgba(255, 255, 255, 0.05)",
            border: "1px solid var(--border-color)",
            color: "var(--text-main)",
            borderRadius: "8px",
            width: "36px",
            height: "36px",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            fontSize: "18px",
          }}
        >
          ☰
        </button>
        <motion.h2 
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="page-title"
        >
          {getPageTitle(location.pathname)}
        </motion.h2>
      </div>

      {/* RIGHT */}
      <div className="header-right">

        {/* DATE */}
        <div className="mini-card">
          <span className="value">📅 {date}</span>
        </div>

        {/* TIME */}
        <div className="mini-card time-box">
          <span className="value" style={{ fontFamily: "monospace", letterSpacing: "0.5px" }}>⏰ {clock}</span>
        </div>

        {/* DAY */}
        <div className="mini-card">
          <span className="value">✨ {day}</span>
        </div>

        {/* SETTINGS */}
        <button
          className="settings-btn"
          onClick={() => navigate("/settings")}
        >
          ⚙️ Settings
        </button>

      </div>
    </motion.div>
  );
}
