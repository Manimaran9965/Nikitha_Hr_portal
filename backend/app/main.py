from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from typing import Optional, List
import asyncio
import os
import io
from pydantic import BaseModel
import smtplib
from email.mime.text import MIMEText
import json
from app.routes.send_google_form import router as google_form_router

import pdfplumber
from docx import Document

# ==============================
# IMPORT ROUTES
# ==============================
from app.routes import history
from app.routes import candidates

from app.routes.offer import router as offer_router
from app.routes.settings import router as settings_router
from app.services.scheduler import router as schedule_router

# ==============================
# GOOGLE FORM SERVICE
# ==============================
from app.services.google_sheet import get_google_form_responses


# ==============================
# AI SERVICE
# ==============================
from app.services.ai_resume import ai_resume_analysis

# ==============================
# HELPERS
# ==============================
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
# ROUTERS
# ==============================
app.include_router(history.router)
app.include_router(candidates.router)
app.include_router(google_form_router)

app.include_router(schedule_router)
app.include_router(offer_router)
app.include_router(settings_router)

# ==============================
# CONFIG
# ==============================
UPLOAD_DIR = "uploads"

os.makedirs(UPLOAD_DIR, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory=UPLOAD_DIR),
    name="uploads"
)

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
# ANALYZE RESUMES API
# ==============================
@app.post("/analyze")
async def analyze(
    files: List[UploadFile] = File(...),
    jd: Optional[str] = Form(None),
    jd_file: UploadFile = File(None)
):

    jd_text = ""

    # =========================
    # GET JD TEXT
    # =========================
    if jd_file:

        file_bytes = await jd_file.read()

        # PDF JD
        if jd_file.filename.lower().endswith(".pdf"):

            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:

                for page in pdf.pages:
                    jd_text += page.extract_text() or ""

        # DOCX JD
        elif jd_file.filename.lower().endswith(".docx"):

            doc = Document(io.BytesIO(file_bytes))

            for para in doc.paragraphs:
                jd_text += para.text + "\n"

        else:
            return {
                "success": False,
                "error": "Unsupported JD file format"
            }

    elif jd:

        jd_text = jd

    else:

        return {
            "success": False,
            "error": "Provide JD text or file"
        }

    print("JD TEXT LENGTH:", len(jd_text))

    # =========================
    # SINGLE RESUME PROCESS
    # =========================
    async def process_resume(file: UploadFile):

        try:

            file_path = os.path.join(
                UPLOAD_DIR,
                file.filename
            )

            # SAVE FILE
            file_bytes = await file.read()

            with open(file_path, "wb") as buffer:
                buffer.write(file_bytes)

            # EXTRACT TEXT
            resume_text = extract_text(file_path)

            # EMPTY RESUME
            if not resume_text or len(resume_text.strip()) < 50:

                return {
                    "name": file.filename,
                    "email": "Not Found",
                    "phone": "Not Found",
                    "role": "Unknown",
                    "experience": 0,
                    "ats_score": 0,
                    "ai_score": 0,
                    "score": 0,
                    "matched_skills": [],
                    "filename": file.filename,
                    "ai_analysis": "Resume extraction failed"
                }

            # =========================
            # ATS SCORE
            # =========================
            ats_score = calculate_score(
                resume_text,
                jd_text
            )

            # =========================
            # AI ANALYSIS
            # =========================
            try:

                ai_result = await ai_resume_analysis(
                    resume_text,
                    jd_text
                )

                ai_score = ai_result["ai_score"]

                ai_analysis = ai_result["analysis"]

            except Exception as e:

                print("AI ERROR:", e)

                ai_score = 50
                ai_analysis = "AI analysis unavailable"

            # =========================
            # FINAL SCORE
            # =========================
            final_score = round(
                (0.7 * ats_score) +
                (0.3 * ai_score),
                2
            )

            # =========================
            # FINAL OBJECT
            # =========================
            return {

                "name": extract_name(resume_text),

                "email": extract_email(resume_text),

                "phone": extract_phone(resume_text),

                "role": extract_job_role(resume_text),

                "experience": extract_experience(resume_text),

                "ats_score": ats_score,

                "ai_score": ai_score,

                "score": final_score,

                "ai_analysis": ai_analysis,

                "matched_skills": get_matched_skills(
                    resume_text,
                    jd_text
                ),

                "filename": file.filename,

                "status": "pending"
            }

        except Exception as e:

            print("RESUME ERROR:", e)

            return {

                "name": file.filename,

                "email": "Error",

                "phone": "Error",

                "role": "Unknown",

                "experience": 0,

                "ats_score": 0,

                "ai_score": 0,

                "score": 0,

                "matched_skills": [],

                "filename": file.filename,

                "ai_analysis": f"Processing failed: {str(e)}",

                "status": "pending"
            }

    # =========================
    # PROCESS ALL RESUMES
    # =========================
    tasks = [
        process_resume(file)
        for file in files
    ]

    results = await asyncio.gather(*tasks)

    # =========================
    # SORT BY SCORE
    # =========================
    results = sorted(
        results,
        key=lambda x: x["score"],
        reverse=True
    )

    return {

        "success": True,

        "message": "Analysis complete 🚀",

        "total_candidates": len(results),

        "candidates": results
    }

