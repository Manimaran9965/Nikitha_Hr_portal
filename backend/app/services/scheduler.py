from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import smtplib, json, os
from datetime import datetime

from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

router = APIRouter()

SETTINGS_FILE = "email_settings.json"
TEMPLATE_FILE = "email_template.json"


# =============================
# LOAD EMAIL SETTINGS
# =============================
def load_email_settings():
    if not os.path.exists(SETTINGS_FILE):
        raise HTTPException(400, "Email settings not configured")

    with open(SETTINGS_FILE, "r") as f:
        data = json.load(f)

    if not data.get("email") or not data.get("password"):
        raise HTTPException(400, "Invalid email settings")

    return data


# =============================
# LOAD EMAIL TEMPLATE
# =============================
def load_template():
    if not os.path.exists(TEMPLATE_FILE):
        return ""

    with open(TEMPLATE_FILE, "r") as f:
        data = json.load(f)

    return data.get("interview_template", "")


# =============================
# MODELS
# =============================
class Candidate(BaseModel):
    name: str
    email: str
    jobRole: str = "Software Engineer"   # optional


class ScheduleRequest(BaseModel):
    date: str   # ISO format: 2026-05-02T17:45
    candidates: List[Candidate]


# =============================
# SCHEDULE API
# =============================
@router.post("/schedule")
def schedule(req: ScheduleRequest):

    print("DATA:", req)

    if not req.date:
        raise HTTPException(400, "Date missing")

    # Convert datetime
    try:
        dt = datetime.fromisoformat(req.date)
        formatted_date = dt.strftime("%d-%m-%Y")
        formatted_time = dt.strftime("%I:%M %p")
    except Exception:
        raise HTTPException(400, "Invalid date format")

    # Load settings
    settings = load_email_settings()
    SENDER_EMAIL = settings["email"]
    PASSWORD = settings["password"]

    # Load template
    template = load_template()

    sent_count = 0

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(SENDER_EMAIL, PASSWORD)

            for c in req.candidates:

                if not c.email or "@" not in c.email:
                    print(f"⚠ Skipped {c.name} (invalid email)")
                    continue

                # =========================
                # CREATE EMAIL BODY
                # =========================
                if not template:
                    body = f"""
Hello {c.name},

Your interview is scheduled on {formatted_date} at {formatted_time}.

Please be available.

Regards,
HR Team
"""
                else:
                    body = template
                    body = body.replace("{name}", c.name)
                    body = body.replace("{date}", formatted_date)
                    body = body.replace("{time}", formatted_time)
                    body = body.replace("{role}", c.jobRole)

                print("FINAL BODY:", body)

                # =========================
                # EMAIL
                # =========================
                msg = MIMEMultipart()
                msg["Subject"] = "Interview Scheduled"
                msg["From"] = SENDER_EMAIL
                msg["To"] = c.email

                msg.attach(MIMEText(body, "plain"))

                server.send_message(msg)
                sent_count += 1

        return {
            "message": f"{sent_count} interview emails sent successfully 🚀"
        }

    except smtplib.SMTPAuthenticationError:
        raise HTTPException(401, "Invalid Gmail App Password")

    except Exception as e:
        print("EMAIL ERROR:", e)
        raise HTTPException(500, str(e))