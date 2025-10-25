let tasks = JSON.parse(localStorage.getItem('tasks')) || {};
let currentCategory = 'inbox';
let deletedTask = null;
let deletedCategoryData = null;
let editingIndex = null;
let editingCategory = null;
let originalCategories = {};

const defaultCategories = {
    inbox: '📥 Inbox',
    work: '🧠 Work',
    personal: '💖 Personal',
    shopping: '🛒 Shopping',
    completed: '✅ Completed'
};

const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const modalInput = document.getElementById('modalInput');
const modalConfirm = document.getElementById('modalConfirm');

document.addEventListener('DOMContentLoaded', () => {
    displayCategories();
    displayTasks();
    document.getElementById('taskInput').addEventListener('keypress', e => e.key === 'Enter' && currentCategory !== 'completed' && addTask());
    document.getElementById('categoryInput').addEventListener('keypress', e => e.key === 'Enter' && addCategory());
});

function setupModal(title, message, inputPlaceholder, confirmAction, isDelete = false) {
    modalTitle.textContent = title;
    modalMessage.textContent = message || '';
    modalMessage.classList.toggle('hidden', !message);
    modalInput.classList.toggle('hidden', !inputPlaceholder);
    modalInput.value = inputPlaceholder ? modalInput.value || '' : '';
    modalInput.placeholder = inputPlaceholder || '';
    modalConfirm.textContent = isDelete ? 'Delete ❌' : 'Save ✅';
    modalConfirm.className = isDelete ? 'delete-btn' : '';
    modalConfirm.onclick = confirmAction;
    modal.classList.remove('hidden');
}

function closeModal() {
    modal.classList.add('hidden');
    editingIndex = editingCategory = null;
}

function displayCategories() {
    const categoryList = document.getElementById('categoryList');
    const completedCategoryList = document.getElementById('completedCategoryList');
    categoryList.innerHTML = completedCategoryList.innerHTML = '';

    Object.keys(tasks).forEach(category => {
        const isCompleted = category === 'completed';
        const list = isCompleted ? completedCategoryList : categoryList;
        const li = document.createElement('li');
        li.setAttribute('data-category', category);
        li.innerHTML = `
            <span>${defaultCategories[category] || `${category} `}</span>
            <span>${tasks[category].length > 0 ? `(${tasks[category].length})` : ''}</span>
            <span class="edit-btn" style="${isCompleted ? 'display: none;' : ''}">✎</span>
            <span class="delete-btn" style="${isCompleted ? 'display: none;' : ''}">✖</span>
        `;
        if (category === currentCategory) li.classList.add('selected');
        // Prepend non-completed categories, append completed category
        isCompleted ? list.appendChild(li) : list.insertBefore(li, list.firstChild);
    });

    document.querySelectorAll('#categoryList li, #completedCategoryList li').forEach(li => {
        li.addEventListener('click', () => {
            currentCategory = li.getAttribute('data-category');
            document.querySelectorAll('#categoryList li, #completedCategoryList li').forEach(item => item.classList.remove('selected'));
            li.classList.add('selected');
            displayTasks();
        });

        li.querySelector('.edit-btn')?.addEventListener('click', e => {
            e.stopPropagation();
            editingCategory = li.getAttribute('data-category');
            if (editingCategory !== 'completed') {
                setupModal('Edit Category 🌿', '', editingCategory, saveEditedCategory);
            }
        });

        li.querySelector('.delete-btn')?.addEventListener('click', e => {
            e.stopPropagation();
            deletedCategoryData = { name: li.getAttribute('data-category'), tasks: tasks[li.getAttribute('data-category')] || [] };
            if (deletedCategoryData.name !== 'completed') {
                setupModal('Delete Category? 🗑️', 'Are you sure you want to delete this category and its tasks?', '', confirmDeleteCategory, true);
            }
        });
    });
}

function addCategory() {
    const category = document.getElementById('categoryInput').value.trim().toLowerCase();
    if (category && !tasks[category]) {
        tasks[category] = [];
        localStorage.setItem('tasks', JSON.stringify(tasks));
        document.getElementById('categoryInput').value = '';
        displayCategories();
    }
}

function saveEditedCategory() {
    const newName = modalInput.value.trim().toLowerCase();
    if (editingCategory && newName && newName !== editingCategory && !tasks[newName] && editingCategory !== 'completed') {
        tasks[newName] = tasks[editingCategory];
        delete tasks[editingCategory];
        if (currentCategory === editingCategory) currentCategory = newName;
        localStorage.setItem('tasks', JSON.stringify(tasks));
        displayCategories();
    }
    closeModal();
}

function confirmDeleteCategory() {
    if (deletedCategoryData && deletedCategoryData.name !== 'completed') {
        delete tasks[deletedCategoryData.name];
        if (currentCategory === deletedCategoryData.name) currentCategory = Object.keys(tasks)[0] || 'inbox';
        localStorage.setItem('tasks', JSON.stringify(tasks));
        displayCategories();
        showUndoNotification('Category deleted!');
        closeModal();
    }
}

