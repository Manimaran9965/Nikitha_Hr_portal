import React, { useState } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function UploadPage() {
  const [files, setFiles] = useState([]);
  const [jd, setJd] = useState("");
  const [jdFile, setJdFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const navigate = useNavigate();

  // ================= FILE SELECT =================
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...selectedFiles]);
    toast.success("Files added 🚀");
  };

  // ================= REMOVE FILE =================
  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // ================= DRAG =================
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...droppedFiles]);
    toast.success("Files dropped 🎯");
  };

  // ================= JD FILE SELECT =================
  const handleJdFile = (e) => {
    const file = e.target.files[0];
    setJdFile(file);
    setJd(""); // clear text when file selected
  };

  // ================= UPLOAD =================
  const handleUpload = async () => {
    if (files.length === 0) {
      return toast.error("Upload resumes");
    }

    if (!jd && !jdFile) {
      return toast.error("Provide Job Description");
    }

    const formData = new FormData();

    // ✅ resumes
    files.forEach((file) => formData.append("files", file));

    // ✅ JD (file or text)
    if (jdFile) {
      formData.append("jd_file", jdFile);
    } else {
      formData.append("jd", jd);
    }

    try {
      setLoading(true);

      const res = await API.post("/analyze", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      localStorage.setItem(
        "candidates",
        JSON.stringify(res.data.candidates)
      );

      toast.success("Analysis Done 🚀");
      navigate("/candidates");

    } catch (err) {
      console.error("UPLOAD ERROR:", err.response?.data || err);
      toast.error("Upload failed ❌");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      className="upload-container"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >

      {/* HERO */}
      <div className="hero">
        <h1>Nikitha Resume Analyzer</h1>
        <p>Upload resumes & analyze candidates instantly</p>
      </div>

      {/* STATS */}
      <div className="stats">
        <div className="stat-card">
          <h2>{files.length}</h2>
          <p>Resumes</p>
        </div>

        <div className="stat-card">
          <h2>{jdFile ? "📄 File" : jd ? jd.split(" ").length : 0}</h2>
          <p>JD Input</p>
        </div>

        <div className="stat-card">
          <h2>{loading ? "Processing..." : "Ready"}</h2>
          <p>Status</p>
        </div>
      </div>

      {/* MAIN */}
      <div className="main-grid">

        {/* LEFT */}
        <div className="glass-card">
          <h3 className="upload-card-title">
            <span style={{fontSize: "24px"}}>📂</span> Upload Resumes
          </h3>

          <div
            className={`drop-zone ${dragActive ? "active" : ""}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById("fileInput").click()}
          >
            <input
              id="fileInput"
              type="file"
              multiple
              onChange={handleFileChange}
              style={{ display: "none" }}
            />

            <p>{files.length ? "✅ Files Uploaded" : "Drag & Drop or Click"}</p>
            <span>{files.length} files selected</span>
          </div>

          <div className="file-list">
            {files.map((file, i) => (
              <div key={i} className="file-item">
                <p>📄 {file.name}</p>
                <button onClick={() => removeFile(i)}>×</button>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT */}
        <div className="glass-card">
          <h3 className="upload-card-title">
            <span style={{fontSize: "24px"}}>📑</span> Job Description
          </h3>

          {/* JD FILE */}
          <input
            type="file"
            accept=".pdf,.docx"
            onChange={handleJdFile}
            style={{ marginBottom: "15px" }}
          />

          {jdFile && (
            <div className="jd-file-item">
              <span>📄 {jdFile.name}</span>
              <button onClick={() => setJdFile(null)}>✖</button>
            </div>
          )}

          <div className="divider">OR</div>

          <textarea
            className="jd-textarea"
            placeholder="Paste Job Description..."
            value={jd}
            onChange={(e) => {
              setJd(e.target.value);
              setJdFile(null); // clear file if typing
            }}
          />

          <button
            className="btn-primary"
            style={{ width: "100%" }}
            onClick={handleUpload}
            disabled={loading}
          >
            {loading ? "Processing..." : "🚀 Analyze Candidates"}
          </button>
        </div>

      </div>
    </motion.div>
  );
}