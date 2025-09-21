import os
import sqlite3
import logging
from pathlib import Path
from typing import Optional

from services.transcription_service import (
    ffprobe_duration_sec,
    extract_audio,
    transcribe_wav,
)
from routes.helpers import get_db
from models.summarization import summarize_text

log = logging.getLogger("uvicorn.error")

UPLOAD_DIR = "uploads"
AUDIO_DIR = os.path.join(UPLOAD_DIR, "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

MAX_DURATION_SEC = 10 * 60  # 10 minutes


def _set_status(
    cur: sqlite3.Cursor,
    doc_id: int,
    status: str,
    *,
    error: Optional[str] = None,
    duration: Optional[float] = None,
    stage: Optional[str] = None,
) -> None:
    """
    Update the main status (+ optional duration and an optional processing stage).
    If your DB doesn't have a `processing_stage` column, the update will be skipped.
    """
    cur.execute(
        "UPDATE uploaded_files SET status = ?, error_message = ? WHERE id = ?",
        (status, error, doc_id),
    )
    if duration is not None:
        cur.execute(
            "UPDATE uploaded_files SET duration_sec = ? WHERE id = ?",
            (duration, doc_id),
        )
    if stage is not None:
        try:
            cur.execute(
                "UPDATE uploaded_files SET processing_stage = ? WHERE id = ?",
                (stage, doc_id),
            )
        except sqlite3.OperationalError:
            pass


def transcribe_then_analyze(doc_id: int, media_path: str) -> None:
    """
    Video pipeline:
      1) Set status to 'processing'
      2) Duration check
      3) ffmpeg -> mono 16kHz wav
      4) Faster-Whisper transcription
      5) Save transcript; summarize text
      6) Mark 'completed' (or 'failed' on error)
    """
    src = str(Path(media_path))
    conn = get_db()
    cur = conn.cursor()

    try:
        if not os.path.exists(src):
            raise FileNotFoundError(f"Uploaded media file not found: {src}")

        _set_status(cur, doc_id, "processing", stage="checking-duration")
        conn.commit()

        duration = ffprobe_duration_sec(src)
        log.info("Video[%s] duration: %.3f sec (%.2f min)", doc_id, duration, duration / 60.0)
        _set_status(cur, doc_id, "processing", duration=duration, stage="checking-duration")
        conn.commit()

        if duration <= 0 or duration > MAX_DURATION_SEC:
            raise ValueError(
                f"Video duration {duration:.1f}s outside allowed range (<= {MAX_DURATION_SEC}s)."
            )
        _set_status(cur, doc_id, "processing", stage="extracting-audio")
        conn.commit()

        wav_path = os.path.join(AUDIO_DIR, f"{doc_id}.wav")
        extract_audio(src, wav_path)

        _set_status(cur, doc_id, "processing", stage="transcribing")
        conn.commit()

        asr = transcribe_wav(wav_path, language="en")
        transcript = (asr.get("text") or "").strip()
        if not transcript:
            raise ValueError("Empty transcript from ASR")

        cur.execute(
            "UPDATE uploaded_files SET transcript = ? WHERE id = ?",
            (transcript, doc_id),
        )
        conn.commit()

        _set_status(cur, doc_id, "processing", stage="summarizing")
        conn.commit()

        try:
            summary = summarize_text(transcript) or ""
        except Exception as summarization_err:
            log.exception("Video[%s] summarization failed: %s", doc_id, summarization_err)
            summary = ""

        cur.execute(
            "UPDATE uploaded_files SET summary = ? WHERE id = ?",
            (summary, doc_id),
        )
        conn.commit()

        _set_status(cur, doc_id, "completed", stage="done")
        conn.commit()
        log.info("Video[%s] pipeline completed", doc_id)

    except Exception as e:
        log.exception("Video[%s] pipeline failed: %s", doc_id, e)
        _set_status(cur, doc_id, "failed", error=str(e), stage="error")
        conn.commit()
    finally:
        conn.close()
