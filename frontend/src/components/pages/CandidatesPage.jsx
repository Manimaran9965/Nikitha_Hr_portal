import React, {
  useEffect,
  useState
} from "react";

import toast from "react-hot-toast";

import "../../styles.css";

import API from "../../services/api";

import {
  useNavigate
} from "react-router-dom";

import {
  motion
} from "framer-motion";

export default function CandidatesPage() {

  const navigate = useNavigate();

  // =========================================
  // STATES
  // =========================================
  const [candidates, setCandidates] =
    useState([]);

  const [
    shortlistedCandidates,
    setShortlistedCandidates
  ] = useState([]);

  const [
    googleCandidates,
    setGoogleCandidates
  ] = useState([]);

  const [filteredData, setFilteredData] =
    useState([]);

  // =========================================
  // ATS MODAL
  // =========================================
  const [showATSModal, setShowATSModal] =
    useState(false);

  const [minATS, setMinATS] =
    useState("");

  // =========================================
  // GOOGLE FORM MODAL
  // =========================================
  const [
    showGoogleModal,
    setShowGoogleModal
  ] = useState(false);

  const [closeTime, setCloseTime] =
    useState("");

  // =========================================
  // TIMER
  // =========================================
  const [remainingTime, setRemainingTime] =
    useState("");

  // =========================================
  // FILTERS
  // =========================================
  const [search, setSearch] =
    useState("");

  const [degreeFilter, setDegreeFilter] =
    useState("");

  const [
    experienceFilter,
    setExperienceFilter
  ] = useState("");

  const [
    noticeFilter,
    setNoticeFilter
  ] = useState("");

  // =========================================
  // SHOW FINAL
  // =========================================
  const [showFilters, setShowFilters] =
    useState(false);

  // =========================================
  // LOAD PAGE
  // =========================================
  useEffect(() => {

    const stored =
      JSON.parse(
        localStorage.getItem("candidates")
      ) || [];

    const data = stored.map((c) => ({
      ...c,
      selected: false
    }));

    setCandidates(data);

    const currentBatch =
      JSON.stringify(
        data.map((c) => c.email)
      );

    const savedBatch =
      localStorage.getItem(
        "candidateBatch"
      );

    // =====================================
    // NEW BATCH
    // =====================================
    if (
      currentBatch &&
      currentBatch !== "[]" &&
      currentBatch !== savedBatch
    ) {

      setShowATSModal(true);

      localStorage.setItem(
        "candidateBatch",
        currentBatch
      );

      localStorage.removeItem(
        "shortlistedCandidates"
      );

      localStorage.removeItem(
        "closeTime"
      );

      localStorage.removeItem(
        "googleFormCompleted"
      );

    }

    // =====================================
    // OLD BATCH
    // =====================================
    else {

      const shortlisted =
        JSON.parse(
          localStorage.getItem(
            "shortlistedCandidates"
          )
        ) || [];

      setShortlistedCandidates(
        shortlisted
      );

      const savedCloseTime =
        localStorage.getItem(
          "closeTime"
        );

      if (savedCloseTime) {

        setCloseTime(savedCloseTime);
      }

      const completed =
        localStorage.getItem(
          "googleFormCompleted"
        );

      if (completed === "true") {

        setShowFilters(true);

        loadGoogleCandidates();
      }
    }

  }, []);

  // =========================================
  // ATS FILTER
  // =========================================
  const applyATSFilter = () => {

    if (!minATS) {

      toast.error(
        "Enter ATS Score"
      );

      return;
    }

    const filtered =
      candidates.filter(
        (c) =>
          Number(c.score) >=
          Number(minATS)
      );

    setShortlistedCandidates(filtered);

    localStorage.setItem(
      "shortlistedCandidates",
      JSON.stringify(filtered)
    );

    setShowATSModal(false);

    toast.success(
      `${filtered.length} candidates shortlisted`
    );
  };

  // =========================================
  // TIMER
  // =========================================
  useEffect(() => {

    if (!closeTime) return;

    const interval =
      setInterval(() => {

        const end =
          new Date(closeTime).getTime();

        const now =
          new Date().getTime();

        const distance =
          end - now;

        // =================================
        // TIMER END
        // =================================
        if (distance <= 0) {

          clearInterval(interval);

          setRemainingTime(
            "Google Form Closed"
          );

          setShowFilters(true);

          localStorage.setItem(
            "googleFormCompleted",
            "true"
          );

          loadGoogleCandidates();

          return;
        }

        const hours =
          Math.floor(
            distance /
            (1000 * 60 * 60)
          );

        const minutes =
          Math.floor(
            (
              distance %
              (1000 * 60 * 60)
            ) /
            (1000 * 60)
          );

        const seconds =
          Math.floor(
            (
              distance %
              (1000 * 60)
            ) / 1000
          );

        setRemainingTime(
          `${hours}h ${minutes}m ${seconds}s`
        );

      }, 1000);

    return () =>
      clearInterval(interval);

  }, [closeTime]);

  // =========================================
  // LOAD GOOGLE CANDIDATES
  // =========================================
  const loadGoogleCandidates =
    async () => {

      try {

        const res =
          await API.get(
            "/google-form-candidates"
          );

        const data =
          (
            res.data.candidates || []
          ).map((c) => ({
            ...c,
            selected: false
          }));

        setGoogleCandidates(data);

        setFilteredData(data);

      } catch (err) {

        console.log(err);

        toast.error(
          "Failed to load candidates"
        );
      }
    };

  // =========================================
  // FILTER
  // =========================================
  useEffect(() => {

    if (!showFilters) return;

    let data =
      [...googleCandidates];

    // SEARCH
    if (search) {

      data = data.filter((c) =>
        (
          c.name || ""
        )
          .toLowerCase()
          .includes(
            search.toLowerCase()
          )
      );
    }

    // DEGREE
    if (degreeFilter) {

      data = data.filter((c) =>
        (
          c.degree || ""
        )
          .toLowerCase()
          .includes(
            degreeFilter.toLowerCase()
          )
      );
    }

    // EXPERIENCE
    if (experienceFilter) {

      data = data.filter((c) =>
        (
          c.experience || ""
        )
          .toLowerCase()
          .includes(
            experienceFilter.toLowerCase()
          )
      );
    }

    // NOTICE PERIOD
    if (noticeFilter) {

      data = data.filter((c) =>
        (
          c.joining || ""
        )
          .toLowerCase()
          .includes(
            noticeFilter.toLowerCase()
          )
      );
    }

    setFilteredData(data);

  }, [
    search,
    degreeFilter,
    experienceFilter,
    noticeFilter,
    googleCandidates,
    showFilters
  ]);

  // =========================================
  // SELECT
  // =========================================
  const toggleSelect = (index) => {

    const updated =
      [...filteredData];

    updated[index].selected =
      !updated[index].selected;

    setFilteredData(updated);
  };

  // =========================================
  // VIEW RESUME
  // =========================================
  const viewResume = (file) => {

    if (!file) {

      toast.error(
        "Resume not found"
      );

      return;
    }

    window.open(
      `http://localhost:8000/uploads/${file}`,
      "_blank"
    );
  };

  // =========================================
  // SEND GOOGLE FORM
  // =========================================
  const sendGoogleForm =
    async () => {

      if (!closeTime) {

        toast.error(
          "Select end time"
        );

        return;
      }

      try {

        const candidatesData =
          shortlistedCandidates.map(
            (c) => ({

              name:
                c.name ||
                "Candidate",

              email:
                c.email

            })
          );

        await API.post(
          "/send-google-form",
          {

            candidates:
              candidatesData,

            close_time:
              closeTime

          }
        );

        localStorage.setItem(
          "closeTime",
          closeTime
        );

        toast.success(
          "Google Form Sent Successfully ✅"
        );

        setShowGoogleModal(false);

      } catch (err) {

        console.log(err);

        toast.error(
          "Failed to send form ❌"
        );
      }
    };

  // =========================================
  // STOP TIMER
  // =========================================
  const stopTimer = () => {

    localStorage.removeItem(
      "closeTime"
    );

    localStorage.setItem(
      "googleFormCompleted",
      "true"
    );

    setCloseTime("");

    setRemainingTime("");

    setShowFilters(true);

    loadGoogleCandidates();

    toast.success(
      "Timer Stopped"
    );
  };

  // =========================================
  // FINAL ROUND
  // =========================================
  const goToFinal = () => {

    const selected =
      filteredData.filter(
        (c) => c.selected
      );

    if (selected.length === 0) {

      toast.error(
        "Select candidates"
      );

      return;
    }

    // SAVE SELECTED
    localStorage.setItem(
      "selectedCandidates",
      JSON.stringify(selected)
    );

    // REMOVE NON SELECTED
    const updatedCandidates =
      filteredData.filter(
        (c) => c.selected
      );

    setFilteredData(updatedCandidates);

    setGoogleCandidates(updatedCandidates);

    // RESET
    localStorage.removeItem(
      "candidateBatch"
    );

    localStorage.removeItem(
      "shortlistedCandidates"
    );

    localStorage.removeItem(
      "closeTime"
    );

    localStorage.removeItem(
      "googleFormCompleted"
    );

    localStorage.removeItem(
      "candidates"
    );

    toast.success(
      "Candidates moved to Final Round ✅"
    );

    navigate("/final");
  };

  // =========================================
  // SCORE STYLE
  // =========================================
  const getScoreClass = (score) => {

    if (score >= 75)
      return "badge badge-green";

    if (score >= 50)
      return "badge badge-yellow";

    return "badge badge-red";
  };

  return (

    <motion.div
      initial={{
        opacity: 0
      }}
      animate={{
        opacity: 1
      }}
      className="flex-col gap-4"
    >

      {/* ATS MODAL */}
      {showATSModal && (

        <div className="modal-overlay">

          <div
            className="modal-content"
            style={{
              maxWidth: "450px",
              textAlign: "center"
            }}
          >

            <h1>
              🎯 ATS Filter
            </h1>

            <p
              style={{
                color: "#94a3b8",
                marginBottom: "20px"
              }}
            >
              Enter minimum ATS score
            </p>

            <input
              type="number"
              className="modern-input"
              placeholder="Enter ATS Score"
              value={minATS}
              onChange={(e) =>
                setMinATS(
                  e.target.value
                )
              }
            />

            <button
              className="btn-primary"
              style={{
                width: "100%",
                marginTop: "20px"
              }}
              onClick={applyATSFilter}
            >
              Continue
            </button>

          </div>

        </div>

      )}

      {/* GOOGLE FORM MODAL */}
      {showGoogleModal && (

        <div className="modal-overlay">

          <div
            className="modal-content"
            style={{
              maxWidth: "450px",
              textAlign: "center"
            }}
          >

            <h1>
              📨 Send Google Form
            </h1>

            <input
              type="datetime-local"
              className="modern-input"
              value={closeTime}
              onChange={(e) =>
                setCloseTime(
                  e.target.value
                )
              }
            />

            <button
              className="btn-primary"
              style={{
                width: "100%",
                marginTop: "20px"
              }}
              onClick={sendGoogleForm}
            >
              Send Form
            </button>

          </div>

        </div>

      )}

      {/* MAIN */}
      <div className="glass-card">

        {/* HEADER */}
        <div className="hero mb-4">

          <h1>
            👥 Candidates Dashboard
          </h1>

          <p className="text-muted">
            AI ATS Recruitment System
          </p>

        </div>

        {/* TIMER */}
        {remainingTime && (

          <div
            style={{
              background:
                "linear-gradient(135deg,#6366f1,#a855f7)",
              padding: "25px",
              borderRadius: "20px",
              marginBottom: "25px",
              display: "flex",
              justifyContent:
                "space-between",
              alignItems: "center"
            }}
          >

            <div>

              <h2
                style={{
                  color: "white"
                }}
              >
                ⏳ Google Form Active
              </h2>

              <p
                style={{
                  color: "white",
                  fontSize: "28px",
                  fontWeight: "700"
                }}
              >
                {remainingTime}
              </p>

            </div>

            <button
              className="btn-outline"
              style={{
                background: "white",
                color: "#111827"
              }}
              onClick={stopTimer}
            >
              Stop Timer
            </button>

          </div>

        )}

        {/* SHORTLISTED */}
        {!showFilters && (

          <div className="glass-card">

            <div className="flex-between mb-4">

              <h3 className="upload-card-title">
                📄 ATS Shortlisted Candidates
              </h3>

              <button
                className="btn-primary"
                onClick={() =>
                  setShowGoogleModal(true)
                }
              >
                📨 Send Google Form
              </button>

            </div>

            <div className="table-container">

              <table className="modern-table">

                <thead>

                  <tr>

                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>ATS Score</th>
                    <th>Resume</th>

                  </tr>

                </thead>

                <tbody>

                  {shortlistedCandidates.map(
                    (c, i) => (

                      <tr key={i}>

                        <td>{c.name}</td>

                        <td>{c.email}</td>

                        <td>{c.phone}</td>

                        <td>

                          <span
                            className={getScoreClass(
                              c.score
                            )}
                          >
                            {c.score}%
                          </span>

                        </td>

                        <td>

                          <button
                            className="btn-outline"
                            onClick={() =>
                              viewResume(
                                c.filename
                              )
                            }
                          >
                            View
                          </button>

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </div>

        )}

        {/* FINAL FILTER */}
        {showFilters && (

          <>

            {/* FILTER BAR */}
            <div
              className="filter-bar"
              style={{
                marginTop: "20px",
                marginBottom: "20px",
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit,minmax(220px,1fr))",
                gap: "14px"
              }}
            >

              <input
                type="text"
                placeholder="Search Candidate Name"
                className="modern-input"
                value={search}
                onChange={(e) =>
                  setSearch(
                    e.target.value
                  )
                }
              />

              <select
                className="modern-input"
                value={degreeFilter}
                onChange={(e) =>
                  setDegreeFilter(
                    e.target.value
                  )
                }
              >
                <option value="">
                  Degree
                </option>

                <option>B.E</option>
                <option>B.Tech</option>
                <option>BSC</option>
                <option>MCA</option>
                <option>MBA</option>

              </select>

              <select
                className="modern-input"
                value={experienceFilter}
                onChange={(e) =>
                  setExperienceFilter(
                    e.target.value
                  )
                }
              >
                <option value="">
                  Experience
                </option>

                <option>
                  Fresher
                </option>

                <option>
                  1
                </option>

                <option>
                  2
                </option>

                <option>
                  3
                </option>

              </select>

              <select
                className="modern-input"
                value={noticeFilter}
                onChange={(e) =>
                  setNoticeFilter(
                    e.target.value
                  )
                }
              >
                <option value="">
                  Notice Period
                </option>

                <option>
                  Immediate
                </option>

                <option>
                  15 Days
                </option>

                <option>
                  30 Days
                </option>

                <option>
                  60 Days
                </option>

              </select>

            </div>

            {/* TABLE */}
            <div className="glass-card">

              <div
                className="flex-between"
                style={{
                  marginBottom: "20px"
                }}
              >

                <h3
                  className="upload-card-title"
                >
                  ✅ Google Form Filled Candidates
                </h3>

                <button
                  className="btn-primary"
                  onClick={goToFinal}
                >
                  🚀 Move To Final Round
                </button>

              </div>

              <div className="table-container">

                <table className="modern-table">

                  <thead>

                    <tr>

                      <th>Select</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Degree</th>
                      <th>Experience</th>
                      <th>Location</th>
                      <th>ATS Score</th>

                    </tr>

                  </thead>

                  <tbody>

                    {filteredData.length > 0 ? (

                      filteredData.map(
                        (c, i) => (

                          <tr key={i}>

                            <td>

                              <input
                                type="checkbox"
                                checked={
                                  c.selected || false
                                }
                                onChange={() =>
                                  toggleSelect(i)
                                }
                              />

                            </td>

                            <td>
                              {c.name}
                            </td>

                            <td>
                              {c.email}
                            </td>

                            <td>
                              {c.phone}
                            </td>

                            <td>
                              {c.degree}
                            </td>

                            <td>
                              {c.experience}
                            </td>

                            <td>
                              {c.location}
                            </td>

                            <td>

                              <span
                                className={getScoreClass(
                                  c.ats_score ||
                                  c.score
                                )}
                              >
                                {c.ats_score ||
                                  c.score}%
                              </span>

                            </td>

                          </tr>

                        )
                      )

                    ) : (

                      <tr>

                        <td
                          colSpan="8"
                          style={{
                            textAlign:
                              "center",
                            padding:
                              "30px",
                            color:
                              "#94a3b8"
                          }}
                        >
                          No Candidates Found
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </div>

          </>

        )}

      </div>

    </motion.div>

  );
}