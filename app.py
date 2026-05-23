"""
app.py - Main Flask Application
This is the entry point of the backend server.
It handles HTTP requests, serves web pages, and connects to the database.
"""

from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import database as db
import re
import html

# Create Flask application
app = Flask(__name__)

# Enable CORS (Cross-Origin Resource Sharing)
# This allows the frontend to make requests to the backend
# Important when frontend and backend are on different ports
CORS(app)

# Initialize database when app starts
# This creates the database file and table if they don't exist
db.init_db()

def validate_note_input(title, content):
    """
    Validate note input to prevent malicious data.
    
    Args:
        title: Note title from user
        content: Note content from user
    
    Returns:
        tuple: (is_valid, sanitized_title, sanitized_content, error_message)
    
    Security measures:
        1. Strip whitespace from ends
        2. Check maximum lengths
        3. Sanitize HTML to prevent XSS attacks
        4. Validate required fields
    """
    # Remove leading/trailing whitespace
    if title:
        title = title.strip()
    if content:
        content = content.strip()
    
    # Check if title is empty (required field)
    if not title:
        return False, title, content, "Title is required"
    
    # Check maximum lengths (prevent database overflow)
    if len(title) > 200:
        return False, title, content, "Title must be 200 characters or less"
    
    if len(content) > 10000:
        return False, title, content, "Content must be 10,000 characters or less"
    
    # Sanitize HTML to prevent XSS
    # html.escape converts < to &lt; and > to &gt; etc.
    sanitized_title = html.escape(title)
    sanitized_content = html.escape(content)
    
    return True, sanitized_title, sanitized_content, None

def validate_color(color):
    """
    Validate color hex code.
    
    Args:
        color: Color string from user
    
    Returns:
        str: Validated color or default color
    """
    # Valid hex color pattern (# followed by 6 hex characters)
    hex_pattern = re.compile(r'^#[0-9a-fA-F]{6}$')
    
    if color and hex_pattern.match(color):
        return color
    
    # Return default color if invalid
    return '#2d2d2d'

# ============================================
# ROUTES
# ============================================

@app.route('/')
def index():
    """
    Home page route.
    Serves the main HTML page with the notes app interface.
    
    URL: /
    Method: GET
    Returns: HTML page
    """
    return render_template('index.html')

@app.route('/api/notes', methods=['GET'])
def get_notes():
    """
    API endpoint: Get all notes (with optional search).
    
    URL: /api/notes?search=keyword
    Method: GET
    Query Parameters:
        search (optional): Search term to filter notes
    
    Returns:
        JSON array of note objects
    
    Example response:
        {
            "notes": [
                {
                    "id": 1,
                    "title": "Shopping List",
                    "content": "Milk, Bread, Eggs",
                    "color": "#ff6b6b",
                    "pinned": 1,
                    "created_at": "2024-01-15T10:30:00",
                    "updated_at": "2024-01-15T10:30:00"
                }
            ]
        }
    """
    # Get search query from URL parameters
    search_query = request.args.get('search', '')
    
    # Get notes from database
    notes = db.get_all_notes(search_query)
    
    return jsonify({'notes': notes})

@app.route('/api/notes', methods=['POST'])
def create_note():
    """
    API endpoint: Create a new note.
    
    URL: /api/notes
    Method: POST
    Body (JSON):
        {
            "title": "Note title",
            "content": "Note content",
            "color": "#ff6b6b"
        }
    
    Returns:
        JSON with created note or error message
    
    Example success response:
        {
            "success": true,
            "note": { ... }
        }
    
    Example error response:
        {
            "success": false,
            "error": "Title is required"
        }
    """
    # Get JSON data from request body
    data = request.get_json()
    
    # Extract fields (use .get() to provide defaults)
    title = data.get('title', '')
    content = data.get('content', '')
    color = data.get('color', '#2d2d2d')
    
    # Validate input
    is_valid, title, content, error = validate_note_input(title, content)
    
    if not is_valid:
        return jsonify({
            'success': False,
            'error': error
        }), 400  # 400 = Bad Request
    
    # Validate color
    color = validate_color(color)
    
    # Create note in database
    note = db.create_note(title, content, color)
    
    return jsonify({
        'success': True,
        'note': note
    }), 201  # 201 = Created

@app.route('/api/notes/<int:note_id>', methods=['PUT'])
def update_note(note_id):
    """
    API endpoint: Update an existing note.
    
    URL: /api/notes/1 (where 1 is the note ID)
    Method: PUT
    Body (JSON):
        {
            "title": "Updated title",
            "content": "Updated content",
            "color": "#4ecdc4"
        }
    
    Returns:
        JSON with updated note or error message
    """
    # Check if note exists
    existing_note = db.get_note_by_id(note_id)
    if not existing_note:
        return jsonify({
            'success': False,
            'error': 'Note not found'
        }), 404  # 404 = Not Found
    
    # Get JSON data
    data = request.get_json()
    
    # Extract fields (None if not provided)
    title = data.get('title')
    content = data.get('content')
    color = data.get('color')
    
    # Validate if title is being updated
    if title is not None:
        is_valid, title, content_dummy, error = validate_note_input(title, '')
        if not is_valid:
            return jsonify({
                'success': False,
                'error': error
            }), 400
    
    # Validate content if being updated
    if content is not None:
        content = content.strip()
        if len(content) > 10000:
            return jsonify({
                'success': False,
                'error': 'Content must be 10,000 characters or less'
            }), 400
    
    # Validate color if being updated
    if color is not None:
        color = validate_color(color)
    
    # Update note in database
    updated_note = db.update_note(
        note_id,
        title=title,
        content=content,
        color=color
    )
    
    return jsonify({
        'success': True,
        'note': updated_note
    })

@app.route('/api/notes/<int:note_id>', methods=['DELETE'])
def delete_note(note_id):
    """
    API endpoint: Delete a note.
    
    URL: /api/notes/1 (where 1 is the note ID)
    Method: DELETE
    
    Returns:
        JSON with success message or error
    """
    # Attempt to delete
    success = db.delete_note(note_id)
    
    if not success:
        return jsonify({
            'success': False,
            'error': 'Note not found'
        }), 404
    
    return jsonify({
        'success': True,
        'message': 'Note deleted successfully'
    })

@app.route('/api/notes/<int:note_id>/pin', methods=['POST'])
def pin_note(note_id):
    """
    API endpoint: Toggle pin status of a note.
    
    URL: /api/notes/1/pin
    Method: POST
    
    Returns:
        JSON with updated note
    """
    updated_note = db.toggle_pin(note_id)
    
    if not updated_note:
        return jsonify({
            'success': False,
            'error': 'Note not found'
        }), 404
    
    return jsonify({
        'success': True,
        'note': updated_note
    })

# Error handlers for common HTTP errors
@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({
        'success': False,
        'error': 'Resource not found'
    }), 404

@app.errorhandler(500)
def server_error(error):
    """Handle 500 errors"""
    return jsonify({
        'success': False,
        'error': 'Internal server error'
    }), 500

# Run the application
if __name__ == '__main__':
    print("=" * 50)
    print("  MindVault - Personal Notes Manager")
    print("  Running on http://localhost:5000")
    print("  Open this URL in your browser")
    print("=" * 50)
    
    # debug=True enables auto-reload when code changes
    # host='0.0.0.0' makes it accessible from other devices on the network
    app.run(debug=True, host='0.0.0.0', port=5000)
