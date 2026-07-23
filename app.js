/**
 * ZenTask Pro - Vanilla JavaScript To-Do Application
 * LocalStorage persistence, filtering, sorting, toast notifications, export/import.
 */

// Application State
const STORAGE_KEY = 'zentask_tasks_v1';
const THEME_KEY = 'zentask_theme_v1';

let tasks = [];
let activeFilter = 'all';
let selectedCategory = 'all';
let searchQuery = '';
let currentSort = 'created-desc';
let lastDeletedTask = null;
let undoTimeout = null;

// Initial Sample Data for First-Time Users
const SAMPLE_TASKS = [
    {
        id: 'sample-1',
        title: '👋 Welcome to ZenTask Pro!',
        completed: false,
        category: 'Personal',
        priority: 'high',
        dueDate: getRelativeDate(1),
        notes: 'Explore filters, search, and dark mode toggles.',
        createdAt: Date.now() - 3600000,
        pinned: true
    },
    {
        id: 'sample-2',
        title: 'Design responsive layout for project proposal',
        completed: false,
        category: 'Work',
        priority: 'medium',
        dueDate: getRelativeDate(2),
        notes: 'Include glassmorphism aesthetics and dark mode colors.',
        createdAt: Date.now() - 7200000,
        pinned: false
    },
    {
        id: 'sample-3',
        title: 'Morning 30-minute mindfulness & meditation',
        completed: true,
        category: 'Health',
        priority: 'low',
        dueDate: getRelativeDate(0),
        notes: '',
        createdAt: Date.now() - 10800000,
        pinned: false
    }
];

// Helper to calculate relative date YYYY-MM-DD
function getRelativeDate(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().split('T')[0];
}

// DOM Elements
const taskForm = document.getElementById('add-task-form');
const taskTitleInput = document.getElementById('task-title-input');
const taskCategorySelect = document.getElementById('task-category-select');
const taskPrioritySelect = document.getElementById('task-priority-select');
const taskDuedateInput = document.getElementById('task-duedate-input');

const tasksList = document.getElementById('tasks-list');
const emptyState = document.getElementById('empty-state');
const emptyStateTitle = document.getElementById('empty-state-title');
const emptyStateDesc = document.getElementById('empty-state-desc');

const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const sortSelect = document.getElementById('sort-select');
const categoryFilterSelect = document.getElementById('category-filter-select');
const clearCompletedBtn = document.getElementById('clear-completed-btn');

const themeToggleBtn = document.getElementById('theme-toggle-btn');
const exportDataBtn = document.getElementById('export-data-btn');
const importFileInput = document.getElementById('import-file-input');

// Counter & Progress DOM
const statTotal = document.getElementById('stat-total');
const statActive = document.getElementById('stat-active');
const statCompleted = document.getElementById('stat-completed');
const completionPercentage = document.getElementById('completion-percentage');
const progressBarFill = document.getElementById('progress-bar-fill');
const dateDisplay = document.getElementById('date-display');
const currentViewTitle = document.getElementById('current-view-title');

const countAll = document.getElementById('count-all');
const countActive = document.getElementById('count-active');
const countCompleted = document.getElementById('count-completed');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const editTaskForm = document.getElementById('edit-task-form');
const editTaskId = document.getElementById('edit-task-id');
const editTaskTitle = document.getElementById('edit-task-title');
const editTaskCategory = document.getElementById('edit-task-category');
const editTaskPriority = document.getElementById('edit-task-priority');
const editTaskDuedate = document.getElementById('edit-task-duedate');
const editTaskNotes = document.getElementById('edit-task-notes');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

// Toast Container
const toastContainer = document.getElementById('toast-container');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadTasks();
    displayCurrentDate();
    setupEventListeners();
    render();
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    showToast(`Switched to ${next} theme`, 2000);
}

// Data Load & Save
function loadTasks() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        try {
            tasks = JSON.parse(data);
        } catch (e) {
            console.error('Failed to parse localStorage tasks:', e);
            tasks = [...SAMPLE_TASKS];
        }
    } else {
        tasks = [...SAMPLE_TASKS];
        saveTasks();
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// Display Current Date Header
function displayCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    if (dateDisplay) {
        dateDisplay.textContent = now.toLocaleDateString(undefined, options);
    }
}

