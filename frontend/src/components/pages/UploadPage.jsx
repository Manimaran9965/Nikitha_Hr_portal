import React, { useState } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { type: "spring", stiffness: 100, damping: 15 } 
  }
};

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
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >

      {/* HERO */}
      <motion.div className="hero" variants={itemVariants}>
        <h1>Nikitha Resume Analyzer</h1>
        <p>Upload resumes & analyze candidates instantly</p>
      </motion.div>

      {/* STATS */}
      <motion.div className="stats" variants={itemVariants}>
        <motion.div className="stat-card" whileHover={{ y: -4 }}>
          <h2>{files.length}</h2>
          <p>Resumes</p>
        </motion.div>

        <motion.div className="stat-card" whileHover={{ y: -4 }}>
          <h2>{jdFile ? "📄 File" : jd ? jd.split(/\s+/).filter(Boolean).length : 0}</h2>
          <p>JD Words</p>
        </motion.div>

        <motion.div className="stat-card" whileHover={{ y: -4 }}>
          <h2 style={{ fontSize: "24px", color: loading ? "var(--accent-secondary)" : "var(--accent-success)" }}>
            {loading ? "Analyzing..." : "Ready"}
          </h2>
          <p>Status</p>
        </motion.div>
      </motion.div>

      {/* MAIN */}
      <div className="main-grid">

        {/* LEFT — Job Description */}
        <motion.div className="glass-card" variants={itemVariants}>
          <h3 className="upload-card-title">
            <span style={{ fontSize: "20px", background: "var(--silver-gradient)", border: "1px solid #cbd5e1", padding: "8px 10px", borderRadius: "10px", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 1px 2px rgba(255,255,255,1)" }}>📑</span> 
            Job Description
          </h3>

          {/* JD FILE - Stylized premium choose file pill */}
          <div style={{ marginBottom: "18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                onClick={() => document.getElementById("jdFileInput").click()}
                style={{
                  background: "var(--accent-blue)",
                  color: "#ffffff",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "20px",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(30, 58, 138, 0.3), inset 0 2px 4px rgba(255,255,255,0.2)",
                  transition: "all 0.2s"
                }}
                onMouseOver={(e) => { e.target.style.background = "var(--accent-blue-hover)"; e.target.style.transform = "translateY(-1px)" }}
                onMouseOut={(e) => { e.target.style.background = "var(--accent-blue)"; e.target.style.transform = "translateY(0)" }}
              >
                Choose File
              </button>
              <span style={{ fontSize: "13px", color: "var(--text-muted)", fontWeight: "500" }}>
                {jdFile ? jdFile.name : "No file chosen"}
              </span>
              <input
                id="jdFileInput"
                type="file"
                accept=".pdf,.docx"
                style={{ display: "none" }}
                onChange={handleJdFile}
              />
            </div>
          </div>

          {jdFile && (
            <motion.div 
              className="jd-file-item"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <span>📄 {jdFile.name}</span>
              <button onClick={() => setJdFile(null)} style={{ border: "none", background: "none", cursor: "pointer", color: "var(--text-main)" }}>✖</button>
            </motion.div>
          )}

          <div className="divider">OR</div>

          <textarea
            className="jd-textarea"
            placeholder="Paste your job description requirements..."
            value={jd}
            onChange={(e) => {
              setJd(e.target.value);
              setJdFile(null); // clear file if typing
            }}
          />

          <motion.button
            className="btn-primary"
            style={{ width: "100%", marginTop: "10px" }}
            onClick={handleUpload}
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? (
              <>
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  style={{ display: "inline-block" }}
                >
                  🔄
                </motion.span>
                Processing Resumes...
              </>
            ) : (
              "🚀 Analyze Candidates"
            )}
          </motion.button>
        </motion.div>

        {/* RIGHT — Upload Resumes */}
        <motion.div className="glass-card" variants={itemVariants}>
          <h3 className="upload-card-title">
            <span style={{ fontSize: "20px", background: "var(--silver-gradient)", border: "1px solid #cbd5e1", padding: "8px 10px", borderRadius: "10px", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 1px 2px rgba(255,255,255,1)" }}>📂</span> 
            Upload Resumes
          </h3>

          <motion.div
            className={`drop-zone ${dragActive ? "active" : ""}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById("fileInput").click()}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <input
              id="fileInput"
              type="file"
              multiple
              onChange={handleFileChange}
              style={{ display: "none" }}
            />

            <motion.div 
              style={{ fontSize: "40px", marginBottom: "16px" }}
              animate={dragActive ? { scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] } : {}}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              ☁️
            </motion.div>
            <p>{files.length ? "✅ Files Selected" : "Drag & Drop Resumes here"}</p>
            <span>or click to browse your folders</span>
          </motion.div>

          <div className="file-list">
            {files.map((file, i) => (
              <motion.div 
                key={i} 
                className="file-item"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                <p>📄 {file.name}</p>
                <button onClick={() => removeFile(i)}>×</button>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}