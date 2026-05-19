import React, { useEffect, useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import "../../styles.css";
import API from "../../services/api";

// ─── helpers ──────────────────────────────────────────────────────────────────
const initials = (name = "") =>
  name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

const openGmailCompose = ({ to_email, from_name, subject, body_hint = "" }) => {
  const to = encodeURIComponent(to_email);
  const sub = encodeURIComponent(`Re: ${subject}`);
  const body = encodeURIComponent(
    body_hint ||
    `Dear ${from_name || "Candidate"},\n\nThank you for reaching out.\n\nRegards,\nHR Team`
  );
  window.open(
    `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${sub}&body=${body}`,
    "_blank"
  );
};

// ══════════════════════════════════════════════════════════════════════════════
export default function FinalPage() {
  const [stage, setStage] = useState(1);
  const [candidates, setCandidates] = useState([]);
  const [dateTime, setDateTime] = useState("");
  const [timeLeft, setTimeLeft] = useState("");
  const [sending, setSending] = useState(false);

  const [bellOpen, setBellOpen] = useState(false);
  const [replies, setReplies] = useState([]);
  const [loadingBell, setLoadingBell] = useState(false);
  const bellRef = useRef(null);

  // ── hydrate ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("pipeline") || "{}");
    if (saved.stage) setStage(saved.stage);
    if (saved.dateTime) setDateTime(saved.dateTime);
    if (saved.candidates?.length) {
      setCandidates(saved.candidates);
    } else {
      const sel = JSON.parse(localStorage.getItem("selectedCandidates") || "[]");
      if (sel.length) {
        setCandidates(sel.map((c) => ({
          ...c,
          attendance: "pending",
          status: "selected",
          roleType: "Full-Time",
          jobRole: c.jobRole || "",
          salary: "",
          joiningDate: "",
        })));
      }
    }
  }, []);

  // ── auto-save ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!candidates.length && !dateTime) return;
    localStorage.setItem("pipeline", JSON.stringify({ stage, dateTime, candidates }));
  }, [stage, dateTime, candidates]);

  // ── countdown ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!dateTime || stage < 2) return;
    const tick = () => {
      const diff = new Date(dateTime).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Interview time reached"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff / 3600000) % 24);
      const m = Math.floor((diff / 60000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m left` : `${h}h ${m}m ${s}s left`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [dateTime, stage]);

  // ── fetch replies ──────────────────────────────────────────────────────────
  const fetchReplies = useCallback(async (silent = false) => {
    if (!silent) setLoadingBell(true);
    try {
      const res = await API.get("/email-replies");
      if (res.data?.replies) setReplies(res.data.replies);
    } catch { /* silent */ }
    finally { if (!silent) setLoadingBell(false); }
  }, []);

  // ── poll attendance + replies every 30s in stage 2 ────────────────────────
  // (was 10s — reduced to match backend cache TTL so we don't hammer IMAP)
  useEffect(() => {
    if (stage !== 2) return;
    const poll = async () => {
      try {
        const attRes = await API.get("/attendance");
        if (attRes.data?.attendance) {
          const attMap = attRes.data.attendance;
          setCandidates((prev) =>
            prev.map((c) => {
              const key = (c.email || "").toLowerCase().trim();
              const remote = attMap[key];
              if (!remote) return c;

              const mapped =
                remote.status === "Confirmed" ? "confirmed" :
                  remote.status === "Declined" ? "declined" :
                    remote.status === "Issue" ? "issue" : "pending";

              return {
                ...c,
                attendance: mapped,
                repliedAt: remote.replied_at || c.repliedAt,
                replyBody: remote.reply_body || c.replyBody,   // ← issue message
              };
            })
          );
        }
        await fetchReplies(true);
      } catch { /* silent */ }
    };
    poll();
    const id = setInterval(poll, 30000);  // 30 s to match cache TTL
    return () => clearInterval(id);
  }, [stage, fetchReplies]);

  // ── close bell on outside click ───────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const update = useCallback((i, field, value) => {
    setCandidates((prev) => {
      const c = [...prev];
      c[i] = { ...c[i], [field]: value };
      return c;
    });
  }, []);

  // ── ACTIONS ────────────────────────────────────────────────────────────────
  const scheduleInterview = async () => {
    if (!dateTime) { toast.error("Pick a date & time first"); return; }
    if (!candidates.length) { toast.error("No candidates in pipeline"); return; }
    setSending(true);
    try {
      await API.post("/schedule", { date: dateTime, candidates });
      toast.success("Interview mails sent! Waiting for responses…");
      setStage(2);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to send mails");
    } finally { setSending(false); }
  };

  const proceedToOffer = () => {
    const attending = candidates.filter((c) => c.attendance === "confirmed");
    if (!attending.length) { toast.error("No confirmed candidates yet"); return; }
    setCandidates((prev) => prev.map((c) => ({
      ...c,
      status: c.attendance === "confirmed" ? "selected" : "rejected",
    })));
    setStage(3);
  };

  const sendOffer = async () => {
    const selected = candidates.filter((c) => c.status === "selected");
    if (!selected.length) { toast.error("No selected candidates"); return; }
    for (const c of selected) {
      if (!c.email) { toast.error(`Missing email for ${c.name}`); return; }
      if (!c.jobRole) { toast.error(`Fill job role for ${c.name}`); return; }
      if (!c.salary) { toast.error(`Fill ${c.roleType === 'Intern' ? 'stipend' : 'salary'} for ${c.name}`); return; }
      if (c.roleType === 'Intern' && !c.months) { toast.error(`Fill months for ${c.name}`); return; }
      if (!c.joiningDate) { toast.error(`Fill joining date for ${c.name}`); return; }
    }
    setSending(true);
    try {
      await API.post("/offer-letter", {
        candidates: selected.map((c) => ({
          name: c.name, email: c.email,
          jobRole: c.jobRole, roleType: c.roleType,
          salary: c.salary, months: c.months || "", joiningDate: c.joiningDate, status: c.status,
        })),
      });
      toast.success("Offer letters sent successfully 💖!");

      const history = JSON.parse(localStorage.getItem("offerHistory") || "[]");
      localStorage.setItem("offerHistory", JSON.stringify([{
        sentAt: new Date().toISOString(),
        candidates: selected.map((c) => ({
          name: c.name || "", email: c.email || "", jobRole: c.jobRole || "",
          roleType: c.roleType || "Full-Time", salary: c.salary || "", months: c.months || "",
          joiningDate: c.joiningDate || "", score: c.score || 0, status: c.status || "selected",
        })),
      }, ...history]));

      const allCands = JSON.parse(localStorage.getItem("candidates") || "[]");
      localStorage.setItem("candidates",
        JSON.stringify(allCands.filter((c) => !selected.some((s) => s.email === c.email)))
      );
      localStorage.setItem("pipeline", JSON.stringify({ stage: 1, dateTime: "", candidates: [] }));
      localStorage.removeItem("selectedCandidates");
      setCandidates([]); setDateTime(""); setStage(1); setReplies([]);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Offer send failed");
    } finally { setSending(false); }
  };

  // ── derived ────────────────────────────────────────────────────────────────
  const confirmed = candidates.filter((c) => c.attendance === "confirmed").length;
  const declined = candidates.filter((c) => c.attendance === "declined").length;
  const pending = candidates.filter((c) => c.attendance === "pending").length;
  const hasIssue = candidates.filter((c) => c.attendance === "issue").length;

  const issueReplies = replies.filter((r) => r.reply_type === "issue");
  const notifCount = replies.filter((r) => r.reply_type !== "confirmed").length;

  // ══════════════════════════════════════════════════════════════════════════
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.28 }}
      className="flex-col gap-4"
      style={{ position: "relative" }}
    >
      <div className="glass-card">

        {/* ── HEADER ──────────────────────────────────────────────────────── */}
        <div style={styles.header}>
          <h2 className="upload-card-title">🚀 Hiring Pipeline</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>

            {stage === 2 && timeLeft && (
              <span style={styles.notifBadge}>🔔 {timeLeft}</span>
            )}

            {/* ── NOTIFICATION BELL ── */}
            {stage === 2 && (
              <div style={{ position: "relative" }} ref={bellRef}>
                <button
                  style={{
                    ...styles.bellBtn,
                    boxShadow: notifCount > 0
                      ? "0 0 0 2px rgba(232,85,85,0.5), 0 0 12px rgba(232,85,85,0.3)"
                      : "none",
                  }}
                  title="Candidate replies & issues"
                  onClick={() => {
                    const opening = !bellOpen;
                    setBellOpen(opening);
                    if (opening) fetchReplies();
                  }}
                >
                  🔔
                  {notifCount > 0 && (
                    <span style={styles.unreadDot}>{notifCount}</span>
                  )}
                </button>

                <AnimatePresence>
                  {bellOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92, y: -8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: -8 }}
                      transition={{ duration: 0.18 }}
                      style={styles.issuePanel}
                    >
                      {/* Panel header */}
                      <div style={styles.issuePanelHeader}>
                        <span style={{ fontWeight: 600, fontSize: 13, color: "var(--text-primary)" }}>
                          📬 Candidate Replies
                        </span>
                        <button
                          onClick={() => fetchReplies()}
                          style={styles.refreshBtn}
                          disabled={loadingBell}
                        >
                          {loadingBell ? "…" : "🔄 Refresh"}
                        </button>
                      </div>

                      {/* Issue alert banner */}
                      {issueReplies.length > 0 && (
                        <div style={styles.issueBanner}>
                          <span style={{ fontSize: 13 }}>⚠️</span>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>
                            {issueReplies.length} candidate{issueReplies.length > 1 ? "s have" : " has"} an issue — reply needed
                          </span>
                        </div>
                      )}

                      {/* Reply list */}
                      <div style={{ maxHeight: 440, overflowY: "auto" }}>
                        {loadingBell ? (
                          <p style={{ ...styles.muted, textAlign: "center", padding: "20px" }}>
                            Checking inbox…
                          </p>
                        ) : replies.length === 0 ? (
                          <p style={{ ...styles.muted, textAlign: "center", padding: "24px" }}>
                            No replies yet
                          </p>
                        ) : (
                          [...replies].sort((a, b) =>
                            a.reply_type === "issue" ? -1 : b.reply_type === "issue" ? 1 : 0
                          ).map((r, i) => (
                            <div
                              key={i}
                              style={{
                                ...styles.issueItem,
                                borderLeft: `3px solid ${r.reply_type === "confirmed" ? "#22c97a" :
                                    r.reply_type === "issue" ? "#e85555" : "#f5a623"
                                  }`,
                                background: r.reply_type === "issue"
                                  ? "rgba(232,85,85,0.04)" : "transparent",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                                <div>
                                  <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: "var(--text-primary)" }}>
                                    {r.from_name || r.from_email}
                                  </p>
                                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace" }}>
                                    {r.from_email}
                                  </p>
                                </div>
                                <span style={{
                                  padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700,
                                  background:
                                    r.reply_type === "confirmed" ? "#22c97a22" :
                                      r.reply_type === "issue" ? "#e8555522" : "#f5a62322",
                                  color:
                                    r.reply_type === "confirmed" ? "#22c97a" :
                                      r.reply_type === "issue" ? "#e85555" : "#f5a623",
                                }}>
                                  {r.reply_type === "confirmed" ? "✅ Confirmed" :
                                    r.reply_type === "issue" ? "⚠️ Issue" : "❓ Unknown"}
                                </span>
                              </div>

                              <p style={{ ...styles.muted, fontSize: 11, fontStyle: "italic", margin: "0 0 5px" }}>
                                {r.subject}
                              </p>

                              {/* ── Full message body visible in bell panel ── */}
                              <p style={{
                                fontSize: 12, color: "var(--text-primary)",
                                lineHeight: 1.6, margin: "0 0 10px",
                                maxHeight: 100, overflow: "hidden", overflowY: "auto",
                                whiteSpace: "pre-wrap",
                                background: r.reply_type === "issue" ? "rgba(232,85,85,0.06)" : "rgba(255,255,255,0.03)",
                                border: `0.5px solid ${r.reply_type === "issue" ? "rgba(232,85,85,0.2)" : "var(--border-color)"}`,
                                borderRadius: 8, padding: "8px 10px",
                              }}>
                                {r.body || "—"}
                              </p>

                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                                <span style={{ ...styles.muted, fontSize: 10 }}>{r.replied_at}</span>
                                <button
                                  onClick={() => {
                                    setBellOpen(false);
                                    openGmailCompose({
                                      to_email: r.from_email,
                                      from_name: r.from_name,
                                      subject: r.subject,
                                      body_hint:
                                        r.reply_type === "issue"
                                          ? `Dear ${r.from_name || "Candidate"},\n\nThank you for reaching out regarding your concern.\n\nPlease find the details below:\n\n[Your response here]\n\nRegards,\nHR Team\nNikita Build Tech`
                                          : "",
                                    });
                                  }}
                                  style={{
                                    ...styles.gmailBtn,
                                    background:
                                      r.reply_type === "issue"
                                        ? "rgba(232,85,85,0.85)"
                                        : "rgba(124,92,191,0.85)",
                                  }}
                                >
                                  <GmailIcon /> Reply via Gmail
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {/* ── STEP BAR ────────────────────────────────────────────────────── */}
        <StepBar stage={stage} />

        <AnimatePresence mode="wait">

          {/* ── STAGE 1: Schedule ─────────────────────────────────────────── */}
          {stage === 1 && (
            <SlideIn key="s1">
              <SectionLabel>Schedule interview</SectionLabel>
              <div style={styles.scheduleRow}>
                <input
                  type="datetime-local"
                  className="modern-input"
                  style={{ maxWidth: 240 }}
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                />
                <button className="btn-primary" onClick={scheduleInterview} disabled={sending}>
                  {sending ? "Sending…" : "📅 Schedule & Send Mail"}
                </button>
              </div>
              {candidates.length === 0 ? (
                <p style={styles.muted}>No candidates in pipeline. Go to Candidates page and select some.</p>
              ) : (
                <>
                  <SectionLabel style={{ marginTop: 20 }}>Candidates in pipeline</SectionLabel>
                  <div style={styles.tableWrapper}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Name</th>
                          <th style={styles.th}>Email</th>
                          <th style={styles.th}>ATS Score</th>
                          <th style={styles.th}>Job Role</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.map((c, i) => (
                          <tr key={i} className="row-animate">
                            <td style={styles.td}><div style={styles.nameCell}><Avatar name={c.name} />{c.name}</div></td>
                            <td style={{ ...styles.td, ...styles.muted }}>{c.email}</td>
                            <td style={styles.td}><ScoreBadge score={c.score} /></td>
                            <td style={{ ...styles.td, ...styles.muted }}>{c.jobRole || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </SlideIn>
          )}

          {/* ── STAGE 2: Waiting ──────────────────────────────────────────── */}
          {stage === 2 && (
            <SlideIn key="s2">
              <div style={styles.notifCard}>
                <div style={styles.notifIcon}>🔔</div>
                <div>
                  <div style={styles.notifTitle}>Interview scheduled</div>
                  <div style={styles.notifSub}>{fmtDate(dateTime)}</div>
                </div>
                <div style={{ marginLeft: "auto", textAlign: "right" }}>
                  <div style={styles.countdown}>{timeLeft}</div>
                  <div style={styles.muted}>until interview</div>
                </div>
              </div>

              {/* ── STAT CARDS ── */}
              <div style={styles.statRow}>
                {[
                  { label: "Confirmed", value: confirmed, color: "#22c97a" },
                  { label: "Issue", value: hasIssue, color: "#e85555" },
                  { label: "Pending", value: pending, color: "#f5a623" },
                  { label: "Total", value: candidates.length, color: "var(--text-primary)" },
                ].map((s) => (
                  <div key={s.label} style={styles.statCard}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
                    <div style={styles.muted}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* ── ISSUE CANDIDATES ALERT CARD — now shows message body ── */}
              {hasIssue > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={styles.issueAlertCard}
                >
                  <span style={{ fontSize: 16 }}>⚠️</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#e85555", marginBottom: 8 }}>
                      {hasIssue} candidate{hasIssue > 1 ? "s have" : " has"} reported an issue
                    </div>

                    {candidates.filter((c) => c.attendance === "issue").map((c, i) => (
                      <div key={i} style={styles.issueAlertBlock}>
                        {/* Name + email + reply button row */}
                        <div style={styles.issueAlertRow}>
                          <Avatar name={c.name} />
                          <div style={{ flex: 1 }}>
                            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>
                              {c.name}
                            </span>
                            <span style={{ ...styles.muted, marginLeft: 8 }}>{c.email}</span>
                          </div>
                          <button
                            style={styles.gmailBtnInline}
                            onClick={() => openGmailCompose({
                              to_email: c.email,
                              from_name: c.name,
                              subject: "Interview Scheduled",
                              body_hint: `Dear ${c.name},\n\nThank you for reaching out regarding your concern.\n\nPlease find the details below:\n\n[Your response here]\n\nRegards,\nHR Team\nNikita Build Tech`,
                            })}
                          >
                            <GmailIcon /> Reply via Gmail
                          </button>
                        </div>

                        {/* ── Candidate's actual issue message ── */}
                        {c.replyBody ? (
                          <div style={styles.issueMessageBox}>
                            <div style={styles.issueMessageLabel}>💬 Candidate's message:</div>
                            <div style={styles.issueMessageText}>{c.replyBody}</div>
                          </div>
                        ) : (
                          <div style={{ ...styles.muted, fontSize: 11, marginTop: 4, marginLeft: 40 }}>
                            Message not available — check bell panel for full reply
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              <SectionLabel style={{ marginTop: 16 }}>
                Live attendance — who showed up?
                <span style={{ ...styles.muted, marginLeft: 8, textTransform: "none", letterSpacing: 0 }}>
                  (auto-refreshes every 30s)
                </span>
              </SectionLabel>
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ ...styles.th, minWidth: 200 }}>Candidate</th>
                      <th style={{ ...styles.th, minWidth: 90 }}>ATS Score</th>
                      <th style={{ ...styles.th, minWidth: 120 }}>Job Role</th>
                      <th style={{ ...styles.th, minWidth: 110 }}>Attendance</th>
                      <th style={{ ...styles.th, minWidth: 150 }}>Replied At</th>
                      <th style={{ ...styles.th, minWidth: 160 }}>Override</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c, i) => (
                      <motion.tr
                        key={i}
                        className="row-animate"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        style={{
                          background: c.attendance === "issue"
                            ? "rgba(232,85,85,0.04)" : "transparent",
                        }}
                      >
                        <td style={styles.td}>
                          <div style={styles.nameCell}>
                            <Avatar name={c.name} />
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</div>
                              <div style={styles.muted}>{c.email}</div>
                              {/* ── Show issue message inline in table row ── */}
                              {c.attendance === "issue" && c.replyBody && (
                                <div style={styles.tableIssueMsg}>
                                  💬 {c.replyBody}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td style={styles.td}><ScoreBadge score={c.score} /></td>
                        <td style={{ ...styles.td, ...styles.muted }}>{c.jobRole || "—"}</td>
                        <td style={styles.td}><AttendBadge status={c.attendance} /></td>
                        <td style={{ ...styles.td, ...styles.muted }}>
                          {c.repliedAt ? fmtDate(c.repliedAt) : "—"}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <select
                              className="modern-select"
                              style={{ padding: "5px 8px", fontSize: 12, flex: 1 }}
                              value={c.attendance}
                              onChange={(e) => update(i, "attendance", e.target.value)}
                            >
                              <option value="confirmed">✅ Confirmed</option>
                              <option value="issue">⚠️ Issue</option>
                              <option value="declined">❌ Declined</option>
                              <option value="pending">⏳ Pending</option>
                            </select>
                            {c.attendance === "issue" && (
                              <button
                                title={`Reply to ${c.name} via Gmail`}
                                style={styles.gmailIconBtn}
                                onClick={() => openGmailCompose({
                                  to_email: c.email,
                                  from_name: c.name,
                                  subject: "Interview Scheduled",
                                })}
                              >
                                <GmailIcon />
                              </button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 20, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <div style={styles.muted}>{confirmed} confirmed · {declined} declined · {hasIssue} issue · {pending} pending</div>
                <div style={{ flex: 1 }} />
                <button
                  className="btn-primary"
                  onClick={proceedToOffer}
                  disabled={confirmed === 0}
                  style={{ opacity: confirmed === 0 ? 0.5 : 1 }}
                >
                  📋 Proceed to Offer ({confirmed} confirmed)
                </button>
              </div>
            </SlideIn>
          )}

          {/* ── STAGE 3: Offer ────────────────────────────────────────────── */}
          {stage === 3 && (
            <SlideIn key="s3">
              <SectionLabel>Select candidates & fill offer details</SectionLabel>
              <p style={{ ...styles.muted, marginBottom: 16 }}>
                Only candidates marked <strong style={{ color: "#22c97a" }}>Selected</strong> will receive offer letters.
              </p>
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ ...styles.th, minWidth: 190 }}>Name</th>
                      <th style={{ ...styles.th, minWidth: 85 }}>Score</th>
                      <th style={{ ...styles.th, minWidth: 130 }}>Decision</th>
                      <th style={{ ...styles.th, minWidth: 120 }}>Role Type</th>
                      <th style={{ ...styles.th, minWidth: 150 }}>Job Role</th>
                      <th style={{ ...styles.th, minWidth: 120 }}>CTC / Stipend</th>
                      <th style={{ ...styles.th, minWidth: 100 }}>Months</th>
                      <th style={{ ...styles.th, minWidth: 150 }}>Joining Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c, i) => (
                      <tr
                        key={i}
                        className="row-animate"
                        style={{ opacity: c.status === "rejected" ? 0.45 : 1, transition: "opacity 0.25s" }}
                      >
                        <td style={styles.td}>
                          <div style={styles.nameCell}>
                            <Avatar name={c.name} />
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: "nowrap" }}>{c.name}</div>
                              <div style={{ ...styles.muted, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.email}</div>
                            </div>
                          </div>
                        </td>
                        <td style={styles.td}><ScoreBadge score={c.score} /></td>
                        <td style={styles.td}>
                          <select
                            className="modern-select"
                            style={{ width: "100%", fontSize: 12 }}
                            value={c.status}
                            onChange={(e) => update(i, "status", e.target.value)}
                          >
                            <option value="selected">✅ Selected</option>
                            <option value="rejected">❌ Rejected</option>
                          </select>
                        </td>
                        {c.status === "selected" ? (
                          <>
                            <td style={styles.td}>
                              <select className="modern-select" style={{ width: "100%", fontSize: 12 }} value={c.roleType || "Full-Time"} onChange={(e) => update(i, "roleType", e.target.value)}>
                                <option value="Full-Time">Full-Time</option>
                                <option value="Intern">Intern</option>

                              </select>
                            </td>
                            <td style={styles.td}>
                              <input className="modern-input" placeholder="e.g. Frontend Dev" value={c.jobRole} style={{ width: "100%", boxSizing: "border-box", fontSize: 12 }} onChange={(e) => update(i, "jobRole", e.target.value)} />
                            </td>
                            <td style={styles.td}>
                              <input className="modern-input" placeholder={c.roleType === 'Intern' ? "e.g. 5000" : "e.g. 8.5"} type={c.roleType === 'Intern' ? 'text' : 'number'} min="0" value={c.salary || ''} style={{ width: "100%", boxSizing: "border-box", fontSize: 12 }} onChange={(e) => update(i, "salary", e.target.value)} />
                            </td>
                            <td style={styles.td}>
                              {c.roleType === 'Intern' ? (
                                <input type="number" className="modern-input" placeholder="e.g. 6" value={c.months || ''} style={{ width: "100%", boxSizing: "border-box", fontSize: 12 }} onChange={(e) => update(i, "months", e.target.value)} />
                              ) : (
                                <span style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', display: 'block' }}>—</span>
                              )}
                            </td>
                            <td style={styles.td}>
                              <input type="date" className="modern-input" value={c.joiningDate || ''} style={{ width: "100%", boxSizing: "border-box", fontSize: 12 }} onChange={(e) => update(i, "joiningDate", e.target.value)} />
                            </td>
                          </>
                        ) : (
                          <td colSpan={5} style={styles.td}>
                            <span style={{ color: "#e85555", fontSize: 12, background: "rgba(232,85,85,0.1)", padding: "4px 12px", borderRadius: 8, whiteSpace: "nowrap" }}>
                              ❌ Not proceeding — will be removed
                            </span>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={styles.offerSummary}>
                <div style={styles.summaryItem}>
                  <span style={{ color: "#22c97a", fontWeight: 700, fontSize: 18 }}>{candidates.filter((c) => c.status === "selected").length}</span>
                  <span style={styles.muted}>will receive offer</span>
                </div>
                <div style={styles.summaryDivider} />
                <div style={styles.summaryItem}>
                  <span style={{ color: "#e85555", fontWeight: 700, fontSize: 18 }}>{candidates.filter((c) => c.status === "rejected").length}</span>
                  <span style={styles.muted}>will be removed</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
                <button className="btn-secondary" onClick={() => setStage(2)}>← Back</button>
                <button
                  className="btn-primary"
                  style={{ flex: 1, opacity: sending ? 0.7 : 1 }}
                  onClick={sendOffer}
                  disabled={sending}
                >
                  {sending ? "Sending…" : `🚀 Send Offer Letters (${candidates.filter((c) => c.status === "selected").length} selected)`}
                </button>
              </div>
            </SlideIn>
          )}

        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ══════════════════════════════════════════════════════════════════════════════

function GmailIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }}>
      <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" fill="currentColor" />
    </svg>
  );
}

function StepBar({ stage }) {
  const steps = ["Schedule Interview", "Poll Status & Confirm", "Generate Offer Letter"];
  return (
    <div style={{ display: "flex", gap: 12, marginBottom: 28, flexWrap: "wrap", width: "100%" }}>
      {steps.map((s, i) => {
        const n = i + 1;
        const done = stage > n;
        const active = stage === n;
        return (
          <div key={s} style={{
            flex: 1,
            minWidth: "160px",
            padding: "14px 20px",
            borderRadius: "16px",
            fontSize: "13px",
            fontWeight: "700",
            background: done
              ? "rgba(16, 185, 129, 0.08)"
              : active
                ? "var(--gradient-primary)"
                : "rgba(15, 23, 42, 0.02)",
            color: done
              ? "var(--accent-success)"
              : active
                ? "#ffffff"
                : "var(--text-muted)",
            border: done
              ? "1px solid rgba(16, 185, 129, 0.2)"
              : active
                ? "none"
                : "1px solid var(--border-color)",
            boxShadow: active ? "var(--shadow-glow)" : "none",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          }}>
            <span style={{
              width: "24px",
              height: "24px",
              borderRadius: "50%",
              background: done
                ? "rgba(16, 185, 129, 0.2)"
                : active
                  ? "rgba(255, 255, 255, 0.25)"
                  : "rgba(15, 23, 42, 0.06)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "11px",
              fontWeight: "800",
            }}>
              {done ? "✓" : n}
            </span>
            {s}
          </div>
        );
      })}
    </div>
  );
}

function SlideIn({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22 }}
    >
      {children}
    </motion.div>
  );
}

function SectionLabel({ children, style }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 500, textTransform: "uppercase",
      letterSpacing: "0.6px", color: "var(--text-muted)", marginBottom: 10, ...style,
    }}>
      {children}
    </div>
  );
}

function Avatar({ name }) {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: "50%",
      background: "rgba(124,92,191,0.25)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 11, fontWeight: 600,
      color: "var(--accent-primary, #a07de8)", flexShrink: 0,
    }}>
      {initials(name)}
    </div>
  );
}

function ScoreBadge({ score }) {
  const s = Number(score) || 0;
  const color = s >= 75 ? "#22c97a" : s >= 50 ? "#f5a623" : "#e85555";
  return (
    <span style={{
      background: `${color}22`, color,
      padding: "3px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap",
    }}>
      {s}%
    </span>
  );
}

function AttendBadge({ status }) {
  const map = {
    confirmed: { label: "✅ Confirmed", color: "#22c97a" },
    declined: { label: "❌ Declined", color: "#e85555" },
    issue: { label: "⚠️ Issue", color: "#e85555" },
    pending: { label: "⏳ Pending", color: "#f5a623" },
  };
  const { label, color } = map[status] || map.pending;
  return (
    <span style={{
      background: `${color}20`, color,
      padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 500, whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}

// ── inline styles ─────────────────────────────────────────────────────────────
const styles = {
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  scheduleRow: { display: "flex", gap: 12, alignItems: "center", marginBottom: 16, flexWrap: "wrap" },
  muted: { fontSize: 12, color: "var(--text-muted)" },
  nameCell: { display: "flex", alignItems: "center", gap: 8 },
  tableWrapper: { width: "100%", overflowX: "auto", borderRadius: 10, border: "0.5px solid var(--border-color)", marginBottom: 4 },
  table: { width: "100%", minWidth: 700, borderCollapse: "collapse", fontSize: 13 },
  th: {
    padding: "10px 14px", textAlign: "left", fontSize: 11, fontWeight: 600,
    textTransform: "uppercase", letterSpacing: "0.5px",
    color: "var(--text-muted)", borderBottom: "0.5px solid var(--border-color)",
    background: "var(--silver-gradient)", whiteSpace: "nowrap",
  },
  td: { padding: "10px 14px", borderBottom: "0.5px solid var(--border-color)", verticalAlign: "middle" },
  notifCard: {
    display: "flex", alignItems: "center", gap: 14,
    padding: "14px 18px", borderRadius: 12,
    background: "rgba(124,92,191,0.1)", border: "0.5px solid rgba(124,92,191,0.35)",
    marginBottom: 20, flexWrap: "wrap",
  },
  notifIcon: { fontSize: 24 },
  notifTitle: { fontSize: 14, fontWeight: 600, color: "var(--text-primary)" },
  notifSub: { fontSize: 12, color: "var(--text-muted)", marginTop: 2 },
  countdown: { fontSize: 15, fontWeight: 700, color: "var(--accent-blue)" },
  notifBadge: {
    background: "rgba(37, 99, 235, 0.08)", color: "var(--accent-blue)",
    border: "0.5px solid rgba(37, 99, 235, 0.2)",
    padding: "5px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600,
  },
  statRow: { display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" },
  statCard: {
    flex: 1, minWidth: 80,
    background: "var(--silver-gradient)",
    border: "var(--silver-border)", borderRadius: 10, padding: "12px 14px",
    boxShadow: "var(--silver-shadow)",
  },
  // Bell
  bellBtn: {
    position: "relative",
    background: "var(--silver-gradient)", border: "var(--silver-border)",
    borderRadius: "50%", width: 36, height: 36,
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer", fontSize: 16, transition: "all 0.2s",
    boxShadow: "0 2px 5px rgba(0,0,0,0.05), inset 0 1px 2px rgba(255,255,255,1)"
  },
  unreadDot: {
    position: "absolute", top: -4, right: -4,
    background: "#ef4444", color: "#fff", borderRadius: "50%",
    width: 16, height: 16, fontSize: 10, fontWeight: 700,
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  issuePanel: {
    position: "absolute", top: 44, right: 0, zIndex: 999, width: 400,
    background: "#ffffff",
    border: "var(--silver-border)",
    borderRadius: 14, boxShadow: "0 16px 40px rgba(0,0,0,0.1), inset 0 2px 4px rgba(255,255,255,1)", overflow: "hidden",
  },
  issuePanelHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "12px 16px", borderBottom: "1px solid var(--border-color)",
  },
  issueBanner: {
    display: "flex", alignItems: "center", gap: 8,
    padding: "8px 14px",
    background: "rgba(232,85,85,0.12)",
    borderBottom: "0.5px solid rgba(232,85,85,0.25)",
    color: "#e85555",
  },
  refreshBtn: {
    background: "transparent", border: "0.5px solid var(--border-color)",
    color: "var(--text-muted)", borderRadius: 8, padding: "4px 10px", fontSize: 11, cursor: "pointer",
  },
  issueItem: { padding: "12px 14px", borderBottom: "0.5px solid var(--border-color)", paddingLeft: 12 },
  gmailBtn: {
    display: "flex", alignItems: "center",
    color: "#fff", border: "none", borderRadius: 8,
    padding: "5px 12px", fontSize: 11, fontWeight: 600, cursor: "pointer",
    whiteSpace: "nowrap",
  },
  gmailBtnInline: {
    display: "flex", alignItems: "center",
    background: "rgba(232,85,85,0.85)", color: "#fff",
    border: "none", borderRadius: 8,
    padding: "5px 12px", fontSize: 11, fontWeight: 600, cursor: "pointer",
    whiteSpace: "nowrap", flexShrink: 0,
  },
  gmailIconBtn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    background: "rgba(232,85,85,0.15)", color: "#e85555",
    border: "0.5px solid rgba(232,85,85,0.4)", borderRadius: 8,
    padding: "5px 8px", cursor: "pointer", flexShrink: 0,
  },
  // Issue alert card
  issueAlertCard: {
    display: "flex", gap: 12, alignItems: "flex-start",
    padding: "14px 16px", borderRadius: 12,
    background: "rgba(232,85,85,0.08)",
    border: "1px solid rgba(232,85,85,0.3)",
    marginBottom: 12,
  },
  issueAlertBlock: {
    borderTop: "0.5px solid rgba(232,85,85,0.15)",
    paddingTop: 8,
    marginTop: 6,
  },
  issueAlertRow: {
    display: "flex", alignItems: "center", gap: 10,
    paddingBottom: 6,
  },
  // ── NEW: message box shown below each issue candidate ──
  issueMessageBox: {
    marginLeft: 40,
    marginTop: 4,
    padding: "8px 12px",
    borderRadius: 8,
    background: "rgba(232,85,85,0.07)",
    border: "0.5px solid rgba(232,85,85,0.25)",
  },
  issueMessageLabel: {
    fontSize: 10, fontWeight: 600, color: "#e85555",
    textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4,
  },
  issueMessageText: {
    fontSize: 12, color: "var(--text-primary)",
    lineHeight: 1.65, whiteSpace: "pre-wrap",
    maxHeight: 90, overflowY: "auto",
  },
  // ── Issue message shown inline inside table row ──
  tableIssueMsg: {
    marginTop: 5,
    fontSize: 11, color: "var(--text-muted)",
    lineHeight: 1.5, whiteSpace: "pre-wrap",
    maxHeight: 54, overflow: "hidden",
    background: "rgba(232,85,85,0.06)",
    border: "0.5px solid rgba(232,85,85,0.2)",
    borderRadius: 6, padding: "4px 8px",
    maxWidth: 280,
  },
  // Offer
  offerSummary: {
    display: "flex", alignItems: "center", gap: 16, marginTop: 16,
    padding: "12px 16px",
    background: "var(--card-bg, rgba(255,255,255,0.03))",
    border: "0.5px solid var(--border-color)", borderRadius: 10,
  },
  summaryItem: { display: "flex", gap: 8, alignItems: "center", fontSize: 13 },
  summaryDivider: { width: 1, height: 24, background: "var(--border-color)" },
};