// Event Listeners
function setupEventListeners() {
    // Add Task Submit
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = taskTitleInput.value.trim();
        if (!title) return;

        const category = taskCategorySelect.value;
        const priority = taskPrioritySelect.value;
        const dueDate = taskDuedateInput.value;

        const newTask = {
            id: 'task_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
            title,
            completed: false,
            category,
            priority,
            dueDate,
            notes: '',
            createdAt: Date.now(),
            pinned: false
        };

        tasks.unshift(newTask);
        saveTasks();
        render();

        // Reset form
        taskTitleInput.value = '';
        taskDuedateInput.value = '';
        showToast('Task added successfully!');
    });

    // Theme Toggle
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Tab Filters
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = btn.dataset.filter;
            updateViewTitle();
            render();
        });
    });

    // Search Input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        if (searchQuery) {
            clearSearchBtn.classList.remove('hidden');
        } else {
            clearSearchBtn.classList.add('hidden');
        }
        render();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.classList.add('hidden');
        render();
    });

    // Sort & Category Selects
    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        render();
    });

    categoryFilterSelect.addEventListener('change', (e) => {
        selectedCategory = e.target.value;
        render();
    });

    // Clear Completed Tasks
    clearCompletedBtn.addEventListener('click', () => {
        const completedCount = tasks.filter(t => t.completed).length;
        if (completedCount === 0) {
            showToast('No completed tasks to clear.', 2000);
            return;
        }
        
        if (confirm(`Are you sure you want to remove ${completedCount} completed task(s)?`)) {
            tasks = tasks.filter(t => !t.completed);
            saveTasks();
            render();
            showToast(`Cleared ${completedCount} completed task(s)`);
        }
    });

    // Export Data
    exportDataBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tasks, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `zentask_backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('Exported backup file successfully!');
    });

    // Import Data
    importFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (Array.isArray(imported)) {
                    tasks = imported;
                    saveTasks();
                    render();
                    showToast(`Imported ${tasks.length} tasks successfully!`);
                } else {
                    showToast('Invalid JSON file format.', 3000);
                }
            } catch (err) {
                showToast('Failed to parse JSON file.', 3000);
            }
        };
        reader.readAsText(file);
        importFileInput.value = '';
    });

    // Edit Modal Events
    closeModalBtn.addEventListener('click', closeModal);
    cancelEditBtn.addEventListener('click', closeModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeModal();
    });

    editTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = editTaskId.value;
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.title = editTaskTitle.value.trim();
            task.category = editTaskCategory.value;
            task.priority = editTaskPriority.value;
            task.dueDate = editTaskDuedate.value;
            task.notes = editTaskNotes.value.trim();

            saveTasks();
            render();
            closeModal();
            showToast('Task updated!');
        }
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && document.activeElement !== taskTitleInput && document.activeElement !== searchInput && document.activeElement !== editTaskTitle && document.activeElement !== editTaskNotes) {
            e.preventDefault();
            searchInput.focus();
        } else if (e.key === 'Escape') {
            if (!editModal.classList.contains('hidden')) {
                closeModal();
            } else if (document.activeElement === searchInput) {
                searchInput.value = '';
                searchQuery = '';
                clearSearchBtn.classList.add('hidden');
                render();
                searchInput.blur();
            }
        }
    });
}

function updateViewTitle() {
    if (!currentViewTitle) return;
    if (activeFilter === 'all') currentViewTitle.textContent = 'All Tasks';
    else if (activeFilter === 'active') currentViewTitle.textContent = 'Pending Tasks';
    else if (activeFilter === 'completed') currentViewTitle.textContent = 'Completed Tasks';
}

// Task Actions
function toggleTaskStatus(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        render();
    }
}

function toggleTaskPin(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.pinned = !task.pinned;
        saveTasks();
        render();
        showToast(task.pinned ? 'Pinned task to top' : 'Unpinned task');
    }
}

function deleteTask(id) {
    const index = tasks.findIndex(t => t.id === id);
    if (index > -1) {
        lastDeletedTask = { task: tasks[index], index };
        tasks.splice(index, 1);
        saveTasks();
        render();

        showUndoToast('Task deleted', () => {
            if (lastDeletedTask) {
                tasks.splice(lastDeletedTask.index, 0, lastDeletedTask.task);
                saveTasks();
                render();
                showToast('Task restored');
                lastDeletedTask = null;
            }
        });
    }
}

function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editTaskId.value = task.id;
    editTaskTitle.value = task.title;
    editTaskCategory.value = task.category || 'Personal';
    editTaskPriority.value = task.priority || 'medium';
    editTaskDuedate.value = task.dueDate || '';
    editTaskNotes.value = task.notes || '';

    editModal.classList.remove('hidden');
}

function closeModal() {
    editModal.classList.add('hidden');
}

// Filtering & Sorting Logic
function getFilteredAndSortedTasks() {
    let result = [...tasks];

    // Filter by Active Tab
    if (activeFilter === 'active') {
        result = result.filter(t => !t.completed);
    } else if (activeFilter === 'completed') {
        result = result.filter(t => t.completed);
    }

    // Filter by Category Select
    if (selectedCategory !== 'all') {
        result = result.filter(t => t.category === selectedCategory);
    }

    // Filter by Search Query
    if (searchQuery) {
        result = result.filter(t => 
            t.title.toLowerCase().includes(searchQuery) || 
            (t.notes && t.notes.toLowerCase().includes(searchQuery)) ||
            (t.category && t.category.toLowerCase().includes(searchQuery))
        );
    }

    // Sort
    result.sort((a, b) => {
        // Pinned tasks always come first
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;

        if (currentSort === 'created-desc') {
            return b.createdAt - a.createdAt;
        } else if (currentSort === 'created-asc') {
            return a.createdAt - b.createdAt;
        } else if (currentSort === 'duedate-asc') {
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
        } else if (currentSort === 'priority-desc') {
            const weights = { high: 3, medium: 2, low: 1 };
            return weights[b.priority] - weights[a.priority];
        } else if (currentSort === 'title-asc') {
            return a.title.localeCompare(b.title);
        }
        return 0;
    });

    return result;
}

// Render Function
function render() {
    // 1. Update Counters
    const totalCount = tasks.length;
    const activeCount = tasks.filter(t => !t.completed).length;
    const completedCount = tasks.filter(t => t.completed).length;

    statTotal.textContent = totalCount;
    statActive.textContent = activeCount;
    statCompleted.textContent = completedCount;

    countAll.textContent = totalCount;
    countActive.textContent = activeCount;
    countCompleted.textContent = completedCount;

    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    completionPercentage.textContent = `${percent}%`;
    progressBarFill.style.width = `${percent}%`;

    // 2. Render List Items
    const filteredTasks = getFilteredAndSortedTasks();
    tasksList.innerHTML = '';

    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
        if (searchQuery) {
            emptyStateTitle.textContent = 'No matching tasks';
            emptyStateDesc.textContent = `No tasks matched "${searchQuery}". Try clearing search.`;
        } else if (activeFilter === 'completed') {
            emptyStateTitle.textContent = 'No completed tasks';
            emptyStateDesc.textContent = 'Finish a task to see it listed here!';
        } else if (activeFilter === 'active') {
            emptyStateTitle.textContent = 'No pending tasks';
            emptyStateDesc.textContent = 'Great job! You have completed all your tasks.';
        } else {
            emptyStateTitle.textContent = 'No tasks found';
            emptyStateDesc.textContent = 'Add your first task above to start organizing your day.';
        }
    } else {
        emptyState.classList.add('hidden');

        filteredTasks.forEach(task => {
            const li = createTaskElement(task);
            tasksList.appendChild(li);
        });
    }
}

// Create DOM Node for Task Item
function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    // Checkbox
    const checkboxWrapper = document.createElement('label');
    checkboxWrapper.className = 'checkbox-container';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTaskStatus(task.id));

    const checkmark = document.createElement('span');
    checkmark.className = 'checkmark';

    checkboxWrapper.appendChild(checkbox);
    checkboxWrapper.appendChild(checkmark);

    // Details Block
    const details = document.createElement('div');
    details.className = 'task-details';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'task-title-text';
    titleSpan.textContent = task.title;

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    // Category Pill
    if (task.category) {
        const catSpan = document.createElement('span');
        catSpan.className = 'cat-badge';
        catSpan.dataset.cat = task.category;
        catSpan.textContent = getCategoryEmoji(task.category) + ' ' + task.category;
        meta.appendChild(catSpan);
    }

    // Priority Indicator
    if (task.priority) {
        const prioritySpan = document.createElement('span');
        prioritySpan.className = `priority-indicator priority-${task.priority}`;
        prioritySpan.innerHTML = `<span class="priority-dot"></span> ${capitalize(task.priority)}`;
        meta.appendChild(prioritySpan);
    }

    // Due Date Tag
    if (task.dueDate) {
        const dueSpan = document.createElement('span');
        const isOverdue = !task.completed && new Date(task.dueDate + 'T23:59:59') < new Date();
        dueSpan.className = `duedate-tag ${isOverdue ? 'overdue' : ''}`;
        
        const dateFormatted = formatDate(task.dueDate);
        dueSpan.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            ${isOverdue ? 'Overdue: ' : ''}${dateFormatted}
        `;
        meta.appendChild(dueSpan);
    }

    details.appendChild(titleSpan);
    details.appendChild(meta);

    // Notes Preview if present
    if (task.notes) {
        const notesP = document.createElement('div');
        notesP.className = 'task-notes-preview';
        notesP.textContent = task.notes.length > 70 ? task.notes.substring(0, 70) + '...' : task.notes;
        details.appendChild(notesP);
    }

    // Task Actions (Pin, Edit, Delete)
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    // Pin Button
    const pinBtn = document.createElement('button');
    pinBtn.className = `action-btn pin-btn ${task.pinned ? 'pinned' : ''}`;
    pinBtn.title = task.pinned ? 'Unpin task' : 'Pin to top';
    pinBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="${task.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="17" x2="12" y2="22"></line>
            <path d="M5 17h14l-1.5-6h2V7a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2v4h2z"></path>
        </svg>
    `;
    pinBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTaskPin(task.id);
    });

    // Edit Button
    const editBtn = document.createElement('button');
    editBtn.className = 'action-btn edit-btn';
    editBtn.title = 'Edit task';
    editBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
    `;
    editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditModal(task.id);
    });

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn delete-btn';
    deleteBtn.title = 'Delete task';
    deleteBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
    `;
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.id);
    });

    actions.appendChild(pinBtn);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    // Assemble Task Item
    const taskLeft = document.createElement('div');
    taskLeft.className = 'task-left';
    taskLeft.appendChild(checkboxWrapper);
    taskLeft.appendChild(details);

    li.appendChild(taskLeft);
    li.appendChild(actions);

    return li;
}

// Utility Functions
function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getCategoryEmoji(cat) {
    const emojis = {
        'Personal': '📌',
        'Work': '💼',
        'Health': '🧘',
        'Shopping': '🛒',
        'Finance': '💰',
        'Learning': '📚'
    };
    return emojis[cat] || '📋';
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    
    const year = parts[0];
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    
    const d = new Date(year, month, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (d.getTime() === today.getTime()) return 'Today';
    if (d.getTime() === tomorrow.getTime()) return 'Tomorrow';

    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Toast Notifications
function showToast(message, duration = 3000) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s ease-in forwards';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

function showUndoToast(message, onUndo) {
    // Remove old toasts
    toastContainer.innerHTML = '';

    const toast = document.createElement('div');
    toast.className = 'toast toast-undo';
    
    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const undoBtn = document.createElement('button');
    undoBtn.className = 'toast-undo-btn';
    undoBtn.textContent = 'Undo';

    toast.appendChild(textSpan);
    toast.appendChild(undoBtn);
    toastContainer.appendChild(toast);

    let dismissed = false;

    const cleanup = () => {
        if (!dismissed) {
            dismissed = true;
            toast.style.animation = 'toastOut 0.3s ease-in forwards';
            setTimeout(() => toast.remove(), 300);
        }
    };

    undoBtn.addEventListener('click', () => {
        cleanup();
        onUndo();
    });

    if (undoTimeout) clearTimeout(undoTimeout);
    undoTimeout = setTimeout(cleanup, 5000);
}