function addTask() {
    const text = document.getElementById('taskInput').value.trim();
    if (text && currentCategory !== 'completed') {
        tasks[currentCategory] = tasks[currentCategory] || [];
        tasks[currentCategory].unshift({ text, completed: false, date: '' }); // Add to top
        localStorage.setItem('tasks', JSON.stringify(tasks));
        document.getElementById('taskInput').value = '';
        displayTasks();
    }
}

function displayTasks() {
    const activeTaskList = document.getElementById('activeTaskList');
    const completedTaskList = document.getElementById('completedTaskList');
    activeTaskList.innerHTML = completedTaskList.innerHTML = '';

    (tasks[currentCategory] || []).forEach((task, index) => {
        const li = document.createElement('li');
        li.className = `task-item${task.completed ? ' completed' : ''}`;
        li.innerHTML = `
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask(${index})">
            <span ondblclick="editTaskInline(${index})">${task.text}${task.date ? ` 📅 ${task.date}` : ''}</span>
            <span class="delete" onclick="showDeleteModal(${index})">✖</span>
        `;
        (task.completed ? completedTaskList : activeTaskList).appendChild(li);
    });

    displayCategories();
}

function toggleTask(index) {
    const task = tasks[currentCategory][index];
    task.completed = !task.completed;
    if (task.completed && currentCategory !== 'completed') {
        const originalCat = currentCategory;
        tasks[currentCategory].splice(index, 1);
        tasks.completed = tasks.completed || [];
        tasks.completed.unshift(task); // Add to top of completed
        originalCategories[task.text] = originalCat;
    } else if (!task.completed && currentCategory === 'completed') {
        const originalCat = originalCategories[task.text];
        if (originalCat && tasks[originalCat]) {
            tasks[originalCat].unshift(task); // Restore to top of original category
            tasks.completed.splice(index, 1);
            delete originalCategories[task.text];
        }
    }
    localStorage.setItem('tasks', JSON.stringify(tasks));
    displayTasks();
}

function showDeleteModal(index) {
    editingIndex = index;
    setupModal('Delete Task? 🗑️', 'Are you sure you want to delete this task?', '', confirmDelete, true);
}

function confirmDelete() {
    deletedTask = { category: currentCategory, index: editingIndex, task: tasks[currentCategory][editingIndex] };
    tasks[currentCategory].splice(editingIndex, 1);
    localStorage.setItem('tasks', JSON.stringify(tasks));
    displayTasks();
    showUndoNotification('Task deleted!');
    closeModal();
}

function undoDelete() {
    if (deletedTask) {
        tasks[deletedTask.category] = tasks[deletedTask.category] || [];
        tasks[deletedTask.category].splice(deletedTask.index, 0, deletedTask.task); // Restore at original index
        localStorage.setItem('tasks', JSON.stringify(tasks));
        displayTasks(); // Refresh task list
    } else if (deletedCategoryData) {
        tasks[deletedCategoryData.name] = deletedCategoryData.tasks;
        localStorage.setItem('tasks', JSON.stringify(tasks));
        displayCategories();
    }
    hideUndo();
}

function showUndoNotification(message) {
    const notification = document.getElementById('undoNotification');
    notification.querySelector('span').textContent = message;
    notification.classList.remove('hidden');
    setTimeout(hideUndo, 10000);
}

function hideUndo() {
    document.getElementById('undoNotification').classList.add('hidden');
    deletedTask = deletedCategoryData = null;
}

function editTaskInline(index) {
    editingIndex = index;
    const taskSpan = document.querySelectorAll(`#${currentCategory === 'completed' ? 'completedTaskList' : 'activeTaskList'} .task-item`)[index].querySelector('span');
    taskSpan.contentEditable = true;
    taskSpan.textContent = tasks[currentCategory][index].text;
    taskSpan.focus();
    taskSpan.addEventListener('blur', () => saveInlineEdit(index), { once: true });
    taskSpan.addEventListener('keypress', e => e.key === 'Enter' && (saveInlineEdit(index), e.preventDefault()), { once: true });
}

function saveInlineEdit(index) {
    const taskSpan = document.querySelectorAll(`#${currentCategory === 'completed' ? 'completedTaskList' : 'activeTaskList'} .task-item`)[index].querySelector('span');
    const newText = taskSpan.textContent.trim();
    if (newText && editingIndex !== null) {
        tasks[currentCategory][editingIndex].text = newText;
        localStorage.setItem('tasks', JSON.stringify(tasks));
        displayTasks();
    }
}

function addDate(index) {
    editingIndex = index;
    setupModal('Add Date 📅', '', tasks[currentCategory][index].date || '', saveDate);
}

function saveDate() {
    const date = modalInput.value;
    if (editingIndex !== null) {
        tasks[currentCategory][editingIndex].date = date;
        localStorage.setItem('tasks', JSON.stringify(tasks));
        displayTasks();
        closeModal();
    }
}