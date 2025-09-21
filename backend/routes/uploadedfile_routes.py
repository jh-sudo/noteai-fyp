from fastapi import APIRouter
import sqlite3

router = APIRouter()

DB_NAME = "noteai.db"

@router.get("/uploaded-files")
def get_uploaded_files():
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        c.execute("SELECT id, filename, original_filename, upload_time FROM uploaded_files ORDER BY upload_time DESC")
        rows = c.fetchall()
        conn.close()

        return [
            {"id": row[0], "filename": row[1], "original_filename": row[2], "upload_time": row[3]}
            for row in rows
        ]

    except Exception as e:
        return {"error": str(e)}
