from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import json
import os

router = APIRouter()

# =========================================
# FILES
# =========================================
SETTINGS_FILE = "email_settings.json"

GOOGLE_FORM_FILE = "google_form.json"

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
def save_google_form(
    data: SaveGoogleFormRequest
):

    try:

        with open(
            GOOGLE_FORM_FILE,
            "w"
        ) as f:

            json.dump(
                {
                    "form_link": data.form_link
                },
                f,
                indent=4
            )

        return {
            "success": True,
            "message": "Google Form Saved"
        }

    except Exception as e:

        return {
            "success": False,
            "error": str(e)
        }


# =========================================
# GET GOOGLE FORM LINK
# =========================================
@router.get("/get-google-form")
def get_google_form():

    try:

        if not os.path.exists(
            GOOGLE_FORM_FILE
        ):

            return {
                "form_link": ""
            }

        with open(
            GOOGLE_FORM_FILE,
            "r"
        ) as f:

            data = json.load(f)

        return data

    except Exception as e:

        return {
            "success": False,
            "error": str(e)
        }


# =========================================
# SAVE GOOGLE TEMPLATE
# =========================================
@router.post("/save-google-template")
def save_google_template(
    data: SaveGoogleTemplateRequest
):

    try:

        with open(
            GOOGLE_TEMPLATE_FILE,
            "w"
        ) as f:

            json.dump(
                {
                    "subject": data.subject,
                    "body": data.body
                },
                f,
                indent=4
            )

        return {
            "success": True,
            "message": "Google Template Saved"
        }

    except Exception as e:

        return {
            "success": False,
            "error": str(e)
        }


# =========================================
# GET GOOGLE TEMPLATE
# =========================================
@router.get("/get-google-template")
def get_google_template():

    try:

        if not os.path.exists(
            GOOGLE_TEMPLATE_FILE
        ):

            return {
                "subject": "",
                "body": ""
            }

        with open(
            GOOGLE_TEMPLATE_FILE,
            "r"
        ) as f:

            data = json.load(f)

        return data

    except Exception as e:

        return {
            "success": False,
            "error": str(e)
        }


# =========================================
# SEND GOOGLE FORM MAIL
# =========================================
@router.post("/send-google-form")
def send_google_form(
    data: FormRequest
):

    try:

        # =====================================
        # LOAD EMAIL SETTINGS
        # =====================================
        if not os.path.exists(
            SETTINGS_FILE
        ):

            return {
                "success": False,
                "error":
                "Email settings file not found"
            }

        with open(
            SETTINGS_FILE,
            "r"
        ) as f:

            settings = json.load(f)

        sender_email = settings.get(
            "email",
            ""
        )

        sender_password = settings.get(
            "password",
            ""
        )

        if (
            not sender_email or
            not sender_password
        ):

            return {
                "success": False,
                "error":
                "Email settings missing"
            }

        # =====================================
        # LOAD GOOGLE FORM LINK
        # =====================================
        google_form_link = ""

        if os.path.exists(
            GOOGLE_FORM_FILE
        ):

            with open(
                GOOGLE_FORM_FILE,
                "r"
            ) as f:

                form_data = json.load(f)

            google_form_link = form_data.get(
                "form_link",
                ""
            )

        # =====================================
        # LOAD TEMPLATE
        # =====================================
        email_subject = "Google Form Round"

        email_body_template = """
Hello {name},

Please fill the Google Form below:

{google_form_link}

Regards,
HR Team
"""

        if os.path.exists(
            GOOGLE_TEMPLATE_FILE
        ):

            with open(
                GOOGLE_TEMPLATE_FILE,
                "r"
            ) as f:

                template_data = json.load(f)

            email_subject = template_data.get(
                "subject",
                "Google Form Round"
            )

            email_body_template = template_data.get(
                "body",
                email_body_template
            )

        # =====================================
        # SMTP SERVER
        # =====================================
        server = smtplib.SMTP(
            "smtp.gmail.com",
            587
        )

        server.starttls()

        server.login(
            sender_email,
            sender_password
        )

        # =====================================
        # SEND EMAILS
        # =====================================
        for candidate in data.candidates:

            candidate_email = (
                candidate.email
            )

            candidate_name = (
                candidate.name
            )

            # FORMAT NAME
            formatted_name = (
                str(candidate_name)
                .strip()
                .title()
            )

            # REPLACE VARIABLES
            body = (
                email_body_template
                .replace(
                    "{name}",
                    formatted_name
                )
                .replace(
                    "{google_form_link}",
                    google_form_link
                )
                .replace(
                    "{close_time}",
                    data.close_time
                )
            )

            # CREATE MESSAGE
            msg = MIMEMultipart()

            msg["From"] = sender_email

            msg["To"] = candidate_email

            msg["Subject"] = email_subject

            msg.attach(
                MIMEText(
                    body,
                    "plain"
                )
            )

            # SEND EMAIL
            server.sendmail(
                sender_email,
                candidate_email,
                msg.as_string()
            )

        server.quit()

        return {

            "success": True,

            "message":
            "Google Form sent successfully"
        }

    except Exception as e:

        return {

            "success": False,

            "error": str(e)
        }