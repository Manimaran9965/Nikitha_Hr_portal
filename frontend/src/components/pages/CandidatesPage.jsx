import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import "../../styles.css";

import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [filterScore, setFilterScore] = useState("");

  const navigate = useNavigate();

  // ================= LOAD =================
  useEffect(() => {
    const stored = localStorage.getItem("candidates");

    if (stored) {
      try {
        const parsed = JSON.parse(stored);

        const data = parsed.map((c) => ({
          ...c,
          status: c.status || "pending",
        }));

        setCandidates(data);
        setFilteredData(data);
      } catch {
        toast.error("Error loading candidates");
      }
    } else {
      setCandidates([]);
      setFilteredData([]);
    }
  }, []);

  // ================= FILTER =================
  const applyFilter = () => {
    if (!filterScore) {
      setFilteredData(candidates);
      return;
    }

    const val = Number(filterScore);

    const updated = candidates.map((c) => ({
      ...c,
      status: c.score >= val ? "selected" : "pending",
    }));

    setCandidates(updated);
    setFilteredData(updated);

    localStorage.setItem("candidates", JSON.stringify(updated));
  };

  const resetFilter = () => {
    setFilterScore("");
    setFilteredData(candidates);
  };

  // ================= STATUS UPDATE (FIXED) =================
  const updateStatus = (index, value) => {
    const updatedFiltered = [...filteredData];
    const selectedCandidate = updatedFiltered[index];

    updatedFiltered[index].status = value;

    const updatedAll = candidates.map((c) =>
      c.name === selectedCandidate.name
        ? { ...c, status: value }
        : c
    );

    setFilteredData(updatedFiltered);
    setCandidates(updatedAll);

    localStorage.setItem("candidates", JSON.stringify(updatedAll));
  };

  // ================= VIEW RESUME =================
  const viewResume = (file) => {
    if (!file) {
      toast.error("No resume found");
      return;
    }

    window.open(`http://localhost:8000/uploads/${file}`);
  };

  // ================= NAVIGATION =================
  const goToFinal = () => {
  const selected = candidates.filter((c) => c.status === "selected");

  if (selected.length === 0) {
    toast.error("Select at least one candidate");
    return;
  }

  // ✅ SAVE selected
  localStorage.setItem("selectedCandidates", JSON.stringify(selected));

  localStorage.setItem(
    "pipeline",
    JSON.stringify({
      candidates: selected,
      step: 1,
      dateTime: "",
    })
  );

  // 🔥 REMOVE selected from main list
  const remaining = candidates.filter(
    (c) => !selected.some((s) => s.email === c.email)
  );

  // ✅ UPDATE STATE
  setCandidates(remaining);
  setFilteredData(remaining);

  // ✅ UPDATE STORAGE
  localStorage.setItem("candidates", JSON.stringify(remaining));

  // 🚀 NAVIGATE
  navigate("/final");
};
  // ================= SCORE STYLE =================
  const getScoreClass = (score) => {
    if (score >= 70) return "badge badge-green";
    if (score >= 40) return "badge badge-yellow";
    return "badge badge-red";
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="flex-col gap-4"
    >
      <div className="glass-card">

        {/* HEADER */}
        <h2 className="upload-card-title">👥 Candidates Overview</h2>
        <p className="text-muted mb-4">Analyze and shortlist candidates based on ATS and AI scores.</p>

        {/* FILTER */}
        <div className="filter-bar">
          <input
            type="number"
            className="modern-input"
            style={{ maxWidth: "250px" }}
            placeholder="Filter ATS score (e.g. 50)"
            value={filterScore}
            onChange={(e) => setFilterScore(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilter()}
          />

          <button className="btn-primary" onClick={applyFilter}>
            Apply
          </button>

          <button className="btn-outline" onClick={resetFilter}>
            Reset
          </button>
        </div>

        {/* TABLE */}
        <div className="table-container">
          {filteredData.length === 0 ? (
            <p style={{ padding: "20px", color: "var(--text-muted)", textAlign: "center" }}>No candidates found</p>
          ) : (
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>ATS Score</th>
                  <th>Resume</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredData.map((c, i) => (
                  <tr key={i} className="row-animate">

                    <td className="name">{c.name}</td>

                    {/* EMAIL FIX */}
                    <td className="email-cell" title={c.email}>
                      {c.email}
                    </td>

                    <td>{c.phone}</td>

                    {/* SCORE */}
                    <td>
                      <span className={getScoreClass(c.score)}>
                        {c.score}%
                      </span>
                    </td>

                    {/* RESUME */}
                    <td>
                      <button
                        className="btn-outline"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        onClick={() => viewResume(c.filename)}
                      >
                        View
                      </button>
                    </td>

                    {/* STATUS */}
                    <td>
                      <select
                        value={c.status}
                        onChange={(e) =>
                          updateStatus(i, e.target.value)
                        }
                        className="modern-select"
                        style={{ padding: "6px", fontSize: "13px" }}
                      >
                        <option value="pending">Pending</option>
                        <option value="selected">Selected</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* BUTTON */}
        <button className="btn-primary" style={{ width: "100%", marginTop: "24px" }} onClick={goToFinal}>
          🚀 Schedule Interview →
        </button>

      </div>
    </motion.div>
  );
}