from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from app.database.db import get_connection
import smtplib, json, os

from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication

from app.services.offer_generator import generate_offer  # ✅ IMPORTANT

router = APIRouter()

SETTINGS_FILE = "email_settings.json"


# ==============================
# LOAD EMAIL SETTINGS
# ==============================
def load_email_settings():
    if not os.path.exists(SETTINGS_FILE):
        raise HTTPException(status_code=400, detail="Email settings not configured")

    with open(SETTINGS_FILE, "r") as f:
        data = json.load(f)

    if not data.get("email") or not data.get("password"):
        raise HTTPException(status_code=400, detail="Invalid email settings")

    return data


# ==============================
# MODELS
# ==============================
class Candidate(BaseModel):
    name: str
    email: str
    roleType: str = ""
    jobRole: str = ""
    salary: str = ""
    joiningDate: str = ""
    status: str = "selected"


class OfferRequest(BaseModel):
    candidates: List[Candidate]


# ==============================
# OFFER API
# ==============================
@router.post("/offer-letter")
def offer_letter(req: OfferRequest):

    settings = load_email_settings()
    SENDER_EMAIL = settings["email"]
    PASSWORD = settings["password"]

    conn = get_connection()
    cursor = conn.cursor()

    sent_count = 0

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(SENDER_EMAIL, PASSWORD)

            for c in req.candidates:

                if c.status.lower() != "selected":
                    continue

                if not c.email or "@" not in c.email:
                    print(f"⚠ Skipped {c.name} (invalid email)")
                    continue

                try:
                    # =========================
                    # GENERATE PDF 🔥
                    # =========================
                    pdf_path = generate_offer(c)

                    # =========================
                    # EMAIL
                    # =========================
                    msg = MIMEMultipart()
                    msg["Subject"] = "Offer Letter"
                    msg["From"] = SENDER_EMAIL
                    msg["To"] = c.email

                    body = f"""
Hello {c.name},

Congratulations 🎉

Role: {c.jobRole}
Salary: {c.salary}
Joining Date: {c.joiningDate}

Please find your offer letter attached.

Regards,
HR Team
"""
                    msg.attach(MIMEText(body, "plain"))

                    # =========================
                    # ATTACH PDF
                    # =========================
                    with open(pdf_path, "rb") as f:
                        pdf = MIMEApplication(f.read(), _subtype="pdf")
                        pdf.add_header(
                            "Content-Disposition",
                            "attachment",
                            filename=f"{c.name}_Offer.pdf"
                        )
                        msg.attach(pdf)

                    # SEND EMAIL
                    server.send_message(msg)
                    sent_count += 1

                    # =========================
                    # DB UPDATE
                    # =========================
                    cursor.execute("""
                        UPDATE candidates
                        SET status = 'Completed'
                        WHERE email = %s
                    """, (c.email,))

                    cursor.execute("""
                        SELECT id FROM candidate_history
                        WHERE name=%s AND joining_date=%s
                    """, (c.name, c.joiningDate))

                    if not cursor.fetchone():
                        cursor.execute("""
                            INSERT INTO candidate_history
                            (name, job_role, job_type, salary, joining_date)
                            VALUES (%s, %s, %s, %s, %s)
                        """, (
                            c.name,
                            c.jobRole,
                            c.roleType,
                            c.salary,
                            c.joiningDate
                        ))

                except Exception as e:
                    print(f"❌ Failed for {c.name}: {e}")
                    continue

        conn.commit()

        return {"message": f"{sent_count} offer emails sent successfully 🚀"}

    except smtplib.SMTPAuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid Gmail App Password")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        cursor.close()
        conn.close()