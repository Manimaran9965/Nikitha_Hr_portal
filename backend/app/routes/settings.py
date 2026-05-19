from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from pydantic import BaseModel, EmailStr
import json, os

router = APIRouter()

SETTINGS_FILE     = "email_settings.json"
TEMPLATE_FILE     = "email_template.json"
UPLOAD_DIR        = "app/offer_templates"

os.makedirs(UPLOAD_DIR, exist_ok=True)

OFFER_PATH        = os.path.join(UPLOAD_DIR, "offer.docx")
INTERN_OFFER_PATH = os.path.join(UPLOAD_DIR, "intern_offer.docx")

GOOGLE_FORM_FILE     = "google_form.json"
GOOGLE_TEMPLATE_FILE = "google_template.json"


# ======================
# MODELS
# ======================
class EmailSettings(BaseModel):
    email:    EmailStr
    password: str


class TemplateSettings(BaseModel):
    interview_subject:  str
    interview_template: str


class GoogleFormSettings(BaseModel):
    form_link: str


class GoogleTemplateSettings(BaseModel):
    subject: str
    body:    str


# ======================
# SAVE EMAIL SETTINGS
# ======================
@router.post("/save-email-settings")
def save_email_settings(data: EmailSettings):
    try:
        cleaned_password = data.password.replace(" ", "").strip()
        with open(SETTINGS_FILE, "w") as f:
            json.dump({"email": str(data.email).strip(), "password": cleaned_password}, f, indent=4)

        if len(cleaned_password) != 16:
            return {
                "message": (
                    "Settings saved ✅ — WARNING: Gmail App Passwords are exactly 16 characters. "
                    "If email sending fails, generate one at myaccount.google.com → Security → App Passwords"
                )
            }
        return {"message": "Email settings saved ✅"}
    except Exception as e:
        raise HTTPException(500, f"Save failed: {str(e)}")


# ======================
# GET EMAIL SETTINGS (SAFE — never returns the password)
# ======================
@router.get("/get-email-settings")
def get_email_settings():
    try:
        if not os.path.exists(SETTINGS_FILE):
            return {"email": "", "password": ""}
        with open(SETTINGS_FILE, "r") as f:
            data = json.load(f)
        pwd = data.get("password", "")
        return {
            "email":          data.get("email", ""),
            "password":       "",
            "password_saved": bool(pwd),
            "app_password":   len(pwd) == 16,
        }
    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# SAVE INTERVIEW TEMPLATE + SUBJECT
# ======================
@router.post("/save-template")
def save_template(data: TemplateSettings):
    try:
        with open(TEMPLATE_FILE, "w") as f:
            json.dump(data.dict(), f, indent=4)
        return {"message": "Template saved ✅"}
    except Exception as e:
        raise HTTPException(500, f"Template save failed: {str(e)}")


# ======================
# GET INTERVIEW TEMPLATE + SUBJECT
# ======================
@router.get("/get-template")
def get_template():
    try:
        if not os.path.exists(TEMPLATE_FILE):
            return {
                "interview_subject":  "Interview Scheduled",
                "interview_template": "",
            }
        with open(TEMPLATE_FILE, "r") as f:
            data = json.load(f)
        # Back-compat: old files may not have interview_subject
        if "interview_subject" not in data:
            data["interview_subject"] = "Interview Scheduled"
        return data
    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# SAVE GOOGLE FORM LINK
# ======================
@router.post("/save-google-form")
def save_google_form(data: GoogleFormSettings):
    try:
        with open(GOOGLE_FORM_FILE, "w") as f:
            json.dump({"form_link": data.form_link}, f, indent=4)
        return {"message": "Google Form saved ✅"}
    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# GET GOOGLE FORM LINK
# ======================
@router.get("/get-google-form")
def get_google_form():
    try:
        if not os.path.exists(GOOGLE_FORM_FILE):
            return {"form_link": ""}
        with open(GOOGLE_FORM_FILE, "r") as f:
            return json.load(f)
    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# SAVE GOOGLE MAIL TEMPLATE
# ======================
@router.post("/save-google-template")
def save_google_template(data: GoogleTemplateSettings):
    try:
        with open(GOOGLE_TEMPLATE_FILE, "w") as f:
            json.dump({"subject": data.subject, "body": data.body}, f, indent=4)
        return {"message": "Google template saved ✅"}
    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# GET GOOGLE MAIL TEMPLATE
# ======================
@router.get("/get-google-template")
def get_google_template():
    try:
        if not os.path.exists(GOOGLE_TEMPLATE_FILE):
            return {"subject": "Candidate Application Form", "body": ""}
        with open(GOOGLE_TEMPLATE_FILE, "r") as f:
            return json.load(f)
    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# UPLOAD FULL-TIME OFFER TEMPLATE
# ======================
@router.post("/upload-offer-template")
async def upload_offer_template(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(400, "No file selected")
    if not file.filename.lower().endswith(".docx"):
        raise HTTPException(400, "Only .docx files allowed")
    try:
        contents = await file.read()
        with open(OFFER_PATH, "wb") as buffer:
            buffer.write(contents)
        return {"message": "Full-Time offer template uploaded ✅", "filename": "offer.docx"}
    except Exception as e:
        raise HTTPException(500, f"Upload failed: {str(e)}")
    finally:
        await file.close()


# ======================
# UPLOAD INTERNSHIP OFFER TEMPLATE
# ======================
@router.post("/upload-intern-offer-template")
async def upload_intern_offer_template(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(400, "No file selected")
    if not file.filename.lower().endswith(".docx"):
        raise HTTPException(400, "Only .docx files allowed")
    try:
        contents = await file.read()
        with open(INTERN_OFFER_PATH, "wb") as buffer:
            buffer.write(contents)
        return {"message": "Internship offer template uploaded ✅", "filename": "intern_offer.docx"}
    except Exception as e:
        raise HTTPException(500, f"Upload failed: {str(e)}")
    finally:
        await file.close()


# ======================
# CHECK IF OFFER TEMPLATE EXISTS
# ======================
@router.get("/check-offer-template")
def check_offer_template(type: str = Query("fulltime")):
    path = INTERN_OFFER_PATH if type == "intern" else OFFER_PATH
    if os.path.exists(path):
        return {"exists": True, "filename": os.path.basename(path)}
    raise HTTPException(404, "Template not found")


# ======================
# TEST EMAIL CONNECTION
# ======================
@router.post("/test-email")
def test_email():
    import smtplib
    try:
        if not os.path.exists(SETTINGS_FILE):
            return {"success": False, "error": "Email settings not saved yet"}
        with open(SETTINGS_FILE, "r") as f:
            settings = json.load(f)
        email    = settings.get("email", "").strip()
        password = settings.get("password", "").strip()
        if not email or not password:
            return {"success": False, "error": "Email or password is empty"}
        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()
        server.login(email, password)
        server.quit()
        return {"success": True, "message": f"SMTP connection successful for {email} ✅"}
    except smtplib.SMTPAuthenticationError:
        return {
            "success": False,
            "error": "Gmail authentication failed ❌ — Use an App Password from myaccount.google.com → Security → App Passwords"
        }
    except Exception as e:
        return {"success": False, "error": str(e)}