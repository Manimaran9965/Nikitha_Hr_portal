import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import "../styles.css";

export default function Sidebar({ mobileOpen, onClose }) {
  const location = useLocation();

  const menuItems = [
    { path: "/", label: "Upload", icon: "📂" },
    { path: "/candidates", label: "Candidates", icon: "👥" },
    { path: "/final", label: "Final", icon: "🎯" },
    { path: "/history", label: "History", icon: "📜" },
  ];

  return (
    <div className={`sidebar ${mobileOpen ? "open" : ""}`}>
      {/* MOBILE CLOSE ICON */}
      <button 
        className="sidebar-close-btn"
        onClick={onClose}
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid var(--border-color)",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "none", // Controlled via media queries
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-muted)",
          cursor: "pointer",
          fontSize: "12px",
        }}
      >
        ✕
      </button>
      
      <motion.div 
        className="logo-box"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <div className="logo-circle">
          <img src="/logo.png" alt="logo" />
        </div>
        <h2>
          Nikitha Build <br /> Tech
        </h2>
      </motion.div>

      {/* NAVIGATION */}
      <nav className="nav-links" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {menuItems.map((item, index) => {
          const isActive = location.pathname === item.path;
          return (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08, duration: 0.4, ease: "easeOut" }}
              whileHover={{ x: 6 }}
              whileTap={{ scale: 0.98 }}
            >
              <Link 
                className={isActive ? "active" : ""} 
                to={item.path}
                onClick={onClose}
                style={{ position: "relative", width: "100%" }}
              >
                <span style={{ marginRight: "12px", display: "inline-block" }}>{item.icon}</span> 
                {item.label}
                {isActive && (
                  <motion.div 
                    layoutId="activeSidebarIndicator"
                    style={{
                      position: "absolute",
                      left: "-24px",
                      top: "50%",
                      y: "-50%",
                      width: "6px",
                      height: "28px",
                      borderRadius: "0 4px 4px 0",
                      background: "#0f172a",
                    }}
                  />
                )}
              </Link>
            </motion.div>
          );
        })}
      </nav>

    </div>
  );
}