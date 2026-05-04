import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";


export default function SettingsPage() {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [template, setTemplate] = useState("");
  const [offerFile, setOfferFile] = useState(null);

  const [loading, setLoading] = useState(false);

  // 🔥 EDIT MODES
  const [editEmail, setEditEmail] = useState(false);
  const [editTemplate, setEditTemplate] = useState(false);
  const [editOffer, setEditOffer] = useState(false);

  // ================= LOAD DATA =================
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load email
        const emailRes = await API.get("/get-email-settings");
        setEmail(emailRes.data.email || "");

        // Load template
        const tempRes = await API.get("/get-template");
        setTemplate(tempRes.data.interview_template || "");

      } catch (err) {
        console.error(err);
      }
    };

    loadData();
  }, []);

  // ================= SAVE EMAIL =================
  const handleSaveEmail = async () => {
    if (!email || !password) {
      return toast.error("Enter email & password");
    }

    try {
      setLoading(true);

      await API.post("/save-email-settings", {
        email,
        password,
      });

      toast.success("Email saved ✅");
      setPassword("");
      setEditEmail(false);

    } catch {
      toast.error("Failed ❌");
    } finally {
      setLoading(false);
    }
  };

  // ================= SAVE TEMPLATE =================
  const handleSaveTemplate = async () => {
    if (!template) return toast.error("Enter template");

    try {
      await API.post("/save-template", {
        interview_template: template,
      });

      toast.success("Template saved ✅");
      setEditTemplate(false);

    } catch {
      toast.error("Failed ❌");
    }
  };

  // ================= UPLOAD OFFER =================
  const handleUploadOffer = async () => {
    if (!offerFile) return toast.error("Select DOCX file");

    const formData = new FormData();
    formData.append("file", offerFile);

    try {
      await API.post("/upload-offer-template", formData);

      toast.success("Offer template uploaded ✅");
      setEditOffer(false);

    } catch {
      toast.error("Upload failed ❌");
    }
  };

  return (
    <div className="settings-container">

      {/* HEADER */}
      <div className="hero">
        <h1>⚙️ HR Settings</h1>
        <p>Manage Email, Templates & Offer Letters</p>
      </div>

      {/* ================= EMAIL ================= */}
      <div className="card settings-card">
        <h3>📧 Email Configuration</h3>

        <input
          type="email"
          value={email}
          disabled={!editEmail}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter Gmail"
        />

        {editEmail && (
          <input
            type="password"
            placeholder="Enter App Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}

        <div className="btn-group">
          {!editEmail ? (
            <button onClick={() => setEditEmail(true)}>✏ Edit</button>
          ) : (
            <button onClick={handleSaveEmail}>
              {loading ? "Saving..." : "💾 Save"}
            </button>
          )}
        </div>
      </div>

      {/* ================= TEMPLATE ================= */}
      <div className="card settings-card">
        <h3>📅 Interview Email Template</h3>

        <textarea
          value={template}
          disabled={!editTemplate}
          onChange={(e) => setTemplate(e.target.value)}
        />

        <div className="btn-group">
          {!editTemplate ? (
            <button onClick={() => setEditTemplate(true)}>✏ Edit</button>
          ) : (
            <button onClick={handleSaveTemplate}>💾 Save</button>
          )}
        </div>
      </div>

      {/* ================= OFFER ================= */}
      <div className="card settings-card">
        <h3>📄 Offer Letter Template</h3>

        {editOffer && (
          <input
            type="file"
            accept=".docx"
            onChange={(e) => setOfferFile(e.target.files[0])}
          />
        )}

        <div className="btn-group">
          {!editOffer ? (
            <button onClick={() => setEditOffer(true)}>✏ Edit</button>
          ) : (
            <button onClick={handleUploadOffer}>📤 Upload</button>
          )}
        </div>
      </div>

    </div>
  );
}