from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from typing import Optional, List
import shutil
import os
import io

import pdfplumber
from docx import Document

# 👉 Your custom modules
from app.routes import history
from app.services.scheduler import router as schedule_router
from app.routes.offer import router as offer_router
from app.routes.settings import router as settings_router


from app.utils.helper import (
    extract_text, extract_email, extract_phone,
    extract_name, calculate_score, get_matched_skills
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
# ANALYZE API (FINAL VERSION)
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

        if jd_file.filename.endswith(".pdf"):
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for page in pdf.pages:
                    jd_text += page.extract_text() or ""

        elif jd_file.filename.endswith(".docx"):
            doc = Document(io.BytesIO(file_bytes))
            for para in doc.paragraphs:
                jd_text += para.text + "\n"

        else:
            return {"error": "Unsupported JD file format"}

    elif jd:
        jd_text = jd

    else:
        return {"error": "Provide JD text or file"}

    # Optional debug
    print("JD TEXT LENGTH:", len(jd_text))

    # =========================
    # PROCESS RESUMES
    # =========================
    for file in files:
        file_path = os.path.join(UPLOAD_DIR, file.filename)

        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Extract resume text
        resume_text = extract_text(file_path)

        # Create candidate object
        candidate = {
            "name": extract_name(resume_text),
            "email": extract_email(resume_text),
            "phone": extract_phone(resume_text),
            "score": calculate_score(resume_text, jd_text),
            "matched_skills": get_matched_skills(resume_text, jd_text),
            "filename": file.filename,
            "status": "selected"
        }

        results.append(candidate)

    # =========================
    # SORT RESULTS
    # =========================
    results = sorted(results, key=lambda x: x["score"], reverse=True)

    # =========================
    # RESPONSE
    # =========================
    return {
        "message": "Analysis complete",
        "candidates": results
    }

