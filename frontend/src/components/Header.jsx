import { useEffect, useState } from "react";
import "../styles.css";
import { useNavigate } from "react-router-dom";

export default function Header() {
  const [time, setTime] = useState(new Date());
  const navigate = useNavigate();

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

  return (
    <div className="top-header">
      
      {/* LEFT */}
      <div className="header-left">
        <h2 className="logo">🤖 Trivik Technologies</h2>
      </div>

      {/* RIGHT */}
      <div className="header-right">

        {/* DATE */}
        <div className="mini-card">
          <span className="label"></span>
          <span className="value">{date}</span>
        </div>

        {/* TIME */}
        <div className="mini-card time-box">
          <span className="label"></span>
          <span className="value">{clock}</span>
        </div>

        {/* DAY */}
        <div className="mini-card">
          <span className="label"></span>
          <span className="value">{day}</span>
        </div>

        {/* SETTINGS */}
        <button
          className="settings-btn"
          onClick={() => navigate("/settings")}
        >
          ⚙️ Settings
        </button>

      </div>
    </div>
  );
}