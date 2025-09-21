from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks, Query
from typing import Dict, Any
import os, uuid, shutil, math
from datetime import datetime

from models.summarization import extract_text_from_pdf, summarize_text
from models.quiz_generation import generate_questions_from_summary
from .helpers import ensure_db, get_db
from models.flashcards import generate_flashcards
from services.video_pipeline import transcribe_then_analyze
from services.transcription_service import ffprobe_duration_sec

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
PDF_EXTS = {".pdf"}
VIDEO_MIMES_PREFIX = "video/"

def _clamp(x, lo, hi): return max(lo, min(hi, x)) # for quiz

router = APIRouter(prefix="/api/documents", tags=["documents"])

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)) -> Dict[str, Any]:
    ensure_db()
    filename = f"{uuid.uuid4().hex}_{file.filename}"
    disk_path = os.path.join(UPLOAD_DIR, filename)

    with open(disk_path, "wb") as out:
        shutil.copyfileobj(file.file, out)

    media_type = "video" if (file.content_type or "").startswith("video/") else "pdf"
    size_bytes = os.path.getsize(disk_path)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO uploaded_files (filename, original_filename, media_type, content_type, size_bytes, status, upload_time)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (filename, file.filename, media_type, file.content_type or "", int(size_bytes), "uploaded", datetime.now()))
    doc_id = cur.lastrowid
    conn.commit()
    conn.close()

    return {"documentId": doc_id, "filename": filename, "original_filename": file.filename, "media_type": media_type}


@router.post("/process/{document_id}")
async def process_document(document_id: int, bg: BackgroundTasks) -> Dict[str, Any]:
    ensure_db()
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT filename, media_type FROM uploaded_files WHERE id = ?", (document_id,))
    row = cur.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    filename, media_type = row
    disk_path = os.path.join(UPLOAD_DIR, filename)

    conn = get_db(); cur = conn.cursor()
    cur.execute("UPDATE uploaded_files SET status = ? WHERE id = ?", ("processing" if media_type == "pdf" else "extracting", document_id))
    conn.commit(); conn.close()

    if media_type == "video":
        bg.add_task(transcribe_then_analyze, document_id, disk_path)
    else:
        try:
            text = extract_text_from_pdf(disk_path)
            summary = summarize_text(text)
            conn = get_db(); cur = conn.cursor()
            cur.execute("UPDATE uploaded_files SET summary = ?, status = ? WHERE id = ?", (summary, "completed", document_id))
            conn.commit(); conn.close()
        except Exception as e:
            conn = get_db(); cur = conn.cursor()
            cur.execute("UPDATE uploaded_files SET status = ?, error_message = ? WHERE id = ?", ("failed", str(e), document_id))
            conn.commit(); conn.close()
            raise HTTPException(status_code=500, detail=f"Processing failed: {e}")

    return {"status": "accepted"}


@router.get("/status/{document_id}")
async def get_status(document_id: int) -> Dict[str, Any]:
    ensure_db()
    conn = get_db()
    cur = conn.cursor()
    cur.execute("""
        SELECT status, error_message, media_type, duration_sec
        FROM uploaded_files WHERE id = ?
    """, (document_id,))
    row = cur.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Not found")
    status, error_message, media_type, duration_sec = row
    return {
        "status": status,
        "step": status,
        "media_type": media_type,
        "duration_sec": duration_sec,
        "error": error_message or ""
    }


@router.get("/summary/{document_id}")
async def get_summary(document_id: int) -> Dict[str, Any]:
    ensure_db()
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT summary FROM uploaded_files WHERE id = ?", (document_id,))
    row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Summary not found")
    return {"summary": row[0]}

@router.get("/quiz/{document_id}")
async def get_quiz(document_id: int, n: int = Query(None, ge=1, le=50)) -> Dict[str, Any]:
    ensure_db()
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT summary, duration_sec FROM uploaded_files WHERE id = ?", (document_id,))
    row = cur.fetchone()
    if not row or not row[0]:
        raise HTTPException(status_code=404, detail="No summary available to generate quiz")
    summary, duration_sec = row[0], row[1]
    conn.close()

    if n is None:
        if duration_sec and duration_sec > 0:
            n = _clamp(int(math.ceil(duration_sec / 72)), 3, 20)
        else:
            n = 6

    quiz = generate_questions_from_summary(summary, num_questions=n)
    return {"quiz": quiz}

@router.get("/flashcards/{document_id}")
async def get_flashcards(document_id: int) -> Dict[str, Any]:
    ensure_db()
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT summary FROM uploaded_files WHERE id = ?", (document_id,))
    row = cur.fetchone()
    if not row or not row[0]:
        raise HTTPException(status_code=404, detail="No summary available to generate flashcards")
    cards = generate_flashcards(row[0])
    return {"flashcards": cards}
