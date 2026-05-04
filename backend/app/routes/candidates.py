from fastapi import APIRouter

router = APIRouter()

candidates_db = []

@router.get("/candidates")
def get_candidates():
    return candidates_db

@router.post("/update")
def update_candidate(data: dict):
    for c in candidates_db:
        if c["name"] == data["name"]:
            c["status"] = data["status"]
    return {"message": "updated"}

@router.get("/final")
def get_final():
    return [c for c in candidates_db if c["status"] in ["selected", "ai-selected"]]