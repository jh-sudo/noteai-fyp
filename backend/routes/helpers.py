import sqlite3
from database import DB_NAME

def _column_names(conn, table):
    cur = conn.cursor()
    cur.execute(f"PRAGMA table_info({table})")
    return {row[1] for row in cur.fetchall()}

def _add_column_if_missing(conn, table, col_def):
    name = col_def.split()[0]
    if name not in _column_names(conn, table):
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {col_def}")

def ensure_db():
    conn = sqlite3.connect(DB_NAME)
    cur = conn.cursor()
    cur.execute('''
    CREATE TABLE IF NOT EXISTS uploaded_files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT,
        original_filename TEXT,
        media_type TEXT,
        content_type TEXT,
        size_bytes INTEGER,
        summary TEXT,
        transcript TEXT,
        duration_sec REAL,
        status TEXT,
        error_message TEXT,
        upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')
    conn.commit()

    _add_column_if_missing(conn, "uploaded_files", "original_filename TEXT")
    _add_column_if_missing(conn, "uploaded_files", "media_type TEXT")
    _add_column_if_missing(conn, "uploaded_files", "content_type TEXT")
    _add_column_if_missing(conn, "uploaded_files", "size_bytes INTEGER")
    _add_column_if_missing(conn, "uploaded_files", "summary TEXT")
    _add_column_if_missing(conn, "uploaded_files", "transcript TEXT")
    _add_column_if_missing(conn, "uploaded_files", "duration_sec REAL")
    _add_column_if_missing(conn, "uploaded_files", "status TEXT")
    _add_column_if_missing(conn, "uploaded_files", "error_message TEXT")
    conn.commit()
    conn.close()

def get_db():
    return sqlite3.connect(DB_NAME)

def row_to_dict(cursor, row):
    return {d[0]: row[i] for i, d in enumerate(cursor.description)}
