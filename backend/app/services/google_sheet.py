import pandas as pd
import json
import os

# ======================================
# GOOGLE SHEET CSV LINK
# ======================================
SHEET_CSV = (
    "https://docs.google.com/spreadsheets/d/e/"
    "2PACX-1vTQhYVXu4mY4NjWqrm5k67oa-DH20vByHp0iwvEbqQQzmSmOhEWaxve3QIa_5o1tMWMhrCZkm11Ze8i/pub?output=csv"
)

# ======================================
# FILE: stores which emails were sent
# the form in the CURRENT batch
# ======================================
SENT_EMAILS_FILE = "sent_emails.json"


# ======================================
# FIND COLUMN
# Searches column headers for keywords
# and returns the cell value (or "")
# ======================================
def find_column(row, possible_names):
    """
    Search column headers for any of the possible_names (substring match).
    Strips whitespace from both column header and search term.
    Returns cell value or "" for NaN/missing.
    """
    for col in row.index:
        col_lower = str(col).strip().lower()
        for name in possible_names:
            if name.strip().lower() in col_lower:
                val = str(row[col]).strip()
                return "" if val.lower() == "nan" else val
    return ""


# ======================================
# ATS SCORE CALCULATOR
# ======================================
def calculate_form_ats(candidate):
    score = 0

    qualification  = str(candidate.get("degree", "")).lower()
    experience     = str(candidate.get("experience", "")).lower()
    joining        = str(candidate.get("joining", "")).lower()
    location       = str(candidate.get("location", "")).lower()
    specialization = str(candidate.get("specialization", "")).lower()

    # DEGREE
    if any(x in qualification for x in ["b.e", "be", "btech", "b.tech"]):
        score += 30
    if "mca" in qualification:
        score += 25
    if "msc" in qualification:
        score += 20
    if "bsc" in qualification:
        score += 15

    # SPECIALIZATION
    tech_skills = [
        "computer science", "cse", "it",
        "information technology", "ai", "ml", "ece"
    ]
    for skill in tech_skills:
        if skill in specialization:
            score += 10
            break

    # EXPERIENCE
    if "fresher" in experience:
        score += 20
    elif "1" in experience:
        score += 30
    elif "2" in experience:
        score += 40
    elif "3" in experience:
        score += 50

    # JOINING
    if "immediate" in joining:
        score += 20

    # LOCATION (has any value = +10)
    if location:
        score += 10

    return min(score, 100)


# ======================================
# SAVE SENT EMAILS
# Called by send_google_form after emails
# are sent — persists this batch's emails
# and name->email map for forms without
# an email field
# ======================================
def save_sent_emails(email_list: list, candidates: list = None):
    with open(SENT_EMAILS_FILE, "w") as f:
        json.dump(
            {
                "emails":     email_list,
                "candidates": candidates or []
            },
            f,
            indent=4
        )


# ======================================
# LOAD SENT EMAILS AS SET
# Returns a set of lowercase emails
# ======================================
def load_sent_emails() -> set:
    if not os.path.exists(SENT_EMAILS_FILE):
        return set()
    try:
        with open(SENT_EMAILS_FILE, "r") as f:
            data = json.load(f)
        return {e.strip().lower() for e in data.get("emails", [])}
    except Exception:
        return set()


# ======================================
# LOAD SENT EMAILS AS NAME->EMAIL MAP
# Used for name-based matching when the
# Google Form has no email field
# ======================================
def _load_sent_emails_raw() -> dict:
    """Returns {name_lower: email} from sent_emails.json candidates list."""
    if not os.path.exists(SENT_EMAILS_FILE):
        return {}
    try:
        with open(SENT_EMAILS_FILE, "r") as f:
            data = json.load(f)
        # Format: {"emails": [...], "candidates": [{"name":..,"email":..}]}
        result = {}
        for c in data.get("candidates", []):
            name  = str(c.get("name", "")).strip().lower()
            email = str(c.get("email", "")).strip().lower()
            if name and email:
                result[name] = email
        return result
    except Exception:
        return {}


# ======================================
# CLEAR SENT EMAILS
# Called on batch reset
# ======================================
def clear_sent_emails():
    if os.path.exists(SENT_EMAILS_FILE):
        os.remove(SENT_EMAILS_FILE)


