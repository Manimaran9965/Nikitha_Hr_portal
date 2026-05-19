import React, { useEffect, useState } from "react";
import "../../styles.css";
import { motion, AnimatePresence } from "framer-motion";

export default function HistoryPage() {
  const [history, setHistory]     = useState([]);
  const [search,  setSearch]      = useState("");
  const [editingId, setEditingId] = useState(null);

  // =========================================================
  // FETCH — merge localStorage offerHistory + backend /history
  // =========================================================
  const fetchHistory = async () => {
    // 1️⃣  Always load from localStorage first (written by FinalPage on sendOffer)
    const local = JSON.parse(localStorage.getItem("offerHistory") || "[]");

    // Flatten: offerHistory is [{sentAt, candidates:[…]}, …]
    const localCandidates = local.flatMap((entry) =>
      (entry.candidates || []).map((c, i) => ({
        id:           `local-${entry.sentAt}-${i}`,
        name:         c.name         || "",
        email:        c.email        || "",
        job_role:     c.jobRole      || "",
        job_type:     c.roleType     || "",
        salary:       c.salary       || "",
        joining_date: c.joiningDate  || "",
        
        sent_at:      entry.sentAt,
        source:       "local",
      }))
    );

    // 2️⃣  Try backend too (merge, deduplicate by email)
    let backendCandidates = [];
    try {
      const res  = await fetch("http://127.0.0.1:8000/history");
      const data = await res.json();
      backendCandidates = (data.candidates || []).map((c) => ({ ...c, source: "backend" }));
    } catch { /* backend offline — that's fine */ }

    // Deduplicate: prefer backend record if same email exists
    const emailsSeen = new Set(backendCandidates.map((c) => c.email));
    const merged = [
      ...backendCandidates,
      ...localCandidates.filter((c) => !emailsSeen.has(c.email)),
    ];

    // Sort newest first
    merged.sort((a, b) => new Date(b.sent_at || 0) - new Date(a.sent_at || 0));
    setHistory(merged);
  };

  useEffect(() => { fetchHistory(); }, []);

  // =========================================================
  // UPDATE
  // =========================================================
  const updateField = async (id, field, value) => {
    const updated = history.map((c) => c.id === id ? { ...c, [field]: value } : c);
    setHistory(updated);

    const record = updated.find((c) => c.id === id);

    // Sync localStorage
    const syncLocal = () => {
      const local = JSON.parse(localStorage.getItem("offerHistory") || "[]");
      const newLocal = local.map((entry) => ({
        ...entry,
        candidates: (entry.candidates || []).map((c) => {
          if (c.email === record.email) {
            return {
              ...c,
              jobRole:     record.job_role,
              roleType:    record.job_type,
              salary:      record.salary,
              joiningDate: record.joining_date,
            };
          }
          return c;
        }),
      }));
      localStorage.setItem("offerHistory", JSON.stringify(newLocal));
    };

    if (record?.source === "local") {
      syncLocal();
    } else {
      try {
        await fetch(`http://127.0.0.1:8000/history/${id}`, {
          method:  "PUT",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(record),
        });
      } catch { /* silent */ }
    }
  };

  // =========================================================
  // DELETE
  // =========================================================
  const deleteCandidate = async (id) => {
    if (!window.confirm("Delete this candidate from history?")) return;

    const record = history.find((c) => c.id === id);

    if (record?.source === "local") {
      // Remove from localStorage
      const local = JSON.parse(localStorage.getItem("offerHistory") || "[]");
      const updated = local.map((entry) => ({
        ...entry,
        candidates: (entry.candidates || []).filter((c) => c.email !== record.email),
      })).filter((entry) => entry.candidates.length > 0);
      localStorage.setItem("offerHistory", JSON.stringify(updated));
    } else {
      try {
        await fetch(`http://127.0.0.1:8000/history/${id}`, { method: "DELETE" });
      } catch { /* silent */ }
    }

    setHistory((prev) => prev.filter((c) => c.id !== id));
    setEditingId(null);
  };

  // =========================================================
  // FILTER
  // =========================================================
  const filtered = history.filter((c) =>
    (c.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (c.email || "").toLowerCase().includes(search.toLowerCase()) ||
    (c.job_role || "").toLowerCase().includes(search.toLowerCase())
  );

  const fmtDate = (d) => {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch { return d; }
  };

  const initials = (name = "") =>
    name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  // =========================================================
  // RENDER
  // =========================================================
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="flex-col gap-4"
    >
      {/* ── HEADER ────────────────────────────────────────────── */}
      <div className="glass-card" style={{ marginBottom: "4px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <h2 className="upload-card-title" style={{ margin: 0 }}>📜 Candidate History</h2>
          <div style={styles.statPill}>
            <span style={{ color: "#22c97a", fontWeight: 700 }}>{history.length}</span>
            <span style={styles.muted}>&nbsp;hired</span>
          </div>
        </div>
        <input
          className="modern-input"
          placeholder="🔍 Search by name, email, or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* ── EMPTY STATE ───────────────────────────────────────── */}
      {filtered.length === 0 && (
        <div style={styles.emptyBox}>
          <span style={{ fontSize: 36 }}>🗂️</span>
          <p style={{ ...styles.muted, marginTop: 10, fontSize: 14 }}>
            {history.length === 0
              ? "No candidates hired yet. Complete the hiring pipeline to see records here."
              : "No candidates match your search."}
          </p>
        </div>
      )}

      {/* ── CARDS GRID ────────────────────────────────────────── */}
      <div style={styles.grid}>
        <AnimatePresence>
          {filtered.map((c) => {
            const isEditing = editingId === c.id;
            const score     = Number(c.score) || 0;
            const scoreCol  = score >= 75 ? "#22c97a" : score >= 50 ? "#f5a623" : "#e85555";

            return (
              <motion.div
                key={c.id}
                className="glass-card"
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                style={{ position: "relative", padding: 20 }}
              >
                {/* Gear toggle */}
                <button
                  style={styles.gearBtn}
                  title="Edit / Delete"
                  onClick={() => setEditingId(isEditing ? null : c.id)}
                >
                  {isEditing ? "✕" : "⚙️"}
                </button>

                {/* Avatar + Name */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, paddingRight: 36 }}>
                  <div style={styles.avatar}>{initials(c.name)}</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-main)" }}>{c.name || "—"}</div>
                    <div style={{ ...styles.muted, fontSize: 11 }}>{c.email || "—"}</div>
                  </div>
                </div>

                {/* Badges row */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                  <span className="badge badge-green">✅ Hired</span>
                  {score > 0 && (
                    <span style={{ background: `${scoreCol}22`, color: scoreCol, padding: "2px 10px", borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
                      ATS {score}%
                    </span>
                  )}
                  {c.sent_at && (
                    <span style={{ ...styles.muted, fontSize: 11, alignSelf: "center" }}>
                      Sent {fmtDate(c.sent_at)}
                    </span>
                  )}
                </div>

                {/* Fields */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>

                  {/* Role */}
                  <Field label="💼 Role">
                    {isEditing ? (
                      <input
                        className="modern-input mt-1"
                        value={c.job_role || ""}
                        onChange={(e) => updateField(c.id, "job_role", e.target.value)}
                      />
                    ) : (
                      <Value>{c.job_role || "—"}</Value>
                    )}
                  </Field>

                  {/* Type */}
                  <Field label="📊 Type">
                    {isEditing ? (
                      <select
                        className="modern-select mt-1"
                        style={{ width: "100%", fontSize: 13 }}
                        value={c.job_type || "Full-Time"}
                        onChange={(e) => updateField(c.id, "job_type", e.target.value)}
                      >
                        <option value="Full-Time">Full-Time</option>
                        <option value="Intern">Intern</option>
                        <option value="Contract">Contract</option>
                      </select>
                    ) : (
                      <Value>{c.job_type || "—"}</Value>
                    )}
                  </Field>

                  {/* Salary */}
                  <Field label="💰 Salary">
                    {isEditing ? (
                      <input
                        className="modern-input mt-1"
                        type="number"
                        min="0"
                        placeholder="e.g. 8.5"
                        value={c.salary || ""}
                        onChange={(e) => updateField(c.id, "salary", e.target.value)}
                      />
                    ) : (
                      <Value>{c.salary ? `₹ ${c.salary} LPA` : "—"}</Value>
                    )}
                  </Field>

                  {/* Joining Date */}
                  <Field label="📅 Joining">
                    {isEditing ? (
                      <input
                        type="date"
                        className="modern-input mt-1"
                        value={c.joining_date || ""}
                        onChange={(e) => updateField(c.id, "joining_date", e.target.value)}
                      />
                    ) : (
                      <Value>{fmtDate(c.joining_date)}</Value>
                    )}
                  </Field>

                </div>

                {/* Delete button (edit mode only) */}
                <AnimatePresence>
                  {isEditing && (
                    <motion.button
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="btn-primary"
                      style={{ width: "100%", marginTop: 14, background: "#e85555", border: "none" }}
                      onClick={() => deleteCandidate(c.id)}
                    >
                      🗑 Delete Candidate
                    </motion.button>
                  )}
                </AnimatePresence>

              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ── tiny helper components ────────────────────────────────────────────────────
function Field({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 500, marginBottom: 2 }}>{label}</div>
      {children}
    </div>
  );
}

function Value({ children }) {
  return <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-main)" }}>{children}</div>;
}

// ── styles ────────────────────────────────────────────────────────────────────
const styles = {
  muted:   { color: "var(--text-muted)", fontSize: 12 },
  grid:    { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 20 },
  statPill: {
    display: "flex", alignItems: "center",
    background: "rgba(16, 185, 129, 0.12)",
    border: "0.5px solid rgba(16, 185, 129, 0.2)",
    padding: "4px 14px", borderRadius: 20, fontSize: 13,
  },
  emptyBox: {
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "40px 20px", borderRadius: 14,
    background: "#ffffff",
    border: "0.5px dashed var(--border-color)",
    textAlign: "center",
  },
  avatar: {
    width: 38, height: 38, borderRadius: "50%",
    background: "#dbeafe",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 13, fontWeight: 700,
    color: "#1e40af", flexShrink: 0,
  },
  gearBtn: {
    position: "absolute", top: 16, right: 16,
    background: "#f1f5f9",
    border: "0.5px solid var(--border-color)",
    borderRadius: 8, width: 30, height: 30,
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer", fontSize: 15,
  },
};
