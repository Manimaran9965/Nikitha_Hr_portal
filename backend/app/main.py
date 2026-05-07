from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from typing import Optional, List
import shutil
import os
import io

import pdfplumber
from docx import Document

# ==============================
# CUSTOM MODULES
# ==============================
from app.routes import history
from app.services.scheduler import router as schedule_router
from app.routes.offer import router as offer_router
from app.routes.settings import router as settings_router

# AI
from app.services.ai_resume import ai_resume_analysis

# Helpers
from app.utils.helper import (
    extract_text,
    extract_email,
    extract_phone,
    extract_name,
    calculate_score,
    get_matched_skills,
    extract_job_role,
    extract_experience
)

# ==============================
# APP INIT
# ==============================
app = FastAPI()

# ==============================
# ROUTES
# ==============================
app.include_router(schedule_router)
app.include_router(offer_router)
app.include_router(history.router)
app.include_router(settings_router)

# ==============================
# CONFIG
# ==============================
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# ==============================
# CORS
# ==============================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==============================
# HOME API
# ==============================
@app.get("/")
def home():
    return {
        "message": "AI Recruitment System Running 🚀"
    }

# ==============================
# ANALYZE API
# ==============================
@app.post("/analyze")
async def analyze(
    files: List[UploadFile] = File(...),
    jd: Optional[str] = Form(None),
    jd_file: UploadFile = File(None)
):

    results = []

    # =========================
    # GET JD TEXT
    # =========================
    jd_text = ""

    if jd_file:

        file_bytes = await jd_file.read()

        # =========================
        # PDF JD
        # =========================
        if jd_file.filename.lower().endswith(".pdf"):

            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:

                for page in pdf.pages:
                    jd_text += page.extract_text() or ""

        # =========================
        # DOCX JD
        # =========================
        elif jd_file.filename.lower().endswith(".docx"):

            doc = Document(io.BytesIO(file_bytes))

            for para in doc.paragraphs:
                jd_text += para.text + "\n"

        else:
            return {
                "error": "Unsupported JD file format"
            }

    elif jd:

        jd_text = jd

    else:

        return {
            "error": "Provide JD text or file"
        }

    # =========================
    # DEBUG
    # =========================
    print("JD TEXT LENGTH:", len(jd_text))

    # =========================
    # PROCESS RESUMES
    # =========================
    for file in files:

        try:

            file_path = os.path.join(
                UPLOAD_DIR,
                file.filename
            )

            # =========================
            # SAVE FILE
            # =========================
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(
                    file.file,
                    buffer
                )

            # =========================
            # EXTRACT TEXT
            # =========================
            resume_text = extract_text(file_path)

            # =========================
            # EMPTY RESUME CHECK
            # =========================
            if (
                not resume_text or
                len(resume_text.strip()) < 50
            ):

                results.append({
                    "name": file.filename,
                    "email": "Not Found",
                    "phone": "Not Found",
                    "role": "Unknown",
                    "experience": 0,

                    # Scores
                    "ats_score": 0,
                    "ai_score": 0,
                    "score": 0,

                    "matched_skills": [],

                    "filename": file.filename,

                    "ai_analysis":
                        "Resume text extraction failed"
                })

                continue

            # =========================
            # YOUR ATS SCORE
            # =========================
            ats_score = calculate_score(
                resume_text,
                jd_text
            )

            # =========================
            # AI ANALYSIS
            # =========================
            try:

                ai_result = ai_resume_analysis(
                    resume_text,
                    jd_text
                )

                ai_score = ai_result["ai_score"]

                ai_analysis = ai_result["analysis"]

            except Exception as e:

                print("AI ERROR:", e)

                ai_score = 50

                ai_analysis = (
                    "AI analysis unavailable"
                )

            # =========================
            # FINAL SCORE
            # 70% ATS + 30% AI
            # =========================
            final_score = (
                0.7 * ats_score +
                0.3 * ai_score
            )

            final_score = round(
                final_score,
                2
            )

            # =========================
            # CANDIDATE OBJECT
            # =========================
            candidate = {

                # Basic
                "name": extract_name(
                    resume_text
                ),

                "email": extract_email(
                    resume_text
                ),

                "phone": extract_phone(
                    resume_text
                ),

                # Role
                "role": extract_job_role(
                    resume_text
                ),

                # Experience
                "experience": extract_experience(
                    resume_text
                ),

                # ATS
                "ats_score": ats_score,

                # AI
                "ai_score": ai_score,

                # FINAL
                "score": final_score,

                # AI Analysis
                "ai_analysis": ai_analysis,

                # Skills
                "matched_skills":
                    get_matched_skills(
                        resume_text,
                        jd_text
                    ),

                # File
                "filename": file.filename
            }

            results.append(candidate)

        except Exception as e:

            print("RESUME ERROR:", e)

            results.append({

                "name": file.filename,

                "email": "Error",

                "phone": "Error",

                "role": "Unknown",

                "experience": 0,

                # Scores
                "ats_score": 0,
                "ai_score": 0,
                "score": 0,

                "matched_skills": [],

                "filename": file.filename,

                "ai_analysis":
                    f"Processing failed: {str(e)}"
            })

    # =========================
    # SORT RESULTS
    # =========================
    results = sorted(
        results,
        key=lambda x: x["score"],
        reverse=True
    )

    # =========================
    # RESPONSE
    # =========================
    return {

        "message":
            "Analysis complete 🚀",

        "total_candidates":
            len(results),

        "candidates":
            results
    }