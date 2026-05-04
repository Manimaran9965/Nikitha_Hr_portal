import React, { useEffect, useState } from "react";
import "../../styles.css";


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
    <div className="history-wrapper">

      <h2 className="title">📜 Candidate History</h2>

      <input
        className="search"
        placeholder="🔍 Search candidate..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="grid">
        {filtered.map((c) => (
          <div className="card" key={c.id}>

            {/* SETTINGS */}
            <div
              className="gear"
              onClick={() =>
                setEditingId(editingId === c.id ? null : c.id)
              }
            >
              ⚙️
            </div>

            <h3>{c.name}</h3>
            <span className="badge">Hired</span>

            {/* ROLE */}
            <div className="field">
              <label>💼 Role</label>
              {editingId === c.id ? (
                <input
                  value={c.job_role || ""}
                  onChange={(e) =>
                    updateField(c.id, "job_role", e.target.value)
                  }
                />
              ) : (
                <p>{c.job_role || "-"}</p>
              )}
            </div>

            {/* TYPE */}
            <div className="field">
              <label>📊 Type</label>
              {editingId === c.id ? (
                <input
                  value={c.job_type || ""}
                  onChange={(e) =>
                    updateField(c.id, "job_type", e.target.value)
                  }
                />
              ) : (
                <p>{c.job_type || "-"}</p>
              )}
            </div>

            {/* SALARY */}
            <div className="field">
              <label>💰 Salary</label>
              {editingId === c.id ? (
                <input
                  value={c.salary || ""}
                  onChange={(e) =>
                    updateField(c.id, "salary", e.target.value)
                  }
                />
              ) : (
                <p>₹{c.salary}</p>
              )}
            </div>

            {/* JOINING */}
            <div className="field">
              <label>📅 Joining</label>
              {editingId === c.id ? (
                <input
                  type="date"
                  value={c.joining_date || ""}
                  onChange={(e) =>
                    updateField(c.id, "joining_date", e.target.value)
                  }
                />
              ) : (
                <p>{c.joining_date}</p>
              )}
            </div>

            {/* DELETE BUTTON (ONLY WHEN EDIT MODE) */}
            {editingId === c.id && (
              <button
                className="delete-btn"
                onClick={() => deleteCandidate(c.id)}
              >
                🗑 Delete Candidate
              </button>
            )}

          </div>
        ))}
      </div>
    </div>
  );
}