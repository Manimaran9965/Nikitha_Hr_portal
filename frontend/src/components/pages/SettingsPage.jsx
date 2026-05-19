import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";

/* ─── scroll-lock ────────────────────────────────────────────────── */
function useScrollLock() {
  const scrollRef = useRef(null);
  const lockScroll = () => {
    const scroller = document.querySelector(".main-content") || window;
    const y = scroller === window ? window.scrollY : scroller.scrollTop;
    scrollRef.current = { scroller, y };
  };
  useLayoutEffect(() => {
    if (scrollRef.current === null) return;
    const { scroller, y } = scrollRef.current;
    if (scroller === window) window.scrollTo({ top: y, behavior: "instant" });
    else scroller.scrollTop = y;
    scrollRef.current = null;
  });
  return lockScroll;
}

/* ─── Tip Popover (💡 button → floating table) ───────────────────── */
function TipPopover({ rows }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="tip-anchor" ref={ref}>
      <button
        className={`tip-btn${open ? " tip-btn--active" : ""}`}
        onClick={() => setOpen((v) => !v)}
        title="Show template placeholders"
        type="button"
      >

        <span className="tip-btn-label">💡TIPS</span>
      </button>

      {open && (
        <div className="tip-popover">
          <div className="tip-popover-arrow" />
          <p className="tip-popover-heading">
            📌 Use these placeholders in your <strong>.docx</strong>
          </p>
          <table className="tip-table">
            <thead>
              <tr>
                <th>Placeholder</th>
                <th>Replaced with</th>
                <th>Example</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ placeholder, label, example }) => {
                const isAuto = placeholder === "issue_date";
                return (
                  <tr key={placeholder} className={isAuto ? "tip-row-auto" : ""}>
                    <td>
                      <code className="tip-chip">{`{${placeholder}}`}</code>
                      {isAuto && <span className="tip-auto-badge">AUTO</span>}
                    </td>
                    <td className="tip-col-label">{label}</td>
                    <td className="tip-col-example">{example}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="tip-note">
            💡 Both <code>{`{name}`}</code> and <code>{`{{name}}`}</code> are supported.
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── Section card ───────────────────────────────────────────────── */
function Section({ icon, title, desc, accent = "#2563eb", tipRows, children }) {
  return (
    <div className="sp-card">
      <div className="sp-card-header">
        <div className="sp-icon-box" style={{ background: accent + "18", color: accent }}>
          {icon}
        </div>
        <div className="sp-card-header-text">
          <h3 className="sp-card-title">{title}</h3>
          {desc && <p className="sp-card-desc">{desc}</p>}
        </div>
        {tipRows && (
          <div className="sp-card-tip">
            <TipPopover rows={tipRows} />
          </div>
        )}
      </div>
      <div className="sp-card-body">{children}</div>
    </div>
  );
}

/* ─── Small helpers ──────────────────────────────────────────────── */
function Label({ children }) {
  return <label className="sp-label">{children}</label>;
}
function ActionRow({ children }) {
  return <div className="sp-action-row">{children}</div>;
}
function UploadedBadge({ color = "green", children }) {
  return <div className={`sp-uploaded-badge sp-uploaded-badge--${color}`}>{children}</div>;
}

/* ─── Placeholder data ───────────────────────────────────────────── */
const FULLTIME_VARS = [
  { placeholder: "name", label: "Candidate's full name", example: "Manimaran P" },
  { placeholder: "salary", label: "Annual CTC / salary", example: "₹6,00,000 per annum" },
  { placeholder: "joining_date", label: "Date of joining", example: "01-06-2025" },
  { placeholder: "issue_date", label: "Auto-filled — no need to type", example: "19-05-2025 (today)" },
  { placeholder: "role", label: "Job role / designation", example: "Software Engineer" },
];

const INTERN_VARS = [
  { placeholder: "name", label: "Candidate's full name", example: "Manimaran P" },
  { placeholder: "stipend", label: "Monthly stipend", example: "₹5,000 per month" },
  { placeholder: "months", label: "Duration in months", example: "6" },
  { placeholder: "joining_date", label: "Date of joining", example: "01-06-2025" },
  { placeholder: "issue_date", label: "Auto-filled — no need to type", example: "19-05-2025 (today)" },
  { placeholder: "role", label: "Internship role", example: "Trainee - Software Engineer" },
];

const INTERVIEW_VARS = [
  { placeholder: "name", label: "Candidate name", example: "Manimaran P" },
  { placeholder: "date", label: "Interview date", example: "25-05-2025" },
  { placeholder: "time", label: "Interview time", example: "10:30 AM" },
  { placeholder: "role", label: "Applied role", example: "Software Engineer" },
];

const GOOGLE_VARS = [
  { placeholder: "name", label: "Candidate name", example: "Manimaran P" },
  { placeholder: "google_form_link", label: "Google Form URL", example: "https://forms.gle/xyz" },
  { placeholder: "close_time", label: "Form closing time", example: "31-05-2025 5:00 PM" },
];

/* ─── Main page ──────────────────────────────────────────────────── */
export default function SettingsPage() {
  const lockScroll = useScrollLock();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [subject, setSubject] = useState("Interview Scheduled");
  const [template, setTemplate] = useState("");
  const [googleTemplate, setGoogleTemplate] = useState(
    `Hello {name},\n\nGreetings from Nikitha Build Tech.\n\nThank you for applying to our company.\n\nPlease fill the candidate application form using the link below:\n\n{google_form_link}\n\nAfter submission, our HR team will review your profile and contact you regarding the next stage.\n\nBest Regards,\nHR Team\nNikitha Build Tech`
  );
  const [googleSubject, setGoogleSubject] = useState("Candidate Application Form");
  const [googleForm, setGoogleForm] = useState("");
  const [loading, setLoading] = useState(false);
  const [offerFile, setOfferFile] = useState(null);
  const [internFile, setInternFile] = useState(null);
  const [editEmail, setEditEmail] = useState(false);
  const [editTemplate, setEditTemplate] = useState(false);
  const [editGoogle, setEditGoogle] = useState(false);
  const [editOffer, setEditOffer] = useState(false);
  const [editIntern, setEditIntern] = useState(false);
  const [offerUploaded, setOfferUploaded] = useState(false);
  const [internUploaded, setInternUploaded] = useState(false);
  const [googleSnapshot, setGoogleSnapshot] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const emailRes = await API.get("/get-email-settings");
        setEmail(emailRes.data.email || "");
        const tempRes = await API.get("/get-template");
        setTemplate(tempRes.data.interview_template || "");
        setSubject(tempRes.data.interview_subject || "Interview Scheduled");
        const formRes = await API.get("/get-google-form");
        setGoogleForm(formRes.data.form_link || "");
        const gTempRes = await API.get("/get-google-template");
        setGoogleTemplate(gTempRes.data.body || "");
        setGoogleSubject(gTempRes.data.subject || "Candidate Application Form");
        try { await API.get("/check-offer-template?type=fulltime"); setOfferUploaded(true); } catch { }
        try { await API.get("/check-offer-template?type=intern"); setInternUploaded(true); } catch { }
      } catch (err) { console.log(err); }
    })();
  }, []);

  const startEditEmail = () => { lockScroll(); setEditEmail(true); };
  const cancelEmail = () => { lockScroll(); setEditEmail(false); setPassword(""); };
  const startEditTemplate = () => { lockScroll(); setEditTemplate(true); };
  const cancelTemplate = () => { lockScroll(); setEditTemplate(false); };
  const startEditGoogle = () => {
    lockScroll();
    setGoogleSnapshot({ googleForm, googleSubject, googleTemplate });
    setEditGoogle(true);
  };
  const cancelEditGoogle = () => {
    lockScroll();
    if (googleSnapshot) {
      setGoogleForm(googleSnapshot.googleForm);
      setGoogleSubject(googleSnapshot.googleSubject);
      setGoogleTemplate(googleSnapshot.googleTemplate);
    }
    setEditGoogle(false);
  };
  const startEditOffer = () => { lockScroll(); setEditOffer(true); };
  const cancelOffer = () => { lockScroll(); setEditOffer(false); };
  const startEditIntern = () => { lockScroll(); setEditIntern(true); };
  const cancelIntern = () => { lockScroll(); setEditIntern(false); };

  const handleSaveEmail = async () => {
    if (!email || !password) { toast.error("Enter Email & Password"); return; }
    try {
      setLoading(true);
      await API.post("/save-email-settings", { email, password });
      toast.success("Email Saved ✅");
      setPassword(""); setEditEmail(false);
    } catch { toast.error("Save Failed ❌"); }
    finally { setLoading(false); }
  };

  const handleSaveTemplate = async () => {
    if (!subject.trim()) { toast.error("Subject cannot be empty"); return; }
    try {
      await API.post("/save-template", { interview_subject: subject, interview_template: template });
      toast.success("Interview Template Saved ✅");
      setEditTemplate(false);
    } catch { toast.error("Save Failed ❌"); }
  };

  const handleSaveGoogleSettings = async () => {
    try {
      await API.post("/save-google-form", { form_link: googleForm });
      await API.post("/save-google-template", { subject: googleSubject, body: googleTemplate });
      toast.success("Google Form Settings Saved ✅");
      setEditGoogle(false);
    } catch { toast.error("Save Failed ❌"); }
  };

  const handleUploadOffer = async () => {
    if (!offerFile) { toast.error("Select DOCX File"); return; }
    const fd = new FormData(); fd.append("file", offerFile);
    try {
      await API.post("/upload-offer-template", fd);
      toast.success("Full-Time Offer Template Uploaded ✅");
      setEditOffer(false); setOfferUploaded(true);
    } catch { toast.error("Upload Failed ❌"); }
  };

  const handleUploadInternOffer = async () => {
    if (!internFile) { toast.error("Select DOCX File"); return; }
    const fd = new FormData(); fd.append("file", internFile);
    try {
      await API.post("/upload-intern-offer-template", fd);
      toast.success("Internship Offer Template Uploaded ✅");
      setEditIntern(false); setInternUploaded(true);
    } catch { toast.error("Upload Failed ❌"); }
  };

  return (
    <div className="sp-page">

      <div className="sp-hero">
        <div className="sp-hero-icon">⚙️</div>
        <div>
          <h1 className="sp-hero-title">HR Settings</h1>
          <p className="sp-hero-sub">Manage Email, Templates, Google Forms &amp; Offer Letters</p>
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="sp-columns">

        {/* LEFT COLUMN */}
        <div className="sp-col">

          {/* 1. EMAIL */}
          <Section icon="📧" title="Email Configuration"
            desc="Gmail account used to send all system emails." accent="#2563eb">
            <Label>Gmail Address</Label>
            <input type="email" className="modern-input" placeholder="Enter Gmail address"
              value={email} disabled={!editEmail} onChange={(e) => setEmail(e.target.value)} />
            {editEmail && (
              <>
                <Label>App Password</Label>
                <input type="password" className="modern-input" placeholder="Enter Gmail App Password"
                  value={password} onChange={(e) => setPassword(e.target.value)} />
                <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="sp-link">
                  🔐 How to create a Gmail App Password
                </a>
              </>
            )}
            <ActionRow>
              {!editEmail
                ? <button className="btn-outline" onClick={startEditEmail}>✏️ Edit</button>
                : <>
                  <button className="btn-primary" onClick={handleSaveEmail} disabled={loading}>
                    {loading ? "Saving…" : "💾 Save"}
                  </button>
                  <button className="btn-outline" onClick={cancelEmail}>Cancel</button>
                </>
              }
            </ActionRow>
          </Section>

          {/* 3. GOOGLE FORM */}
          <Section icon="📝" title="Google Form Integration"
            desc="Connect your Google Form for candidate applications." accent="#059669"
            tipRows={GOOGLE_VARS}>
            <Label>Google Form Link</Label>
            <input type="text" className="modern-input" placeholder="Paste your Google Form URL here"
              value={googleForm} disabled={!editGoogle} onChange={(e) => setGoogleForm(e.target.value)} />
            <Label>Mail Subject</Label>
            <input type="text" className="modern-input" placeholder="Enter mail subject"
              value={googleSubject} disabled={!editGoogle} onChange={(e) => setGoogleSubject(e.target.value)} />
            <Label>Mail Body</Label>
            <textarea className="jd-textarea sp-textarea sp-textarea--tall"
              value={googleTemplate} disabled={!editGoogle}
              onChange={(e) => setGoogleTemplate(e.target.value)} />
            {!editGoogle && googleForm && (
              <div className="sp-connected-badge">✅ Google Form Connected Successfully</div>
            )}
            <ActionRow>
              {!editGoogle
                ? <>
                  <button className="btn-outline" onClick={startEditGoogle}>✏️ Edit</button>
                  <button className="btn-outline" onClick={() => window.open("https://docs.google.com/forms", "_blank")}>
                    🌐 Open Google Forms
                  </button>
                </>
                : <>
                  <button className="btn-primary" onClick={handleSaveGoogleSettings}>💾 Save Settings</button>
                  <button className="btn-outline" onClick={cancelEditGoogle}>Cancel</button>
                  <button className="btn-outline" onClick={() => window.open("https://docs.google.com/forms", "_blank")}>
                    🌐 Open Google Forms
                  </button>
                </>
              }
            </ActionRow>
          </Section>

        </div>{/* /LEFT COLUMN */}

        {/* RIGHT COLUMN */}
        <div className="sp-col">

          {/* 2. INTERVIEW TEMPLATE */}
          <Section icon="📅" title="Interview Email Template"
            desc="Sent when HR schedules an interview." accent="#7c3aed"
            tipRows={INTERVIEW_VARS}>
            <Label>Email Subject</Label>
            <input type="text" className="modern-input"
              placeholder="e.g. Interview Scheduled — {role} at Nikitha Build Tech"
              value={subject} disabled={!editTemplate} onChange={(e) => setSubject(e.target.value)} />
            <Label>Email Body</Label>
            <textarea className="jd-textarea sp-textarea"
              value={template} disabled={!editTemplate}
              placeholder={`Hello {name},\n\nYour interview is scheduled on {date} at {time}.\n\nRole: {role}\n\nRegards,\nHR Team`}
              onChange={(e) => setTemplate(e.target.value)} />
            <ActionRow>
              {!editTemplate
                ? <button className="btn-outline" onClick={startEditTemplate}>✏️ Edit</button>
                : <>
                  <button className="btn-primary" onClick={handleSaveTemplate}>💾 Save</button>
                  <button className="btn-outline" onClick={cancelTemplate}>Cancel</button>
                </>
              }
            </ActionRow>
          </Section>

          {/* 4. FULL-TIME OFFER */}
          <Section icon="📄" title="Full-Time Offer Letter Template"
            desc="Upload a .docx file. Click 💡 to see available placeholders." accent="#d97706"
            tipRows={FULLTIME_VARS}>
            {offerUploaded && !editOffer && (
              <UploadedBadge color="green"><span>✅</span><span>offer.docx uploaded</span></UploadedBadge>
            )}
            {editOffer && (
              <div className="sp-file-zone">
                <span className="sp-file-icon">📂</span>
                <p className="sp-file-hint">Click to select your <strong>.docx</strong> file</p>
                <input type="file" accept=".docx" className="sp-file-input"
                  onChange={(e) => setOfferFile(e.target.files[0])} />
                {offerFile && <p className="sp-file-name">📎 {offerFile.name}</p>}
              </div>
            )}
            <ActionRow>
              {!editOffer
                ? <button className="btn-outline" onClick={startEditOffer}>
                  {offerUploaded ? "🔄 Replace Template" : "📤 Upload Template"}
                </button>
                : <>
                  <button className="btn-primary" onClick={handleUploadOffer}>📤 Upload</button>
                  <button className="btn-outline" onClick={cancelOffer}>Cancel</button>
                </>
              }
            </ActionRow>
          </Section>

          {/* 5. INTERNSHIP OFFER */}
          <Section icon="🎓" title="Internship Offer Letter Template"
            desc="Upload a .docx file. Click 💡 to see available placeholders." accent="#db2777"
            tipRows={INTERN_VARS}>
            {internUploaded && !editIntern && (
              <UploadedBadge color="amber"><span>✅</span><span>intern_offer.docx uploaded</span></UploadedBadge>
            )}
            {editIntern && (
              <div className="sp-file-zone">
                <span className="sp-file-icon">📂</span>
                <p className="sp-file-hint">Click to select your <strong>.docx</strong> file</p>
                <input type="file" accept=".docx" className="sp-file-input"
                  onChange={(e) => setInternFile(e.target.files[0])} />
                {internFile && <p className="sp-file-name">📎 {internFile.name}</p>}
              </div>
            )}
            <ActionRow>
              {!editIntern
                ? <button className="btn-outline" onClick={startEditIntern}>
                  {internUploaded ? "🔄 Replace Template" : "📤 Upload Template"}
                </button>
                : <>
                  <button className="btn-primary" onClick={handleUploadInternOffer}>📤 Upload</button>
                  <button className="btn-outline" onClick={cancelIntern}>Cancel</button>
                </>
              }
            </ActionRow>
          </Section>

        </div>{/* /RIGHT COLUMN */}

      </div>{/* /sp-columns */}

    </div>
  );
}
