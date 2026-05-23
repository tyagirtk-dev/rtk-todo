"""
database.py - Database Setup and Operations
This module handles all SQLite database operations.
Separating database logic makes the code cleaner and easier to maintain.
"""

import sqlite3
import os
from datetime import datetime

# Database file path - stored in 'data' folder
DB_DIR = 'data'
DB_PATH = os.path.join(DB_DIR, 'notes.db')

def init_db():
    """
    Initialize the database.
    Creates the data directory and notes table if they don't exist.
    This is called when the app starts.
    """
    # Create data directory if it doesn't exist
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR)
    
    # Connect to database (creates file if not exists)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create notes table
    # Using TEXT for dates because SQLite doesn't have a datetime type
    # INTEGER for boolean (0 = false, 1 = true)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL DEFAULT '',
            color TEXT NOT NULL DEFAULT '#2d2d2d',
            pinned INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    ''')
    
    conn.commit()
    conn.close()
    print("✓ Database initialized successfully")

def get_all_notes(search_query=''):
    """
    Retrieve all notes from database.
    
    Args:
        search_query: Optional search term to filter notes
    
    Returns:
        List of note dictionaries
    
    How it works:
        1. Connects to database
        2. Executes SELECT query (with optional WHERE for search)
        3. Pinned notes appear first (ORDER BY pinned DESC)
        4. Then sorted by updated_at (newest first)
        5. Converts each row to a dictionary for easy JSON conversion
    """
    conn = sqlite3.connect(DB_PATH)
    # This tells SQLite to return rows as dictionaries instead of tuples
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    if search_query:
        # Search in both title and content
        # LIKE is case-insensitive for English letters in SQLite
        cursor.execute('''
            SELECT * FROM notes 
            WHERE title LIKE ? OR content LIKE ?
            ORDER BY pinned DESC, updated_at DESC
        ''', (f'%{search_query}%', f'%{search_query}%'))
    else:
        cursor.execute('''
            SELECT * FROM notes 
            ORDER BY pinned DESC, updated_at DESC
        ''')
    
    # Convert rows to list of dictionaries
    notes = [dict(row) for row in cursor.fetchall()]
    
    conn.close()
    return notes

def get_note_by_id(note_id):
    """
    Retrieve a single note by its ID.
    
    Args:
        note_id: The ID of the note to retrieve
    
    Returns:
        Note dictionary or None if not found
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM notes WHERE id = ?', (note_id,))
    row = cursor.fetchone()
    
    conn.close()
    
    if row:
        return dict(row)
    return None

def create_note(title, content, color='#2d2d2d'):
    """
    Create a new note in the database.
    
    Args:
        title: Note title (required)
        content: Note content (can be empty)
        color: Note card color (hex code, default dark gray)
    
    Returns:
        The newly created note as a dictionary
    
    Important:
        - Always use parameterized queries (?) to prevent SQL injection
        - Timestamps are set on creation
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO notes (title, content, color, pinned, created_at, updated_at)
        VALUES (?, ?, ?, 0, ?, ?)
    ''', (title, content, color, now, now))
    
    conn.commit()
    
    # Get the newly created note
    new_id = cursor.lastrowid
    note = get_note_by_id(new_id)
    
    conn.close()
    return note

def update_note(note_id, title=None, content=None, color=None, pinned=None):
    """
    Update an existing note.
    Only updates fields that are provided (not None).
    
    Args:
        note_id: ID of note to update
        title: New title (optional)
        content: New content (optional)
        color: New color (optional)
        pinned: Pin status (optional, 0 or 1)
    
    Returns:
        Updated note dictionary or None if not found
    
    Dynamic query building:
        We build the SQL query dynamically based on what fields are provided.
        This is efficient and flexible.
    """
    # First check if note exists
    if not get_note_by_id(note_id):
        return None
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Build update query dynamically
    update_fields = []
    values = []
    
    if title is not None:
        update_fields.append('title = ?')
        values.append(title)
    
    if content is not None:
        update_fields.append('content = ?')
        values.append(content)
    
    if color is not None:
        update_fields.append('color = ?')
        values.append(color)
    
    if pinned is not None:
        update_fields.append('pinned = ?')
        values.append(pinned)
    
    # Always update the timestamp
    update_fields.append('updated_at = ?')
    values.append(datetime.now().isoformat())
    
    # Add note_id to values list
    values.append(note_id)
    
    if update_fields:
        query = f"UPDATE notes SET {', '.join(update_fields)} WHERE id = ?"
        cursor.execute(query, values)
        conn.commit()
    
    conn.close()
    
    # Return updated note
    return get_note_by_id(note_id)

def delete_note(note_id):
    """
    Delete a note from the database.
    
    Args:
        note_id: ID of note to delete
    
    Returns:
        True if deleted, False if note not found
    """
    if not get_note_by_id(note_id):
        return False
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute('DELETE FROM notes WHERE id = ?', (note_id,))
    conn.commit()
    conn.close()
    
    return True

def toggle_pin(note_id):
    """
    Toggle the pinned status of a note.
    If pinned, unpin it. If unpinned, pin it.
    
    Args:
        note_id: ID of note to toggle
    
    Returns:
        Updated note or None if not found
    """
    note = get_note_by_id(note_id)
    if not note:
        return None
    
    # Toggle: 1 becomes 0, 0 becomes 1
    new_pin_status = 0 if note['pinned'] else 1
    
    return update_note(note_id, pinned=new_pin_status)
