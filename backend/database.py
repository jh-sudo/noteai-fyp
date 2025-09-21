import sqlite3

DB_NAME = "noteai.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    
    # uploaded files
    c.execute('''
    CREATE TABLE IF NOT EXISTS uploaded_files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT,
        summary TEXT,
        upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    # quiz
    c.execute('''
    CREATE TABLE IF NOT EXISTS quiz_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(file_id) REFERENCES uploaded_files(id)
    )
    ''')

    # user answers
    c.execute('''
    CREATE TABLE IF NOT EXISTS quiz_answers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quiz_id INTEGER,
        question TEXT,
        user_answer TEXT,
        correct_answer TEXT,
        is_correct BOOLEAN,
        FOREIGN KEY(quiz_id) REFERENCES quiz_sessions(id)
    )
    ''')

    conn.commit()
    conn.close()

def save_uploaded_file(filename: str, summary: str):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        INSERT INTO uploaded_files (filename, summary)
        VALUES (?, ?)
    ''', (filename, summary))
    conn.commit()
    conn.close()

def get_summary_by_file_id(file_id: int):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT summary FROM uploaded_files WHERE id = ?", (file_id,))
    row = c.fetchone()
    conn.close()
    if row:
        return row[0]
    return None
