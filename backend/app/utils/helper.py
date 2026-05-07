# =========================
# IMPORTS
# =========================
import re
import docx
import pytesseract
import pdfplumber
from pdf2image import convert_from_path
from sentence_transformers import SentenceTransformer, util

def calculate_score(resume_text, jd_text):
    return calculate_ats_score(resume_text, jd_text)

# =========================
# TESSERACT PATH
# =========================
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# =========================
# LOAD MODEL
# =========================
model = SentenceTransformer('all-MiniLM-L6-v2')

def preprocess_text(text):
    text = re.sub(r"\s+", " ", text)
    return text

# =========================
# TEXT EXTRACTION
# =========================
def extract_text(file_path):
    text = ""

    try:
        if file_path.endswith(".pdf"):
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    text += page.extract_text() or ""

            # OCR fallback
            if not text.strip():
                images = convert_from_path(file_path)
                for img in images:
                    text += pytesseract.image_to_string(img)

        elif file_path.endswith(".docx"):
            doc = docx.Document(file_path)
            for para in doc.paragraphs:
                text += para.text + "\n"

        elif file_path.endswith(".txt"):
            with open(file_path, "r", encoding="utf-8") as f:
                text = f.read()

    except Exception as e:
        print("TEXT ERROR:", e)

    return text


# =========================
# NAME EXTRACTION
# =========================
def extract_name(text):
    if not text:
        return "Unknown Candidate"

    lines = [l.strip() for l in text.split("\n") if l.strip()]

    blacklist = [
        "resume", "cv", "curriculum vitae",
        "profile", "summary", "objective",
        "contact", "email", "phone",
        "education", "skills", "experience",
        "developer", "engineer", "manager",
        "pmp", "professional", "abridgement"
    ]

    # ✅ STEP 1: Look for BIG NAME (ALL CAPS)
    for line in lines[:15]:
        clean = line.lower()

        if any(b in clean for b in blacklist):
            continue

        if "@" in line or re.search(r"\d", line):
            continue

        # Remove symbols like . , ®
        line = re.sub(r"[^A-Za-z\s]", " ", line)

        words = line.split()

        # 🔥 IMPORTANT FIX → ignore single words like "PMP"
        if 2 <= len(words) <= 4 and all(w.isupper() for w in words):
            return " ".join(w.capitalize() for w in words)

    # ✅ STEP 2: Normal detection
    for line in lines[:20]:
        clean = line.lower()

        if any(b in clean for b in blacklist):
            continue

        if "@" in line or re.search(r"\d", line):
            continue

        line = re.sub(r"[^A-Za-z\s]", "", line)
        words = line.split()

        if 2 <= len(words) <= 4:
            return " ".join(w.capitalize() for w in words)

    return "Unknown Candidate"
# =========================
# EMAIL
# =========================
def extract_email(text):
    if not text:
        return "Not Found"

    text = text.lower()

    # =============================
    # CLEANING
    # =============================
    text = re.sub(r"[^\x00-\x7F]+", " ", text)

    # normalize common patterns
    text = text.replace(" at ", "@")
    text = text.replace(" dot ", ".")

    # remove spaces around symbols
    text = re.sub(r"\s*@\s*", "@", text)
    text = re.sub(r"\s*\.\s*", ".", text)

    # =============================
    # 🔥 FIX BROKEN EMAILS
    # =============================

    # join split username
    text = re.sub(r'([a-z0-9]+)\s+([a-z0-9]+@)', r'\1\2', text)

    # join split domain
    text = re.sub(r'@\s*([a-z0-9]+)\s*\.\s*([a-z]{2,})', r'@\1.\2', text)

    # remove phone numbers attached to email
    text = re.sub(r'\b\d{10}(?=[a-z])', '', text)

    # remove numbers before email (IMPORTANT 🔥)
    text = re.sub(r'\d{6,}([a-z0-9._%+-]+@)', r'\1', text)

    # =============================
    # EXTRACT EMAILS
    # =============================
    matches = re.findall(
        r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}",
        text
    )

    if not matches:
        return "Not Found"

    # =============================
    # 🔥 FILTER BEST EMAIL
    # =============================
    valid_emails = []

    blacklist_words = [
        "hr", "info", "admin", "support",
        "contact", "office", "corporate"
    ]

    for email in matches:
        username, domain = email.split("@")

        # ❌ remove invalid usernames
        if len(username) < 5:
            continue
        if username.isdigit():
            continue

        # ❌ ignore company emails
        if any(word in email for word in blacklist_words):
            continue

        valid_emails.append(email)

    if not valid_emails:
        return matches[0]  # fallback

    # =============================
    # 🔥 PRIORITY SELECTION
    # =============================

    # prefer gmail/yahoo (personal emails)
    for email in valid_emails:
        if any(p in email for p in ["gmail.com", "yahoo.com", "outlook.com"]):
            return email

    # else return longest (most complete)
    return max(valid_emails, key=len)


# =========================
# PHONE
# =========================
def extract_phone(text):
    phones = re.findall(r"\b\d{10}\b", text)
    return phones[0] if phones else "Not Found"


import re
from sentence_transformers import SentenceTransformer, util

# =========================
# LOAD AI MODEL
# =========================
model = SentenceTransformer(
    'all-MiniLM-L6-v2'
)

