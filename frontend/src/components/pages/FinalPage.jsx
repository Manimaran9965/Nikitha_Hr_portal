import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";

export default function FinalPage() {
  const [candidates, setCandidates] = useState([]);
  const [dateTime, setDateTime] = useState("");
  const [step, setStep] = useState(1);
  const [timeLeft, setTimeLeft] = useState("");

  // ================= LOAD =================
  useEffect(() => {
    const pipeline = localStorage.getItem("pipeline");

    if (pipeline) {
      const data = JSON.parse(pipeline);

      if (data.candidates && data.candidates.length > 0) {
        setCandidates(data.candidates);
        setDateTime(data.dateTime || "");
        setStep(data.step || 1);
        return;
      }
    }

    const selected = localStorage.getItem("selectedCandidates");

    if (selected) {
      const parsed = JSON.parse(selected);

      const fixed = parsed.map((c) => ({
        ...c,
        status: "selected",
        roleType: "Full-Time",
        jobRole: c.jobRole || "",
        salary: "",
        joiningDate: "",
      }));

      setCandidates(fixed);
    }
  }, []);

  // ================= AUTO SAVE =================
  useEffect(() => {
    if (candidates.length === 0) return;

    localStorage.setItem(
      "pipeline",
      JSON.stringify({ candidates, dateTime, step })
    );
  }, [candidates, dateTime, step]);

  // ================= TIMER =================
 useEffect(() => {
  if (!dateTime) return;

  const updateTimer = () => {
    const now = new Date();

    // ✅ FIX timezone issue (important)
    const target = new Date(dateTime);

    const diff = target.getTime() - now.getTime();

    if (diff <= 0) {
      setTimeLeft("⏰ Interview Started");
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);

    if (days > 0) {
      setTimeLeft(`📅 ${days} day(s) ${hrs} hrs left`);
    } else {
      setTimeLeft(` ${hrs} hrs ${mins} mins left`);
    }
  };

  updateTimer(); // ✅ run immediately
  const interval = setInterval(updateTimer, 1000);

  return () => clearInterval(interval);
}, [dateTime]);

  // ================= SCHEDULE =================
  const scheduleInterview = async () => {
    if (!dateTime) {
      toast.error("Select date & time");
      return;
    }

    try {
      await API.post("/schedule", {
        date: dateTime,
        candidates,
      });

      toast.success("Interview Scheduled ✅");
      setStep(2);
    } catch {
      toast.error("Schedule failed ❌");
    }
  };

  // ================= UPDATE =================
  const update = (i, field, value) => {
    const copy = [...candidates];
    copy[i][field] = value;
    setCandidates(copy);
  };

  // ================= SEND OFFER =================
  const sendOffer = async () => {
    const selected = candidates.filter((c) => c.status === "selected");

    if (selected.length === 0) {
      toast.error("No selected candidates");
      return;
    }

    // ✅ VALIDATION
    for (let c of selected) {
      if (!c.email) {
        toast.error(`Missing email for ${c.name}`);
        return;
      }

      if (!c.jobRole || !c.salary || !c.joiningDate) {
        toast.error(`Fill all details for ${c.name}`);
        return;
      }
    }

    try {
      // ✅ 1. SEND EMAIL
      await API.post("/offer-letter", {
  candidates: selected.map((c) => ({
    name: c.name,
    email: c.email,
    jobRole: c.jobRole,     // ✅ REQUIRED
    roleType: c.roleType,   // ✅ REQUIRED
    salary: c.salary,
    joiningDate: c.joiningDate,
    status: c.status,
  })),
});
     

       toast.success("Offer Sent 🚀 (Moved to History)");
      // ✅ 3. REMOVE FROM FINAL PAGE
      const remaining = candidates.filter((c) => c.status !== "selected");
      setCandidates(remaining);

      // ✅ 4. UPDATE PIPELINE
      localStorage.setItem(
        "pipeline",
        JSON.stringify({
          candidates: remaining,
          dateTime,
          step,
        })
      );

      // ✅ 5. REMOVE FROM MAIN CANDIDATES PAGE
      const allCandidates = JSON.parse(localStorage.getItem("candidates") || "[]");

      const updatedCandidates = allCandidates.filter(
        (c) => !selected.some((s) => s.email === c.email)
      );

      localStorage.setItem("candidates", JSON.stringify(updatedCandidates));

      // ✅ 6. CLEAN TEMP
      localStorage.removeItem("selectedCandidates");

      // ✅ 7. STEP UPDATE
      setStep(3);

    } catch (err) {
      console.error("❌ ERROR:", err.response?.data || err);
      toast.error("Offer failed ❌");
    }
  };

  // ================= UI =================
  return (
    <div className="center-wrapper">
      <div className="card-container">

        <h2 className="title">🚀 Hiring Pipeline</h2>

        <div className="step-bar modern">
          <div className={step >= 1 ? "step active" : "step"}>1. Schedule</div>
          <div className={step >= 2 ? "step active" : "step"}>2. Interview</div>
          <div className={step >= 3 ? "step active" : "step"}>3. Offer</div>
        </div>

        <div className="schedule-row">
          <input
            type="datetime-local"
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
          />

          <button className="gradient-btn" onClick={scheduleInterview}>
            📅 Schedule & Send Mail
          </button>
        </div>

        {dateTime && <div className="timer-box">⏳ {timeLeft}</div>}

        {candidates.length === 0 ? (
          <p className="no-data">No Candidates</p>
        ) : (
          <div className="table-card">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Role</th>
                  <th>Job Role</th>
                  <th>Salary</th>
                  <th>Joining</th>
                </tr>
              </thead>

              <tbody>
                {candidates.map((c, i) => (
                  <tr key={i} className="row-animate">

                    <td>{c.name}</td>

                    <td>
                      <span className="badge red">{c.score}%</span>
                    </td>

                    <td>
                      <select
                        value={c.status}
                        onChange={(e) => update(i, "status", e.target.value)}
                      >
                        <option value="selected">Selected</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>

                    {c.status === "selected" ? (
                      <>
                        <td>
                          <select
  value={c.roleType || ""}
  onChange={(e) => update(i, "roleType", e.target.value)}
>
  <option value="">Select Type</option>
  <option value="Full-Time">Full-Time</option>
  <option value="Intern">Intern</option>
</select>
                        </td>

                        <td>
                          <input
                            value={c.jobRole}
                            onChange={(e) =>
                              update(i, "jobRole", e.target.value)
                            }
                          />
                        </td>

                        <td>
                          <input
                            value={c.salary}
                            onChange={(e) =>
                              update(i, "salary", e.target.value)
                            }
                          />
                        </td>

                        <td>
                          <input
                            type="date"
                            value={c.joiningDate}
                            onChange={(e) =>
                              update(i, "joiningDate", e.target.value)
                            }
                          />
                        </td>
                      </>
                    ) : (
                      <td colSpan="4" className="rejected">
                        ❌ Rejected
                      </td>
                    )}

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {step >= 2 && (
          <button className="big-action-btn" onClick={sendOffer}>
            🚀 Send Offer Letter
          </button>
        )}

      </div>
    </div>
  );
}