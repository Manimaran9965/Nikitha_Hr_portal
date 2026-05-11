import pandas as pd

# ======================================
# GOOGLE SHEET CSV LINK
# ======================================
SHEET_CSV = (
    "https://docs.google.com/spreadsheets/d/e/"
    "2PACX-1vTQhYVXu4mY4NjWqrm5k67oa-DH20vByHp0iwvEbqQQzmSmOhEWaxve3QIa_5o1tMWMhrCZkm11Ze8i/pub?output=csv"
)


# ======================================
# FIND COLUMN
# ======================================
def find_column(row, possible_names):

    for col in row.index:

        col_lower = str(col).strip().lower()

        for name in possible_names:

            if name in col_lower:

                return str(row[col]).strip()

    return ""


# ======================================
# ATS SCORE
# ======================================
def calculate_form_ats(candidate):

    score = 0

    qualification = str(
        candidate.get("degree", "")
    ).lower()

    experience = str(
        candidate.get("experience", "")
    ).lower()

    joining = str(
        candidate.get("joining", "")
    ).lower()

    location = str(
        candidate.get("location", "")
    ).lower()

    specialization = str(
        candidate.get("specialization", "")
    ).lower()

    # ==================================
    # DEGREE
    # ==================================
    if any(x in qualification for x in [
        "b.e",
        "be",
        "btech",
        "b.tech"
    ]):

        score += 30

    if "mca" in qualification:
        score += 25

    if "msc" in qualification:
        score += 20

    if "bsc" in qualification:
        score += 15

    # ==================================
    # SPECIALIZATION
    # ==================================
    tech_skills = [
        "computer science",
        "cse",
        "it",
        "information technology",
        "ai",
        "ml",
        "ece"
    ]

    for skill in tech_skills:

        if skill in specialization:

            score += 10
            break

    # ==================================
    # EXPERIENCE
    # ==================================
    if "fresher" in experience:

        score += 20

    elif "1" in experience:

        score += 30

    elif "2" in experience:

        score += 40

    elif "3" in experience:

        score += 50

    # ==================================
    # JOINING
    # ==================================
    if "immediate" in joining:

        score += 20

    # ==================================
    # LOCATION
    # ==================================
    if location:

        score += 10

    # ==================================
    # FINAL LIMIT
    # ==================================
    score = min(score, 100)

    return score


# ======================================
# MAIN FUNCTION
# ======================================
def get_google_form_responses():

    try:

        df = pd.read_csv(SHEET_CSV)

        candidates = []

        for _, row in df.iterrows():

            candidate = {

                # ==========================
                # BASIC
                # ==========================
                "name": find_column(
                    row,
                    [
                        "full name",
                        "name"
                    ]
                ),

                "email": find_column(
                    row,
                    [
                        "email"
                    ]
                ),

                "phone": find_column(
                    row,
                    [
                        "mobile",
                        "phone"
                    ]
                ),

                # ==========================
                # EDUCATION
                # ==========================
                "degree": find_column(
                    row,
                    [
                        "qualification",
                        "degree",
                        "highest qualification"
                    ]
                ),

                "specialization": find_column(
                    row,
                    [
                        "specialization",
                        "branch"
                    ]
                ),

                "college": find_column(
                    row,
                    [
                        "college",
                        "university"
                    ]
                ),

                "year": find_column(
                    row,
                    [
                        "year of passing",
                        "passing"
                    ]
                ),

                # ==========================
                # EXPERIENCE
                # ==========================
                "experience": find_column(
                    row,
                    [
                        "experience",
                        "position applying"
                    ]
                ),

                # ==========================
                # LOCATION
                # ==========================
                "location": find_column(
                    row,
                    [
                        "permanent location",
                        "current location",
                        "location"
                    ]
                ),

                # ==========================
                # JOINING
                # ==========================
                "joining": find_column(
                    row,
                    [
                        "joining"
                    ]
                ),

                # ==========================
                # GENDER
                # ==========================
                "gender": find_column(
                    row,
                    [
                        "gender"
                    ]
                ),

                # ==========================
                # DOB
                # ==========================
                "dob": find_column(
                    row,
                    [
                        "date of birth",
                        "dob"
                    ]
                )
            }

            # ==========================
            # ATS SCORE
            # ==========================
            candidate["ats_score"] = (
                calculate_form_ats(
                    candidate
                )
            )

            # ==========================
            # STATUS
            # ==========================
            if candidate["ats_score"] >= 75:

                candidate["status"] = "Selected"

            elif candidate["ats_score"] >= 50:

                candidate["status"] = "Review"

            else:

                candidate["status"] = "Rejected"

            candidates.append(candidate)

        # ==================================
        # SORT
        # ==================================
        candidates = sorted(
            candidates,
            key=lambda x: x["ats_score"],
            reverse=True
        )

        return candidates

    except Exception as e:

        print("GOOGLE SHEET ERROR:", e)

        return []