# =========================
# EXPERIENCE EXTRACTION
# =========================
def extract_experience(text):

    text = text.lower()

    matches = re.findall(
        r"(\d+)\+?\s*(years|year|yrs|yr)",
        text
    )

    if matches:

        years = [
            int(m[0]) for m in matches
        ]

        return max(years)

    return 0

# =========================
# GENERIC ROLE DETECTION
# =========================
def extract_job_role(text):

    text = text.lower()

    role_patterns = [

        # IT
        r"data scientist",
        r"software engineer",
        r"python developer",
        r"frontend developer",
        r"backend developer",
        r"full stack developer",
        r"developer",
        r"engineer",
        r"analyst",

        # Business
        r"manager",
        r"accountant",
        r"marketing",
        r"sales",
        r"hr",
        r"executive",

        # Medical
        r"doctor",
        r"nurse",
        r"pharmacist",

        # Core
        r"civil engineer",
        r"mechanical engineer",
        r"electrical engineer",

        # Others
        r"teacher",
        r"designer",
        r"architect",
        r"consultant"
    ]

    for pattern in role_patterns:

        if re.search(pattern, text):
            return pattern.title()

    return "Not Specified"

# =========================
# CLEAN TEXT
# =========================
def clean_text(text):

    text = text.lower()

    text = re.sub(
        r'[^a-zA-Z0-9 ]',
        ' ',
        text
    )

    return text

# =========================
# KEYWORDS
# =========================
def extract_keywords(text):

    words = clean_text(text).split()

    # Remove small words
    words = [
        w for w in words
        if len(w) > 2
    ]

    return set(words)

# =========================
# EXPERIENCE SCORE
# =========================
def experience_score(
    resume_exp,
    jd_text
):

    jd_exp = extract_experience(
        jd_text
    )

    # No exp requirement
    if jd_exp == 0:
        return 10

    diff = resume_exp - jd_exp

    if diff >= 0:
        return 10

    elif diff == -1:
        return 8

    elif diff == -2:
        return 6

    else:
        return 3

# =========================
# KEYWORD SCORE
# =========================
def keyword_score(
    resume_text,
    jd_text
):

    resume_keywords = extract_keywords(
        resume_text
    )

    jd_keywords = extract_keywords(
        jd_text
    )

    if not jd_keywords:
        return 0

    matched = (
        resume_keywords.intersection(
            jd_keywords
        )
    )

    score = (
        len(matched) /
        len(jd_keywords)
    ) * 100

    return round(score, 2)

# =========================
# SEMANTIC SCORE (AI)
# =========================
def semantic_score(
    resume_text,
    jd_text
):

    emb1 = model.encode(
        resume_text,
        convert_to_tensor=True
    )

    emb2 = model.encode(
        jd_text,
        convert_to_tensor=True
    )

    score = util.cos_sim(
        emb1,
        emb2
    ).item() * 100

    return round(score, 2)

# =========================
# FINAL ATS SCORE
# =========================
def calculate_score(
    resume_text,
    jd_text
):

    # =====================
    # KEYWORD SCORE
    # =====================
    ks = keyword_score(
        resume_text,
        jd_text
    )

    # =====================
    # SEMANTIC SCORE
    # =====================
    ss = semantic_score(
        resume_text,
        jd_text
    )

    # =====================
    # EXPERIENCE SCORE
    # =====================
    resume_exp = extract_experience(
        resume_text
    )

    es = experience_score(
        resume_exp,
        jd_text
    )

    # =====================
    # FINAL ATS SCORE
    # =====================
    score = (

        0.4 * ks +

        0.4 * ss +

        0.2 * (es * 10)

    )

    return round(score, 2)

# =========================
# MATCHED SKILLS
# =========================
def get_matched_skills(
    resume_text,
    jd_text
):

    resume_words = extract_keywords(
        resume_text
    )

    jd_words = extract_keywords(
        jd_text
    )

    matched = (
        resume_words.intersection(
            jd_words
        )
    )

    # Remove unnecessary words
    ignored_words = {
        "and",
        "the",
        "with",
        "for",
        "from",
        "that",
        "this"
    }

    filtered = [

        word for word in matched

        if word not in ignored_words
    ]

    return list(filtered)[:20]

# =========================
# MAIN RESUME PROCESSOR
# =========================
def process_resume(
    file_path,
    jd_text,
    extract_text,
    extract_name,
    extract_email,
    extract_phone
):

    text = extract_text(file_path)

    ats_score = calculate_score(
        text,
        jd_text
    )

    data = {

        "name": extract_name(text),

        "email": extract_email(text),

        "phone": extract_phone(text),

        "role": extract_job_role(text),

        "experience": extract_experience(text),

        "ats_score": ats_score,

        "matched_skills":
            get_matched_skills(
                text,
                jd_text
            )
    }

    return data

# =========================
# FINAL ATS SCORE
# =========================
def calculate_ats_score(resume_text, jd_text):

    # Keyword Score
    ks = keyword_score(
        resume_text,
        jd_text
    )

    # Semantic AI Score
    ss = semantic_score(
        resume_text,
        jd_text
    )

    # Experience Score
    resume_exp = extract_experience(
        resume_text
    )

    es = experience_score(
        resume_exp,
        jd_text
    )

    # FINAL SCORE
    final_score = (

        0.4 * ks +

        0.4 * ss +

        0.2 * (es * 10)

    )

    return round(final_score, 2)