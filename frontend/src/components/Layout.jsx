import Sidebar from "./Sidebar";
import Header from "./Header";
import "../styles.css";

export default function Layout({ children }) {
  return (
    <div className="app-container">
      <Sidebar />

      <div className="main-content">
        <Header />
        {children}
      </div>
    </div>
  );
}