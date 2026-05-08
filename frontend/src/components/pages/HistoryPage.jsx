import React, { useEffect, useState } from "react";
import "../../styles.css";
import { motion } from "framer-motion";

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  // ================= FETCH =================
  const fetchHistory = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/history");
      const data = await res.json();
      setHistory(data.candidates || []);
    } catch (err) {
      console.error("Fetch error:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // ================= UPDATE =================
  const updateField = async (id, field, value) => {
    const updated = history.map((c) =>
      c.id === id ? { ...c, [field]: value } : c
    );

    setHistory(updated);

    try {
      await fetch(`http://127.0.0.1:8000/history/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated.find((c) => c.id === id)),
      });
    } catch (err) {
      console.error("Update failed:", err);
    }
  };

  // ================= DELETE =================
  const deleteCandidate = async (id) => {
    if (!window.confirm("Delete this candidate?")) return;

    try {
      await fetch(`http://127.0.0.1:8000/history/${id}`, {
        method: "DELETE",
      });

      await fetchHistory();
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  // ================= FILTER =================
  const filtered = history.filter((c) =>
    (c.name || "").toLowerCase().includes(search.toLowerCase())
  );

  // ================= UI =================
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="flex-col gap-4"
    >
      <div className="glass-card" style={{ marginBottom: "20px" }}>
        <h2 className="upload-card-title">📜 Candidate History</h2>
        <input
          className="modern-input mb-4"
          placeholder="🔍 Search candidate..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
        {filtered.map((c) => (
          <div className="glass-card" key={c.id} style={{ position: "relative" }}>

            {/* SETTINGS */}
            <div
              style={{ position: "absolute", top: "20px", right: "20px", cursor: "pointer", fontSize: "20px" }}
              onClick={() => setEditingId(editingId === c.id ? null : c.id)}
            >
              ⚙️
            </div>

            <h3 style={{ marginBottom: "8px", fontSize: "18px", paddingRight: "30px" }}>{c.name}</h3>
            <span className="badge badge-green mb-4">Hired</span>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
              {/* ROLE */}
              <div className="field">
                <label style={{ fontSize: "13px", color: "var(--text-muted)" }}>💼 Role</label>
                {editingId === c.id ? (
                  <input
                    className="modern-input mt-2"
                    value={c.job_role || ""}
                    onChange={(e) => updateField(c.id, "job_role", e.target.value)}
                  />
                ) : (
                  <p style={{ fontWeight: 500 }}>{c.job_role || "-"}</p>
                )}
              </div>

              {/* TYPE */}
              <div className="field">
                <label style={{ fontSize: "13px", color: "var(--text-muted)" }}>📊 Type</label>
                {editingId === c.id ? (
                  <input
                    className="modern-input mt-2"
                    value={c.job_type || ""}
                    onChange={(e) => updateField(c.id, "job_type", e.target.value)}
                  />
                ) : (
                  <p style={{ fontWeight: 500 }}>{c.job_type || "-"}</p>
                )}
              </div>

              {/* SALARY */}
              <div className="field">
                <label style={{ fontSize: "13px", color: "var(--text-muted)" }}>💰 Salary</label>
                {editingId === c.id ? (
                  <input
                    className="modern-input mt-2"
                    value={c.salary || ""}
                    onChange={(e) => updateField(c.id, "salary", e.target.value)}
                  />
                ) : (
                  <p style={{ fontWeight: 500 }}>₹{c.salary}</p>
                )}
              </div>

              {/* JOINING */}
              <div className="field">
                <label style={{ fontSize: "13px", color: "var(--text-muted)" }}>📅 Joining</label>
                {editingId === c.id ? (
                  <input
                    type="date"
                    className="modern-input mt-2"
                    value={c.joining_date || ""}
                    onChange={(e) => updateField(c.id, "joining_date", e.target.value)}
                  />
                ) : (
                  <p style={{ fontWeight: 500 }}>{c.joining_date}</p>
                )}
              </div>

              {/* DELETE BUTTON */}
              {editingId === c.id && (
                <button
                  className="btn-primary mt-4"
                  style={{ background: "var(--accent-danger)", width: "100%" }}
                  onClick={() => deleteCandidate(c.id)}
                >
                  🗑 Delete Candidate
                </button>
              )}
            </div>

          </div>
        ))}
      </div>
    </motion.div>
  );
}