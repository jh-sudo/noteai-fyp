import os, shutil, subprocess, logging
from pathlib import Path
from typing import Dict
from faster_whisper import WhisperModel

_TRANSCRIBER = None

log = logging.getLogger("uvicorn.error")

def _get_transcriber():
    global _TRANSCRIBER
    if _TRANSCRIBER is None:
        _TRANSCRIBER = WhisperModel(
            "small", device="cpu", compute_type="int8"  # CPU-friendly
        )
    return _TRANSCRIBER

def _resolve_bin(name: str) -> str:
    v = os.environ.get(name.upper() + "_BIN")
    if v and os.path.exists(v):
        return v
    found = shutil.which(name)
    if found:
        return found
    for base in (
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet"),
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WindowsApps"),
    ):
        for root, _, files in os.walk(base):
            if f"{name}.exe" in files:
                return os.path.join(root, f"{name}.exe")
    return name

FFMPEG_BIN  = _resolve_bin("ffmpeg")
FFPROBE_BIN = _resolve_bin("ffprobe")

log.info(
    "Using ffmpeg='%s' (exists=%s), ffprobe='%s' (exists=%s)",
    FFMPEG_BIN, os.path.exists(FFMPEG_BIN), FFPROBE_BIN, os.path.exists(FFPROBE_BIN)
)

def ffprobe_duration_sec(path: str) -> float:
    src = str(Path(path))
    exe = str(Path(FFPROBE_BIN))
    cmd = [exe, "-v", "error", "-show_entries", "format=duration",
           "-of", "default=noprint_wrappers=1:nokey=1", src]
    log.info("ffprobe cmd: %r", cmd)
    try:
        out = subprocess.check_output(cmd, text=True).strip()
        return float(out) if out else 0.0
    except FileNotFoundError:
        out = subprocess.check_output(
            f'"{exe}" -v error -show_entries format=duration '
            f'-of default=noprint_wrappers=1:nokey=1 "{src}"',
            text=True, shell=True
        ).strip()
        return float(out) if out else 0.0

    
def extract_audio(src_path: str, out_wav: str) -> None:
    src = str(Path(src_path))
    dst = str(Path(out_wav))
    exe = str(Path(FFMPEG_BIN))

    if not os.path.exists(src):
        raise RuntimeError(f"Uploaded media file not found: {src}")

    cmd = [exe, "-y", "-i", src, "-ac", "1", "-ar", "16000", dst]
    log.info("ffmpeg cmd: %r", cmd)
    try:
        subprocess.run(cmd, check=True)
    except FileNotFoundError:
        subprocess.run(f'"{exe}" -y -i "{src}" -ac 1 -ar 16000 "{dst}"',
                       shell=True, check=True)


def transcribe_wav(wav_path: str, language: str = "en") -> Dict:
    """
    Faster-Whisper transcription. Returns dict with 'text' and 'segments'.
    """
    model = _get_transcriber()
    segments, info = model.transcribe(
        wav_path,
        language=language,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500),
        beam_size=1,
    )
    text = []
    seg_list = []
    for seg in segments:
        seg_list.append({
            "start": float(seg.start),
            "end": float(seg.end),
            "text": seg.text.strip()
        })
        text.append(seg.text.strip())
    return {"text": "\n".join(text).strip(), "segments": seg_list}
