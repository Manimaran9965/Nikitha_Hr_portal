from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel, EmailStr
import json, os

router = APIRouter()

SETTINGS_FILE = "email_settings.json"
TEMPLATE_FILE = "email_template.json"
UPLOAD_DIR = "app/offer_templates"

os.makedirs(UPLOAD_DIR, exist_ok=True)


# ======================
# MODELS
# ======================
class EmailSettings(BaseModel):
    email: EmailStr
    password: str


class TemplateSettings(BaseModel):
    interview_template: str


# ======================
# SAVE EMAIL SETTINGS
# ======================
@router.post("/save-email-settings")
def save_email_settings(data: EmailSettings):
    try:
        with open(SETTINGS_FILE, "w") as f:
            json.dump(data.dict(), f, indent=4)

        return {"message": "Email settings saved ✅"}

    except Exception as e:
        raise HTTPException(500, f"Save failed: {str(e)}")


# ======================
# GET EMAIL SETTINGS (SAFE)
# ======================
@router.get("/get-email-settings")
def get_email_settings():
    try:
        if not os.path.exists(SETTINGS_FILE):
            return {"email": "", "password": ""}

        with open(SETTINGS_FILE, "r") as f:
            data = json.load(f)

        return {
            "email": data.get("email", ""),
            "password": ""   # 🔒 hidden
        }

    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# SAVE TEMPLATE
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
# GET TEMPLATE
# ======================
@router.get("/get-template")
def get_template():
    try:
        if not os.path.exists(TEMPLATE_FILE):
            return {"interview_template": ""}

        with open(TEMPLATE_FILE, "r") as f:
            return json.load(f)

    except Exception as e:
        raise HTTPException(500, str(e))


# ======================
# UPLOAD OFFER TEMPLATE
# ======================
@router.post("/upload-offer-template")
async def upload_offer_template(file: UploadFile = File(...)):

    if not file.filename:
        raise HTTPException(400, "No file selected")

    if not file.filename.lower().endswith(".docx"):
        raise HTTPException(400, "Only .docx files allowed")

    path = os.path.join(UPLOAD_DIR, "offer.docx")

    try:
        contents = await file.read()

        with open(path, "wb") as buffer:
            buffer.write(contents)

        return {
            "message": "Offer template uploaded successfully ✅",
            "filename": "offer.docx"
        }

    except Exception as e:
        raise HTTPException(500, f"Upload failed: {str(e)}")

    finally:
        await file.close()