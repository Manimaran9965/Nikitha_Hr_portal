from google import genai
from dotenv import load_dotenv
import os
import json
from pydantic import BaseModel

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

class AIAnalysis(BaseModel):
    ai_score: int
    analysis: str

# =========================
# AI RESUME ANALYSIS
# =========================
async def ai_resume_analysis(resume_text, jd_text):

    # Prompt
    prompt = f"""
You are an ATS AI system.
Analyze this resume against the job description.

Return ONLY a valid JSON object matching the following structure:
{{
    "ai_score": <integer from 0 to 100>,
    "analysis": "<A concise summary of strengths and weaknesses, 3-4 sentences max>"
}}

JOB DESCRIPTION:
{jd_text}

RESUME:
{resume_text}
"""

    try:

        # =========================
        # GEMINI RESPONSE
        # =========================
        response = await client.aio.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
            config=genai.types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AIAnalysis,
            ),
        )

        result_text = response.text
        
        # Parse JSON
        data = json.loads(result_text)
        ai_score = data.get("ai_score", 50)
        
        # Limit score
        ai_score = max(0, min(ai_score, 100))

        return {
            "ai_score": ai_score,
            "analysis": data.get("analysis", "No summary provided.")
        }

    except Exception as e:

        print("GEMINI ERROR:", e)

        return {
            "ai_score": 50,
            "analysis": "AI analysis unavailable"
        }