from fastapi import APIRouter, HTTPException
from database import get_summary_by_file_id

router = APIRouter()

@router.get("/get-summary/{file_id}")
def get_summary(file_id: int):
    summary = get_summary_by_file_id(file_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found.")
    return {"summary": summary}
