# NoteAI Assistant

An AI-powered summarisation, quiz generation, and flashcard tool for study materials (PDFs/videos).

---

## Features
- Upload PDFs or videos
- Generate concise summaries (DistilBART)
- Auto-generate quizzes (T5 QG + KeyBERT distractors)
- Flashcards for spaced repetition
- History of uploaded files (shows original filename)

---

## Tech Stack
- **Backend:** FastAPI, SQLite
- **Frontend:** React (Vite + Tailwind)
- **Models:** DistilBART (summarisation), T5-base-QG-HL (quiz), KeyBERT (keywords)

---

## Setup

### Frontend and Backend
```bash
cd frontend
npm install
npm run dev

cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000


