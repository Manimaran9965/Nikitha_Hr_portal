from fastapi import APIRouter, HTTPException
from app.database.db import get_connection

router = APIRouter()


# ================= GET HISTORY =================
@router.get("/history")
def get_history():
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                id,                 -- ✅ IMPORTANT FIX
                name,
                job_role,
                job_type,
                salary,
                joining_date
            FROM candidate_history
            ORDER BY id DESC
        """)

        data = cursor.fetchall()

        cursor.close()
        conn.close()

        return {"candidates": data}

    except Exception as e:
        print("GET HISTORY ERROR:", e)
        raise HTTPException(status_code=500, detail="Failed to fetch history")


# ================= UPDATE HISTORY =================
@router.put("/history/{id}")
def update_history(id: int, data: dict):
    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            UPDATE candidate_history
            SET job_role = %s,
                job_type = %s,
                salary = %s,
                joining_date = %s
            WHERE id = %s
        """, (
            data.get("job_role"),
            data.get("job_type"),
            data.get("salary"),
            data.get("joining_date"),
            id
        ))

        conn.commit()
        cursor.close()
        conn.close()

        return {"message": "Updated successfully"}

    except Exception as e:
        print("UPDATE ERROR:", e)
        raise HTTPException(500, "Update failed")
    

@router.delete("/history/{id}")
def delete_history(id: int):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("DELETE FROM candidate_history WHERE id=%s", (id,))
    conn.commit()

    cursor.close()
    conn.close()

    return {"message": "Deleted"}