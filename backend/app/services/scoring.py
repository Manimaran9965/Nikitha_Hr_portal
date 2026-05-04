def calculate_score(resume_text, jd_skills):
    if not jd_skills:
        return 0

    resume_text = resume_text.lower()
    score = 0

    for skill in jd_skills:
        if skill in resume_text:
            score += 1

    return int((score / len(jd_skills)) * 100)