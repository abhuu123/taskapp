const API_BASE = '/api';

// DOM Elements
let tasks = [];

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    checkServices();
    loadTasks();
    
    // Check services every 30 seconds
    setInterval(checkServices, 30000);
});

// Check backend and database status
async function checkServices() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const result = await response.json();
        
        document.getElementById('backendStatus').className = 'status-badge connected';
        document.getElementById('backendStatus').innerHTML = '<i class="fas fa-server"></i> Backend: Connected';
        
        if (result.services.database === 'healthy') {
            document.getElementById('dbStatus').className = 'status-badge connected';
            document.getElementById('dbStatus').innerHTML = '<i class="fas fa-database"></i> Database: Connected';
        } else {
            document.getElementById('dbStatus').className = 'status-badge disconnected';
            document.getElementById('dbStatus').innerHTML = '<i class="fas fa-database"></i> Database: Disconnected';
        }
    } catch (error) {
        document.getElementById('backendStatus').className = 'status-badge disconnected';
        document.getElementById('backendStatus').innerHTML = '<i class="fas fa-server"></i> Backend: Disconnected';
        
        document.getElementById('dbStatus').className = 'status-badge disconnected';
        document.getElementById('dbStatus').innerHTML = '<i class="fas fa-database"></i> Database: Unknown';
    }
}

// Load tasks from API
async function loadTasks() {
    showLoading();
    
    try {
        const statusFilter = document.getElementById('statusFilter').value;
        const priorityFilter = document.getElementById('priorityFilter').value;
        
        let url = `${API_BASE}/tasks`;
        const params = new URLSearchParams();
        
        if (statusFilter) params.append('status', statusFilter);
        if (priorityFilter) params.append('priority', priorityFilter);
        
        if (params.toString()) {
            url += `?${params.toString()}`;
        }
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            tasks = result.data;
            displayTasks();
            updateStats();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
        showError('Failed to load tasks. Please check if backend is running.');
    } finally {
        hideLoading();
    }
}

// Display tasks in the UI
function displayTasks() {
    const tasksList = document.getElementById('tasksList');
    const emptyState = document.getElementById('emptyState');
    
    if (tasks.length === 0) {
        tasksList.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    tasksList.style.display = 'block';
    emptyState.style.display = 'none';
    
    tasksList.innerHTML = tasks.map(task => `
        <div class="task-card" data-task-id="${task.id}">
            <div class="task-content">
                <div class="task-title">${escapeHtml(task.title)}</div>
                ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
                <div class="task-meta">
                    <span class="status-${task.status}">${formatStatus(task.status)}</span>
                    <span class="priority-${task.priority}">${formatPriority(task.priority)} Priority</span>
                    ${task.due_date ? `<span><i class="far fa-calendar"></i> ${formatDate(task.due_date)}</span>` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="btn btn-edit" onclick="editTask('${task.id}')">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn btn-delete" onclick="deleteTask('${task.id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

// Update statistics
function updateStats() {
    const totalTasks = tasks.length;
    const pendingTasks = tasks.filter(task => task.status === 'pending').length;
    const completedTasks = tasks.filter(task => task.status === 'completed').length;
    
    document.getElementById('totalTasks').textContent = totalTasks;
    document.getElementById('pendingTasks').textContent = pendingTasks;
    document.getElementById('completedTasks').textContent = completedTasks;
}

// Open modal for adding new task
function openModal(taskId = null) {
    const modal = document.getElementById('taskModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('taskForm');
    
    form.reset();
    document.getElementById('taskId').value = '';
    
    if (taskId) {
        modalTitle.textContent = 'Edit Task';
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            populateForm(task);
        }
    } else {
        modalTitle.textContent = 'Add New Task';
    }
    
    modal.style.display = 'block';
}

// Close modal
function closeModal() {
    const modal = document.getElementById('taskModal');
    modal.style.display = 'none';
}

// Populate form with task data
function populateForm(task) {
    document.getElementById('taskId').value = task.id;
    document.getElementById('title').value = task.title;
    document.getElementById('description').value = task.description || '';
    document.getElementById('status').value = task.status;
    document.getElementById('priority').value = task.priority;
    document.getElementById('dueDate').value = task.due_date || '';
}

// Handle form submission
async function handleSubmit(event) {
    event.preventDefault();
    
    const taskId = document.getElementById('taskId').value;
    const formData = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        status: document.getElementById('status').value,
        priority: document.getElementById('priority').value,
        dueDate: document.getElementById('dueDate').value || null
    };
    
    try {
        if (taskId) {
            await updateTask(taskId, formData);
        } else {
            await createTask(formData);
        }
        
        closeModal();
        await loadTasks();
    } catch (error) {
        showError(error.message);
    }
}

// Create new task
async function createTask(taskData) {
    const response = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData)
    });
    
    const result = await response.json();
    
    if (!result.success) {
        throw new Error(result.message);
    }
    
    return result.data;
}

// Update existing task
async function updateTask(taskId, taskData) {
    const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData)
    });
    
    const result = await response.json();
    
    if (!result.success) {
        throw new Error(result.message);
    }
    
    return result.data;
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message);
        }
        
        await loadTasks();
    } catch (error) {
        showError('Failed to delete task');
    }
}

// Edit task
function editTask(taskId) {
    openModal(taskId);
}

// Utility functions
function showLoading() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('tasksList').style.display = 'none';
    document.getElementById('emptyState').style.display = 'none';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function showError(message) {
    alert('Error: ' + message);
}

function formatStatus(status) {
    const statusMap = {
        'pending': 'Pending',
        'in-progress': 'In Progress',
        'completed': 'Completed'
    };
    return statusMap[status] || status;
}

function formatPriority(priority) {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString();
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('taskModal');
    if (event.target === modal) {
        closeModal();
    }
}
