import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";
import { motion } from "framer-motion";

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
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="flex-col gap-4"
    >

      {/* HEADER */}
      <div className="hero mb-4">
        <h1>⚙️ HR Settings</h1>
        <p className="text-muted">Manage Email, Templates & Offer Letters</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "24px" }}>
        {/* ================= EMAIL ================= */}
        <div className="glass-card">
          <h3 className="upload-card-title">📧 Email Configuration</h3>

          <input
            type="email"
            className="modern-input mb-4"
            value={email}
            disabled={!editEmail}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter Gmail"
            style={{ opacity: !editEmail ? 0.7 : 1 }}
          />

          {editEmail && (
            <input
              type="password"
              className="modern-input mb-4"
              placeholder="Enter App Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          <div>
            {!editEmail ? (
              <button className="btn-outline" onClick={() => setEditEmail(true)}>✏️ Edit</button>
            ) : (
              <button className="btn-primary" onClick={handleSaveEmail}>
                {loading ? "Saving..." : "💾 Save"}
              </button>
            )}
          </div>
        </div>

        {/* ================= TEMPLATE ================= */}
        <div className="glass-card">
          <h3 className="upload-card-title">📅 Interview Email Template</h3>

          <textarea
            className="jd-textarea mb-4"
            value={template}
            disabled={!editTemplate}
            onChange={(e) => setTemplate(e.target.value)}
            style={{ opacity: !editTemplate ? 0.7 : 1 }}
          />

          <div>
            {!editTemplate ? (
              <button className="btn-outline" onClick={() => setEditTemplate(true)}>✏️ Edit</button>
            ) : (
              <button className="btn-primary" onClick={handleSaveTemplate}>💾 Save</button>
            )}
          </div>
        </div>

        {/* ================= OFFER ================= */}
        <div className="glass-card">
          <h3 className="upload-card-title">📄 Offer Letter Template</h3>

          {editOffer && (
            <input
              type="file"
              className="mb-4"
              accept=".docx"
              onChange={(e) => setOfferFile(e.target.files[0])}
            />
          )}

          <div>
            {!editOffer ? (
              <button className="btn-outline" onClick={() => setEditOffer(true)}>✏️ Edit</button>
            ) : (
              <button className="btn-primary" onClick={handleUploadOffer}>📤 Upload</button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}