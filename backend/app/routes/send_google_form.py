from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import json
import os

# google_form.py lives at: backend/app/services/google_sheet.py
# send_google_form.py lives at: backend/app/routes/send_google_form.py
# So the correct relative import is one level up then into services:
from app.services.google_sheet import (
    get_google_form_responses,
    save_sent_emails,
    clear_sent_emails,
)

router = APIRouter()

# =========================================
# FILES
# =========================================
SETTINGS_FILE        = "email_settings.json"
GOOGLE_FORM_FILE     = "google_form.json"
GOOGLE_TEMPLATE_FILE = "google_form_template.json"


# =========================================
# MODELS
# =========================================
class Candidate(BaseModel):
    name: str
    email: str


class FormRequest(BaseModel):
    candidates: List[Candidate]
    close_time: str


class SaveGoogleFormRequest(BaseModel):
    form_link: str


class SaveGoogleTemplateRequest(BaseModel):
    subject: str = "Google Form Round"
    body: str


# =========================================
# SAVE GOOGLE FORM LINK
# =========================================
@router.post("/save-google-form")
def save_google_form(data: SaveGoogleFormRequest):
    try:
        with open(GOOGLE_FORM_FILE, "w") as f:
            json.dump({"form_link": data.form_link}, f, indent=4)
        return {"success": True, "message": "Google Form Saved"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# =========================================
# GET GOOGLE FORM LINK
# =========================================
@router.get("/get-google-form")
def get_google_form():
    try:
        if not os.path.exists(GOOGLE_FORM_FILE):
            return {"form_link": ""}
        with open(GOOGLE_FORM_FILE, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        return {"success": False, "error": str(e)}


# =========================================
# SAVE GOOGLE EMAIL TEMPLATE
# =========================================
@router.post("/save-google-template")
def save_google_template(data: SaveGoogleTemplateRequest):
    try:
        with open(GOOGLE_TEMPLATE_FILE, "w") as f:
            json.dump({"subject": data.subject, "body": data.body}, f, indent=4)
        return {"success": True, "message": "Google Template Saved"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# =========================================
# GET GOOGLE EMAIL TEMPLATE
# =========================================
@router.get("/get-google-template")
def get_google_template():
    try:
        if not os.path.exists(GOOGLE_TEMPLATE_FILE):
            return {"subject": "", "body": ""}
        with open(GOOGLE_TEMPLATE_FILE, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        return {"success": False, "error": str(e)}


# =========================================
# GET GOOGLE FORM CANDIDATES
# Called by frontend after timer ends /
# stop-timer button pressed.
# Returns ONLY candidates from THIS batch
# who actually filled the form.
# =========================================
@router.get("/google-form-candidates")
def google_form_candidates():
    try:
        candidates = get_google_form_responses()
        return {"candidates": candidates}
    except Exception as e:
        return {"candidates": [], "error": str(e)}


# =========================================
# SEND GOOGLE FORM EMAIL
#
# KEY FIX: after sending, we save the list
# of sent emails to sent_emails.json so
# get_google_form_responses() can filter
# the sheet to only THIS batch's candidates
# =========================================
@router.post("/send-google-form")
def send_google_form(data: FormRequest):
    try:
        print("=" * 60)
        print("SEND GOOGLE FORM CALLED")
        print(f"Candidates received: {len(data.candidates)}")
        for c in data.candidates:
            print(f"  -> {c.name} | {c.email}")
        print(f"Close time: {data.close_time}")
        print("=" * 60)

        # =====================================
        # LOAD EMAIL SETTINGS
        # =====================================
        if not os.path.exists(SETTINGS_FILE):
            print("ERROR: email_settings.json not found")
            return {"success": False, "error": "Email settings file not found"}

        with open(SETTINGS_FILE, "r") as f:
            settings = json.load(f)

        sender_email    = settings.get("email", "")
        sender_password = settings.get("password", "")

        print(f"Sender email loaded: {sender_email}")

        if not sender_email or not sender_password:
            print("ERROR: email or password is empty in settings")
            return {"success": False, "error": "Email settings missing"}

        # =====================================
        # LOAD GOOGLE FORM LINK
        # =====================================
        google_form_link = ""
        if os.path.exists(GOOGLE_FORM_FILE):
            with open(GOOGLE_FORM_FILE, "r") as f:
                form_data = json.load(f)
            google_form_link = form_data.get("form_link", "")

        print(f"Google form link: '{google_form_link}'")

        if not google_form_link:
            print("WARNING: Google form link is empty!")

        # =====================================
        # LOAD EMAIL TEMPLATE
        # =====================================
        email_subject = "Google Form Round"
        email_body_template = (
            "Hello {name},\n\n"
            "Please fill the Google Form below:\n\n"
            "{google_form_link}\n\n"
            "Deadline: {close_time}\n\n"
            "Regards,\nHR Team"
        )

        if os.path.exists(GOOGLE_TEMPLATE_FILE):
            with open(GOOGLE_TEMPLATE_FILE, "r") as f:
                template_data = json.load(f)
            email_subject       = template_data.get("subject", email_subject)
            email_body_template = template_data.get("body", email_body_template)

        print(f"Email subject: {email_subject}")

        # =====================================
        # CONNECT SMTP
        # =====================================
        print("Connecting to Gmail SMTP...")
        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()
        server.login(sender_email, sender_password)
        print("SMTP login successful")

        sent_email_list = []

        # =====================================
        # SEND ONE EMAIL PER CANDIDATE
        # =====================================
        for candidate in data.candidates:
            candidate_email = candidate.email.strip()
            candidate_name  = str(candidate.name).strip().title()

            # Skip if email is blank
            if not candidate_email:
                print(f"SKIPPING candidate '{candidate_name}' — no email")
                continue

            body = (
                email_body_template
                .replace("{name}", candidate_name)
                .replace("{google_form_link}", google_form_link)
                .replace("{close_time}", data.close_time)
            )

            msg             = MIMEMultipart()
            msg["From"]     = sender_email
            msg["To"]       = candidate_email
            msg["Subject"]  = email_subject
            msg.attach(MIMEText(body, "plain"))

            print(f"Sending to: {candidate_email} ...")
            server.sendmail(sender_email, candidate_email, msg.as_string())
            print(f"  SENT OK -> {candidate_email}")
            sent_email_list.append(candidate_email)

        server.quit()
        print(f"SMTP closed. Total sent: {len(sent_email_list)}")

        # =====================================
        # SAVE SENT EMAILS FOR BATCH FILTERING
        # This is the critical fix — without
        # this the sheet returns all history
        # =====================================
        save_sent_emails(sent_email_list)

        return {
            "success": True,
            "message": f"Google Form sent to {len(sent_email_list)} candidates"
        }

    except Exception as e:
        import traceback
        print("EMAIL SEND ERROR:", str(e))
        print(traceback.format_exc())
        return {"success": False, "error": str(e)}


# =========================================
# RESET BATCH
# Clears sent_emails.json so next upload
# starts fresh with no leftover filtering
# =========================================
@router.post("/reset-batch")
def reset_batch():
    try:
        clear_sent_emails()
        return {"success": True, "message": "Batch reset. Ready for new candidates."}
    except Exception as e:
        return {"success": False, "error": str(e)}