# ==============================
# GOOGLE FORM CANDIDATES
# ==============================
@app.get("/google-form-candidates")
def google_form_candidates():

    try:

        data = get_google_form_responses()

        return {

            "success": True,

            "total_candidates": len(data),

            "candidates": data
        }

    except Exception as e:

        return {

            "success": False,

            "error": str(e)
        }
    
@app.get("/google-form-candidates")
def google_form_candidates():

    data = get_google_form_responses()

    return {
        "total_candidates": len(data),
        "candidates": data
    }


# ==============================
# SEND GOOGLE FORM
# ==============================

class GoogleFormRequest(BaseModel):
    emails: list[str]
    close_time: str


@app.post("/send-google-form")
def send_google_form(data: GoogleFormRequest):

    try:

        # =========================
        # EMAIL SETTINGS
        # =========================
        with open("email_settings.json", "r") as f:
            settings = json.load(f)

        sender_email = settings["email"]
        sender_password = settings["password"]

        # =========================
        # GOOGLE FORM LINK
        # =========================
        with open("google_form.json", "r") as f:
            form_data = json.load(f)

        google_form_link = form_data["form_link"]

        # =========================
        # EMAIL TEMPLATE
        # =========================
        with open(
            "google_form_template.json",
            "r"
        ) as f:

            template_data = json.load(f)

        email_subject = template_data["subject"]

        email_body_template = template_data["body"]

        # =========================
        # CANDIDATES
        # =========================
        candidates = []

        if os.path.exists(
            "selected_candidates.json"
        ):

            with open(
                "selected_candidates.json",
                "r"
            ) as f:

                candidates = json.load(f)

        # =========================
        # SEND MAIL
        # =========================
        for candidate in candidates:

            if candidate["email"] not in data.emails:
                continue

            receiver = candidate["email"]

            body = (
                email_body_template
                .replace(
                    "{name}",
                    candidate["name"]
                )
                .replace(
                    "{google_form_link}",
                    google_form_link
                )
            )

            msg = MIMEText(body)

            msg["Subject"] = email_subject

            msg["From"] = sender_email

            msg["To"] = receiver

            server = smtplib.SMTP(
                "smtp.gmail.com",
                587
            )

            server.starttls()

            server.login(
                sender_email,
                sender_password
            )

            server.sendmail(
                sender_email,
                receiver,
                msg.as_string()
            )

            server.quit()

        return {

            "success": True,

            "message":
            "Google Form sent successfully"

        }

    except Exception as e:

        print("MAIL ERROR:", e)

        return {

            "success": False,

            "error": str(e)

        }