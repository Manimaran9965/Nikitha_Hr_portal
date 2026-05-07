from google import genai
from dotenv import load_dotenv
import os
import re

# =========================
# LOAD ENV VARIABLES
# =========================
load_dotenv()

# =========================
# GEMINI CLIENT
# =========================
client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

# =========================
# AI RESUME ANALYSIS
# =========================
def ai_resume_analysis(resume_text, jd_text):

    # Prompt
    prompt = f"""
You are an ATS AI system.

Analyze this resume against the job description.

Return ONLY in this format:

AI Score: <score out of 100>

Summary:
<short analysis>

JOB DESCRIPTION:
{jd_text}

RESUME:
{resume_text}
"""

    try:

        # =========================
        # GEMINI RESPONSE
        # =========================
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt
        )

        result_text = response.text

        # =========================
        # EXTRACT AI SCORE
        # =========================
        score_match = re.search(
            r'AI Score:\s*(\d+)',
            result_text
        )

        ai_score = 50

        if score_match:
            ai_score = int(score_match.group(1))

        # Limit score
        ai_score = max(0, min(ai_score, 100))

        return {
            "ai_score": ai_score,
            "analysis": result_text
        }

    except Exception as e:

        print("GEMINI ERROR:", e)

        return {
            "ai_score": 50,
            "analysis": "AI analysis unavailable"
        }