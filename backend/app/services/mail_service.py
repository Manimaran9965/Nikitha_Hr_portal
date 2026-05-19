import smtplib
from email.message import EmailMessage
import json

SETTINGS_FILE = "email_settings.json"


def load_settings():
    with open(SETTINGS_FILE, "r") as f:
        return json.load(f)


def send_email(to_email, subject, body, file_path=None):
    settings = load_settings()

    sender_email = settings["email"]
    password = settings["password"]

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = to_email
    msg.set_content(body)

    # Attach PDF
    if file_path:
        with open(file_path, "rb") as f:
            file_data = f.read()
            msg.add_attachment(
                file_data,
                maintype="application",
                subtype="pdf",
                filename="offer_letter.pdf"
            )

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(sender_email, password)
        smtp.send_message(msg)