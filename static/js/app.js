/**
 * ============================================
 * MindVault - JavaScript Application
 * Handles all frontend logic, API calls, and UI updates
 * ============================================
 */

// State object to track current application state
// This is like the app's short-term memory
const state = {
    notes: [],           // All notes currently displayed
    editingNoteId: null, // ID of note being edited (null if creating new)
    selectedColor: '#2d2d2d', // Currently selected color for new/editing note
    noteToDelete: null,  // ID of note pending deletion
    searchTimeout: null  // Timer for debounced search
};

// ============================================
// DOM ELEMENT REFERENCES
// Cache all DOM elements we'll need to access
// This is more efficient than querying each time
// ============================================
const dom = {
    notesGrid: document.getElementById('notesGrid'),
    emptyState: document.getElementById('emptyState'),
    loadingSpinner: document.getElementById('loadingSpinner'),
    searchInput: document.getElementById('searchInput'),
    clearSearch: document.getElementById('clearSearch'),
    noteCount: document.getElementById('noteCount'),
    searchStatus: document.getElementById('searchStatus'),
    
    // Modal elements
    noteModal: document.getElementById('noteModal'),
    modalTitle: document.getElementById('modalTitle'),
    noteTitle: document.getElementById('noteTitle'),
    noteContent: document.getElementById('noteContent'),
    titleCount: document.getElementById('titleCount'),
    contentCount: document.getElementById('contentCount'),
    deleteNoteBtn: document.getElementById('deleteNoteBtn'),
    saveNoteBtn: document.getElementById('saveNoteBtn'),
    closeModal: document.getElementById('closeModal'),
    
    // Confirm dialog
    confirmDialog: document.getElementById('confirmDialog'),
    cancelDelete: document.getElementById('cancelDelete'),
    confirmDelete: document.getElementById('confirmDelete'),
    
    // Other
    fabAddNote: document.getElementById('fabAddNote'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage')
};

// ============================================
// API FUNCTIONS
// These functions communicate with our Flask backend
// ============================================

/**
 * Base URL for API calls
 * When running locally, this is the Flask server address
 */
const API_BASE = 'http://localhost:5000/api';

/**
 * Fetch all notes from the server
 * @param {string} searchQuery - Optional search term
 * @returns {Promise<Array>} Array of note objects
 */
async function fetchNotes(searchQuery = '') {
    try {
        // Build URL with optional search parameter
        let url = `${API_BASE}/notes`;
        if (searchQuery) {
            url += `?search=${encodeURIComponent(searchQuery)}`;
        }
        
        // Make GET request
        const response = await fetch(url);
        
        // Check if request was successful
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Parse JSON response
        const data = await response.json();
        return data.notes;
        
    } catch (error) {
        console.error('Error fetching notes:', error);
        showToast('Failed to load notes', 'error');
        return [];
    }
}

/**
 * Create a new note
 * @param {Object} noteData - {title, content, color}
 * @returns {Promise<Object|null>} Created note or null
 */
async function createNote(noteData) {
    try {
        const response = await fetch(`${API_BASE}/notes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(noteData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to create note');
        }
        
        return data.note;
        
    } catch (error) {
        console.error('Error creating note:', error);
        showToast(error.message || 'Failed to create note', 'error');
        return null;
    }
}

/**
 * Update an existing note
 * @param {number} noteId - ID of note to update
 * @param {Object} noteData - Fields to update
 * @returns {Promise<Object|null>} Updated note or null
 */
async function updateNote(noteId, noteData) {
    try {
        const response = await fetch(`${API_BASE}/notes/${noteId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(noteData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to update note');
        }
        
        return data.note;
        
    } catch (error) {
        console.error('Error updating note:', error);
        showToast(error.message || 'Failed to update note', 'error');
        return null;
    }
}

/**
 * Delete a note
 * @param {number} noteId - ID of note to delete
 * @returns {Promise<boolean>} Success status
 */
async function deleteNote(noteId) {
    try {
        const response = await fetch(`${API_BASE}/notes/${noteId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to delete note');
        }
        
        return true;
        
    } catch (error) {
        console.error('Error deleting note:', error);
        showToast('Failed to delete note', 'error');
        return false;
    }
}

/**
 * Toggle pin status of a note
 * @param {number} noteId - ID of note to toggle
 * @returns {Promise<Object|null>} Updated note or null
 */
async function togglePin(noteId) {
    try {
        const response = await fetch(`${API_BASE}/notes/${noteId}/pin`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to toggle pin');
        }
        
        return data.note;
        
    } catch (error) {
        console.error('Error toggling pin:', error);
        showToast('Failed to update pin status', 'error');
        return null;
    }
}

// ============================================
// UI RENDERING FUNCTIONS
// These functions update what the user sees
// ============================================

/**
 * Format date string to human-readable format
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    // If less than 1 minute ago
    if (diff < 60000) return 'Just now';
    // If less than 1 hour ago
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    // If less than 1 day ago
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    // If less than 7 days ago
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
    
    // Otherwise show full date
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}

/**
 * Create a note card HTML element
 * @param {Object} note - Note data object
 * @returns {HTMLElement} Note card element
 */
function createNoteCard(note) {
    // Create card container
    const card = document.createElement('div');
    card.className = 'note-card';
    card.style.borderLeft = `4px solid ${note.color}`;
    card.dataset.noteId = note.id;
    
    // Build card HTML
    card.innerHTML = `
        ${note.pinned ? '<div class="pin-badge"><i class="fas fa-thumbtack"></i></div>' : ''}
        <h3 class="note-title">${escapeHtml(note.title)}</h3>
        <p class="note-preview">${escapeHtml(note.content) || '<em style="color: #6c6c80;">No content</em>'}</p>
        <div class="note-footer">
            <span class="note-date">
                <i class="far fa-clock"></i>
                ${formatDate(note.updated_at)}
            </span>
            <div class="note-actions">
                <button class="note-action-btn pin-btn" title="${note.pinned ? 'Unpin' : 'Pin'} note">
                    <i class="fas fa-thumbtack"></i>
                </button>
                <button class="note-action-btn delete-btn" title="Delete note">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
    
    // Add event listeners
    
    // Click on card to edit (but not on action buttons)
    card.addEventListener('click', (e) => {
        // Don't open modal if clicking action buttons
        if (!e.target.closest('.note-action-btn')) {
            openEditModal(note);
        }
    });
    
    // Pin button
    const pinBtn = card.querySelector('.pin-btn');
    pinBtn.addEventListener('click', async (e) => {
        e.stopPropagation(); // Prevent card click
        const updatedNote = await togglePin(note.id);
        if (updatedNote) {
            showToast(updatedNote.pinned ? 'Note pinned' : 'Note unpinned');
            loadNotes();
        }
    });
    
    // Delete button
    const deleteBtn = card.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent card click
        state.noteToDelete = note.id;
        showConfirmDialog();
    });
    
    return card;
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Load and display all notes
 */
async function loadNotes() {
    // Show loading state
    dom.loadingSpinner.style.display = 'block';
    dom.notesGrid.style.display = 'none';
    
    // Get search query
    const searchQuery = dom.searchInput.value.trim();
    
    // Fetch notes
    state.notes = await fetchNotes(searchQuery);
    
    // Clear current grid (keep empty state element)
    const existingCards = dom.notesGrid.querySelectorAll('.note-card');
    existingCards.forEach(card => card.remove());
    
    // Update stats
    updateStats();
    
    // Hide loading, show grid
    dom.loadingSpinner.style.display = 'none';
    dom.notesGrid.style.display = 'grid';
    
    if (state.notes.length === 0) {
        // Show empty state
        dom.emptyState.style.display = 'block';
    } else {
        // Hide empty state
        dom.emptyState.style.display = 'none';
        
        // Add note cards
        state.notes.forEach(note => {
            const card = createNoteCard(note);
            dom.notesGrid.appendChild(card);
        });
    }
}

/**
 * Update stats bar
 */
function updateStats() {
    const count = state.notes.length;
    dom.noteCount.textContent = `${count} note${count !== 1 ? 's' : ''}`;
    
    const searchQuery = dom.searchInput.value.trim();
    if (searchQuery) {
        dom.searchStatus.textContent = `Searching: "${searchQuery}"`;
    } else {
        dom.searchStatus.textContent = '';
    }
}

// ============================================
// MODAL FUNCTIONS
// ============================================

/**
 * Open modal for creating a new note
 */
function openCreateModal() {
    state.editingNoteId = null;
    state.selectedColor = '#2d2d2d';
    
    dom.modalTitle.textContent = 'New Note';
    dom.noteTitle.value = '';
    dom.noteContent.value = '';
    dom.deleteNoteBtn.style.display = 'none';
    
    // Reset character counters
    updateCharCounters();
    
    // Reset color selection
    document.querySelectorAll('.color-option').forEach(btn => {
        btn.classList.remove('selected');
        if (btn.dataset.color === state.selectedColor) {
            btn.classList.add('selected');
        }
    });
    
    dom.noteModal.classList.add('active');
    dom.noteTitle.focus();
}

/**
 * Open modal for editing an existing note
 * @param {Object} note - Note to edit
 */
function openEditModal(note) {
    state.editingNoteId = note.id;
    state.selectedColor = note.color;
    
    dom.modalTitle.textContent = 'Edit Note';
    dom.noteTitle.value = note.title;
    dom.noteContent.value = note.content;
    dom.deleteNoteBtn.style.display = 'inline-flex';
    
    // Update character counters
    updateCharCounters();
    
    // Update color selection
    document.querySelectorAll('.color-option').forEach(btn => {
        btn.classList.remove('selected');
        if (btn.dataset.color === note.color) {
            btn.classList.add('selected');
        }
    });
    
    dom.noteModal.classList.add('active');
}

/**
 * Close the note modal
 */
function closeNoteModal() {
    dom.noteModal.classList.remove('active');
    state.editingNoteId = null;
}

/**
 * Show confirmation dialog for deletion
 */
function showConfirmDialog() {
    dom.confirmDialog.classList.add('active');
}

/**
 * Hide confirmation dialog
 */
function hideConfirmDialog() {
    dom.confirmDialog.classList.remove('active');
    state.noteToDelete = null;
}

// ============================================
// TOAST NOTIFICATION
// ============================================

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - 'success' or 'error'
 */
function showToast(message, type = 'success') {
    dom.toastMessage.textContent = message;
    dom.toast.className = 'toast';
    
    if (type === 'error') {
        dom.toast.classList.add('error');
    }
    
    // Show toast
    setTimeout(() => dom.toast.classList.add('show'), 100);
    
    // Hide after 3 seconds
    setTimeout(() => {
        dom.toast.classList.remove('show');
    }, 3000);
}

// ============================================
// CHARACTER COUNTERS
// ============================================

/**
 * Update character count displays
 */
function updateCharCounters() {
    const titleLength = dom.noteTitle.value.length;
    const contentLength = dom.noteContent.value.length;
    
    dom.titleCount.textContent = titleLength;
    dom.contentCount.textContent = contentLength;
    
    // Visual warning when approaching limit
    if (titleLength > 180) {
        dom.titleCount.style.color = 'var(--accent-warning)';
    } else {
        dom.titleCount.style.color = '';
    }
    
    if (contentLength > 9000) {
        dom.contentCount.style.color = 'var(--accent-warning)';
    } else {
        dom.contentCount.style.color = '';
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

// FAB - Open create modal
dom.fabAddNote.addEventListener('click', openCreateModal);

// Close modal
dom.closeModal.addEventListener('click', closeNoteModal);
dom.noteModal.querySelector('.modal-backdrop').addEventListener('click', closeNoteModal);

// Color picker
document.querySelectorAll('.color-option').forEach(btn => {
    btn.addEventListener('click', () => {
        // Remove selected from all
        document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
        // Add selected to clicked
        btn.classList.add('selected');
        state.selectedColor = btn.dataset.color;
    });
});

// Character counters
dom.noteTitle.addEventListener('input', updateCharCounters);
dom.noteContent.addEventListener('input', updateCharCounters);

// Save note
dom.saveNoteBtn.addEventListener('click', async () => {
    const title = dom.noteTitle.value.trim();
    const content = dom.noteContent.value.trim();
    
    // Client-side validation
    if (!title) {
        showToast('Title is required', 'error');
        dom.noteTitle.focus();
        return;
    }
    
    const noteData = {
        title: title,
        content: content,
        color: state.selectedColor
    };
    
    let result;
    
    if (state.editingNoteId) {
        // Update existing note
        result = await updateNote(state.editingNoteId, noteData);
    } else {
        // Create new note
        result = await createNote(noteData);
    }
    
    if (result) {
        closeNoteModal();
        await loadNotes();
        showToast(state.editingNoteId ? 'Note updated' : 'Note created');
    }
});

// Delete note button in modal
dom.deleteNoteBtn.addEventListener('click', () => {
    if (state.editingNoteId) {
        state.noteToDelete = state.editingNoteId;
        showConfirmDialog();
    }
});

// Confirm delete
dom.confirmDelete.addEventListener('click', async () => {
    if (state.noteToDelete) {
        const success = await deleteNote(state.noteToDelete);
        if (success) {
            hideConfirmDialog();
            closeNoteModal();
            await loadNotes();
            showToast('Note deleted');
        }
    }
});

// Cancel delete
dom.cancelDelete.addEventListener('click', hideConfirmDialog);
dom.confirmDialog.querySelector('.modal-backdrop').addEventListener('click', hideConfirmDialog);

// Search with debounce
dom.searchInput.addEventListener('input', () => {
    // Show/hide clear button
    if (dom.searchInput.value) {
        dom.clearSearch.style.display = 'block';
    } else {
        dom.clearSearch.style.display = 'none';
    }
    
    // Clear existing timeout
    if (state.searchTimeout) {
        clearTimeout(state.searchTimeout);
    }
    
    // Set new timeout - waits 300ms after user stops typing
    state.searchTimeout = setTimeout(() => {
        loadNotes();
    }, 300);
});

// Clear search
dom.clearSearch.addEventListener('click', () => {
    dom.searchInput.value = '';
    dom.clearSearch.style.display = 'none';
    loadNotes();
    dom.searchInput.focus();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl+N or Cmd+N to create new note
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        openCreateModal();
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        if (dom.confirmDialog.classList.contains('active')) {
            hideConfirmDialog();
        } else if (dom.noteModal.classList.contains('active')) {
            closeNoteModal();
        }
    }
});

// ============================================
// INITIALIZATION
// ============================================

/**
 * Initialize the application
 * This runs when the page loads
 */
function init() {
    console.log('🚀 MindVault initializing...');
    loadNotes();
    console.log('✓ MindVault ready');
}

// Start the app when the page is fully loaded
document.addEventListener('DOMContentLoaded', init);
