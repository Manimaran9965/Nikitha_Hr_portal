



import { Link, useLocation } from "react-router-dom";
import "../styles.css";

export default function Sidebar() {
  const location = useLocation();

  return (
    <div className="sidebar">

      {/* LOGO */}
      <div className="logo-box">
        <div className="logo-circle">
          <img src="/logo.png" alt="logo" />
        </div>
        <h2>Nikitha Build Tech</h2>
      </div>

      {/* NAVIGATION */}
      <nav className="nav-links">
        <Link className={location.pathname === "/" ? "active" : ""} to="/">
          <span>📂</span> Upload
        </Link>

        <Link className={location.pathname === "/candidates" ? "active" : ""} to="/candidates">
          <span>👥</span> Candidates
        </Link>

        <Link className={location.pathname === "/final" ? "active" : ""} to="/final">
          <span>🎯</span> Final
        </Link>

        <Link className={location.pathname === "/history" ? "active" : ""} to="/history">
          <span>📜</span> History
        </Link>
      </nav>

    </div>
  );
}