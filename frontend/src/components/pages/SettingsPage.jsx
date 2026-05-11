import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import "../../styles.css";
import API from "../../services/api";
import { motion } from "framer-motion";

export default function SettingsPage() {

  // =========================================
  // STATES
  // =========================================
  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  // INTERVIEW TEMPLATE
  const [template, setTemplate] =
    useState("");

  // GOOGLE FORM TEMPLATE
  const [
    googleTemplate,
    setGoogleTemplate
  ] = useState(`Hello {name},

Greetings from Nikitha Build Tech.

Thank you for applying to our company.

Please fill the candidate application form using the link below:

{google_form_link}

After submission, our HR team will review your profile and contact you regarding the next stage.

Best Regards,
HR Team
Nikitha Build Tech`);

  // GOOGLE SUBJECT
  const [
    googleSubject,
    setGoogleSubject
  ] = useState(
    "Candidate Application Form"
  );

  // OFFER FILE
  const [offerFile, setOfferFile] =
    useState(null);

  // GOOGLE FORM LINK
  const [googleForm, setGoogleForm] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  // =========================================
  // EDIT STATES
  // =========================================
  const [editEmail, setEditEmail] =
    useState(false);

  const [editTemplate, setEditTemplate] =
    useState(false);

  const [editOffer, setEditOffer] =
    useState(false);

  // =========================================
  // LOAD DATA
  // =========================================
  useEffect(() => {

    const loadData = async () => {

      try {

        // EMAIL SETTINGS
        const emailRes =
          await API.get(
            "/get-email-settings"
          );

        setEmail(
          emailRes.data.email || ""
        );

        // INTERVIEW TEMPLATE
        const tempRes =
          await API.get(
            "/get-template"
          );

        setTemplate(
          tempRes.data
            .interview_template || ""
        );

        // GOOGLE FORM
        const formRes =
          await API.get(
            "/get-google-form"
          );

        setGoogleForm(
          formRes.data.form_link || ""
        );

        // GOOGLE TEMPLATE
        const googleTempRes =
          await API.get(
            "/get-google-template"
          );

        setGoogleTemplate(
          googleTempRes.data.body || ""
        );

        setGoogleSubject(
          googleTempRes.data.subject ||
          "Candidate Application Form"
        );

      } catch (err) {

        console.log(err);

      }

    };

    loadData();

  }, []);

  // =========================================
  // SAVE EMAIL
  // =========================================
  const handleSaveEmail = async () => {

    if (!email || !password) {

      toast.error(
        "Enter Email & Password"
      );

      return;
    }

    try {

      setLoading(true);

      await API.post(
        "/save-email-settings",
        {
          email,
          password,
        }
      );

      toast.success(
        "Email Saved Successfully ✅"
      );

      setPassword("");

      setEditEmail(false);

    } catch {

      toast.error(
        "Save Failed ❌"
      );

    } finally {

      setLoading(false);

    }

  };

  // =========================================
  // SAVE INTERVIEW TEMPLATE
  // =========================================
  const handleSaveTemplate = async () => {

    try {

      await API.post(
        "/save-template",
        {
          interview_template:
            template,
        }
      );

      toast.success(
        "Interview Template Saved ✅"
      );

      setEditTemplate(false);

    } catch {

      toast.error(
        "Save Failed ❌"
      );

    }

  };

  // =========================================
  // SAVE GOOGLE FORM
  // =========================================
  const handleSaveGoogleForm = async () => {

    try {

      await API.post(
        "/save-google-form",
        {
          form_link: googleForm,
        }
      );

      toast.success(
        "Google Form Saved ✅"
      );

    } catch (err) {

      console.log(err);

      toast.error(
        "Save Failed ❌"
      );

    }

  };

  // =========================================
  // SAVE GOOGLE TEMPLATE
  // =========================================
  const handleSaveGoogleTemplate =
    async () => {

      try {

        await API.post(
          "/save-google-template",
          {
            subject:
              googleSubject,

            body:
              googleTemplate
          }
        );

        toast.success(
          "Google Mail Template Saved ✅"
        );

      } catch (err) {

        console.log(err);

        toast.error(
          "Template Save Failed ❌"
        );

      }

    };

  // =========================================
  // SAVE BOTH
  // =========================================
  const handleSaveGoogleSettings =
    async () => {

      await handleSaveGoogleForm();

      await handleSaveGoogleTemplate();

    };

  // =========================================
  // OFFER TEMPLATE
  // =========================================
  const handleUploadOffer = async () => {

    if (!offerFile) {

      toast.error(
        "Select DOCX File"
      );

      return;
    }

    const formData =
      new FormData();

    formData.append(
      "file",
      offerFile
    );

    try {

      await API.post(
        "/upload-offer-template",
        formData
      );

      toast.success(
        "Offer Template Uploaded ✅"
      );

      setEditOffer(false);

    } catch {

      toast.error(
        "Upload Failed ❌"
      );

    }

  };

  return (

    <motion.div
      initial={{
        opacity: 0,
        y: 20
      }}
      animate={{
        opacity: 1,
        y: 0
      }}
      transition={{
        duration: 0.3
      }}
      className="flex-col gap-4"
    >

      {/* HEADER */}
      <div className="hero mb-4">

        <h1>
          ⚙️ HR Settings
        </h1>

        <p className="text-muted">
          Manage Email, Templates,
          Google Forms & Offer Letters
        </p>

      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr",
          gap: "24px",
        }}
      >

        {/* EMAIL CONFIG */}
        <div className="glass-card">

          <h3 className="upload-card-title">
            📧 Email Configuration
          </h3>

          <input
            type="email"
            className="modern-input mb-4"
            placeholder="Enter Gmail"
            value={email}
            disabled={!editEmail}
            onChange={(e) =>
              setEmail(
                e.target.value
              )
            }
          />

          {editEmail && (

            <>

              <input
                type="password"
                className="modern-input mb-3"
                placeholder="Enter Gmail App Password"
                value={password}
                onChange={(e) =>
                  setPassword(
                    e.target.value
                  )
                }
              />

              <a
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noreferrer"
                className="app-password-link"
              >
                🔐 Create Gmail App Password
              </a>

            </>

          )}

          <div className="mt-4">

            {!editEmail ? (

              <button
                className="btn-outline"
                onClick={() =>
                  setEditEmail(true)
                }
              >
                ✏️ Edit
              </button>

            ) : (

              <button
                className="btn-primary"
                onClick={handleSaveEmail}
              >
                {loading
                  ? "Saving..."
                  : "💾 Save"}
              </button>

            )}

          </div>

        </div>

        {/* INTERVIEW TEMPLATE */}
        <div className="glass-card">

          <h3 className="upload-card-title">
            📅 Scheduled Interview Template
          </h3>

          <textarea
            className="jd-textarea mb-4"
            value={template}
            disabled={!editTemplate}
            onChange={(e) =>
              setTemplate(
                e.target.value
              )
            }
          />

          <div>

            {!editTemplate ? (

              <button
                className="btn-outline"
                onClick={() =>
                  setEditTemplate(true)
                }
              >
                ✏️ Edit
              </button>

            ) : (

              <button
                className="btn-primary"
                onClick={handleSaveTemplate}
              >
                💾 Save
              </button>

            )}

          </div>

        </div>

        {/* GOOGLE FORM */}
        <div className="glass-card">

          <h3 className="upload-card-title">
            📝 Google Form Integration
          </h3>

          <p className="settings-desc">
            Connect company Google Form
            for candidate applications.
          </p>

          {/* FORM LINK */}
          <input
            type="text"
            className="modern-input mb-4"
            placeholder="Paste Google Form Link"
            value={googleForm}
            onChange={(e) =>
              setGoogleForm(
                e.target.value
              )
            }
          />

          {/* MAIL SUBJECT */}
          <input
            type="text"
            className="modern-input mb-4"
            placeholder="Enter Mail Subject"
            value={googleSubject}
            onChange={(e) =>
              setGoogleSubject(
                e.target.value
              )
            }
          />

          {/* MAIL TEMPLATE */}
          <textarea
            className="jd-textarea mb-4"
            value={googleTemplate}
            onChange={(e) =>
              setGoogleTemplate(
                e.target.value
              )
            }
            style={{
              minHeight: "250px"
            }}
          />

          {/* VARIABLES */}
          <div
            style={{
              marginBottom: "14px",
              color: "#94a3b8",
              fontSize: "14px",
              lineHeight: "28px"
            }}
          >

            <strong>
              Available Variables:
            </strong>

            <br />

            <strong>
              {"{name}"}
            </strong>
            {" "}→ Candidate Name

            <br />

            <strong>
              {"{google_form_link}"}
            </strong>
            {" "}→ Google Form URL

            <br />

            <strong>
              {"{close_time}"}
            </strong>
            {" "}→ Form Closing Time

          </div>

          <div className="google-btn-group">

            <button
              className="btn-primary"
              onClick={
                handleSaveGoogleSettings
              }
            >
              💾 Save Settings
            </button>

            <button
              className="btn-outline"
              onClick={() =>
                window.open(
                  "https://docs.google.com/forms",
                  "_blank"
                )
              }
            >
              🌐 Open Google Forms
            </button>

          </div>

          <div className="google-status">
            ✅ Google Form Connected Successfully
          </div>

        </div>

        {/* OFFER LETTER */}
        <div className="glass-card">

          <h3 className="upload-card-title">
            📄 Offer Letter Template
          </h3>

          {editOffer && (

            <input
              type="file"
              accept=".docx"
              className="mb-4"
              onChange={(e) =>
                setOfferFile(
                  e.target.files[0]
                )
              }
            />

          )}

          <div>

            {!editOffer ? (

              <button
                className="btn-outline"
                onClick={() =>
                  setEditOffer(true)
                }
              >
                ✏️ Edit
              </button>

            ) : (

              <button
                className="btn-primary"
                onClick={
                  handleUploadOffer
                }
              >
                📤 Upload
              </button>

            )}

          </div>

        </div>

      </div>

    </motion.div>

  );
}