# ======================================
# MAIN: GET GOOGLE FORM RESPONSES
#
# KEY FIXES:
# 1. Skips rows with empty email
# 2. Only returns candidates from THIS
#    batch (cross-matched via sent_emails)
# 3. Deduplicates multiple submissions
#    (keeps latest row per email)
# ======================================
def get_google_form_responses():
    try:
        df = pd.read_csv(SHEET_CSV)

        sent_emails     = load_sent_emails()           # set of lowercase emails
        sent_names_map  = _load_sent_emails_raw()      # {name_lower: email}

        print("=" * 50)
        print(f"SHEET ROWS: {len(df)}")
        print(f"SENT EMAILS (batch): {sent_emails}")
        print(f"SENT NAMES MAP: {sent_names_map}")
        print(f"SHEET COLUMNS: {list(df.columns)}")
        print("=" * 50)

        # key(email) -> candidate — keeps HIGHEST ATS score per person
        candidates_map = {}

        for _, row in df.iterrows():
            candidate = {
                # ── BASIC ─────────────────────────────────────────
                # Your sheet columns (from terminal):
                # 'Full Name', 'Email Address', 'Mobile Number'
                "name":  find_column(row, ["full name", "name"]),
                "email": find_column(row, ["email address", "email"]),
                "phone": find_column(row, ["mobile number", "mobile", "phone"]),

                # ── EDUCATION ─────────────────────────────────────
                # 'Degree ', 'Specialization/Branch', 'College/University Name', 'Year of Passing'
                "degree":         find_column(row, ["degree"]),
                "specialization": find_column(row, ["specialization", "branch"]),
                "college":        find_column(row, ["college", "university"]),
                "year":           find_column(row, ["year of passing", "passing"]),

                # ── EXPERIENCE ────────────────────────────────────
                # 'Position Applying For'
                "experience": find_column(row, ["position applying", "experience"]),

                # ── LOCATION ──────────────────────────────────────
                # 'Current Location', 'Permanent Location'
                "location": find_column(row, ["current location", "permanent location", "location"]),

                # ── JOINING ───────────────────────────────────────
                # 'Joining'
                "joining": find_column(row, ["joining", "notice period"]),

                # ── GENDER ────────────────────────────────────────
                # 'Gender '  (note trailing space — handled by strip in find_column)
                "gender": find_column(row, ["gender"]),

                # ── DOB ───────────────────────────────────────────
                # 'Date of Birth'
                "dob": find_column(row, ["date of birth", "dob"]),
            }

            email_lower = candidate["email"].strip().lower()
            name_lower  = candidate["name"].strip().lower()

            print(f"  ROW → name='{name_lower}' email='{email_lower}'")

            # ── MATCHING ──────────────────────────────────────────
            # Priority 1: email match (ideal — form collected email)
            # Priority 2: name match (form had no email field)
            # Priority 3: no filter (sent_emails.json is missing)

            if not sent_emails:
                # No batch filter saved — show everything
                match_key = email_lower or name_lower or f"row_{_}"
                print(f"    -> NO FILTER, including")

            elif email_lower in sent_emails:
                # Email in sheet AND matches this batch ✅
                match_key = email_lower
                print(f"    -> EMAIL MATCH ✅")

            elif not email_lower and name_lower in sent_names_map:
                # No email in sheet — match by name, restore email
                matched_email = sent_names_map[name_lower]
                candidate["email"] = matched_email
                match_key = matched_email.lower()
                print(f"    -> NAME MATCH ✅ (email restored: {matched_email})")

            else:
                print(f"    -> SKIPPED (not in this batch)")
                continue

            if not name_lower:
                print(f"    -> SKIPPED (no name)")
                continue

            # ATS SCORE
            candidate["ats_score"] = calculate_form_ats(candidate)

            # STATUS
            if candidate["ats_score"] >= 75:
                candidate["status"] = "Selected"
            elif candidate["ats_score"] >= 50:
                candidate["status"] = "Review"
            else:
                candidate["status"] = "Rejected"

            print(f"    -> score={candidate['ats_score']} status={candidate['status']}")

            # DEDUP: keep the submission with the HIGHEST ATS score
            # (not last row, in case a candidate resubmitted with less info)
            existing = candidates_map.get(match_key)
            if not existing or candidate["ats_score"] >= existing["ats_score"]:
                candidates_map[match_key] = candidate

        candidates = list(candidates_map.values())
        print(f"TOTAL MATCHED: {len(candidates)}")
        print("=" * 50)

        return sorted(candidates, key=lambda x: x["ats_score"], reverse=True)

    except Exception as e:
        print("GOOGLE SHEET ERROR:", e)
        import traceback
        print(traceback.format_exc())
        return []