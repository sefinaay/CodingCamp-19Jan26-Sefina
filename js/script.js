
let todos = [];
let currentFilter = 'all';

const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const categoryInput = document.getElementById('categoryInput');
const priorityInput = document.getElementById('priorityInput');
const taskError = document.getElementById('taskError');
const dateError = document.getElementById('dateError');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const taskCount = document.getElementById('taskCount');
const filterTabs = document.querySelectorAll('.filter-tab');
const btnDeleteAll = document.querySelector('.btn-delete-all');
const btnFilter = document.querySelector('.btn-filter');

document.addEventListener('DOMContentLoaded', () => {
    loadTodosFromStorage();
    renderTodos();
    setupEventListeners();
    setMinDate();
});

function setupEventListeners() {
    taskForm.addEventListener('submit', handleFormSubmit);

    taskInput.addEventListener('input', () => validateTaskInput());
    dateInput.addEventListener('change', () => validateDateInput());

    filterTabs.forEach(tab => {
        tab.addEventListener('click', handleFilterClick);
    });

    btnDeleteAll.addEventListener('click', deleteAllTodo);
    btnFilter.addEventListener('click', () => {
        document.querySelector('.filter-section').scrollIntoView({ behavior: 'smooth' });
    });
}

function addTodo() {
    const todoInput = taskInput.value.trim();
    const todoDate = dateInput.value;
    const todoCategory = categoryInput.value;
    const todoPriority = priorityInput.value;

    if (todoInput === '' || todoDate === '') {
        alert('Please enter both a task and a date.');
        return false;
    }

    if (todoInput.length < 3) {
        alert('Task must be at least 3 characters long.');
        return false;
    }

    const newTodo = {
        id: Date.now(),
        todo: todoInput,
        date: todoDate,
        category: todoCategory,
        priority: todoPriority,
        completed: false,
        createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    console.log('Todo added:', newTodo);
    
    saveTodosToStorage();
    
    renderTodos();
    
    return true;
}

function handleFormSubmit(e) {
    e.preventDefault();

    clearErrors();

    const isTaskValid = validateTaskInput();
    const isDateValid = validateDateInput();

    if (!isTaskValid || !isDateValid) {
        return;
    }

    const success = addTodo();

    if (success) {
        taskForm.reset();
        clearErrors();
        
        showSuccessFeedback();
    }
}

function validateTaskInput() {
    const value = taskInput.value.trim();

    if (value === '') {
        taskError.textContent = 'Please enter a task description';
        taskInput.style.borderColor = 'var(--coral)';
        return false;
    }

    if (value.length < 3) {
        taskError.textContent = 'Task must be at least 3 characters';
        taskInput.style.borderColor = 'var(--coral)';
        return false;
    }

    if (value.length > 200) {
        taskError.textContent = 'Task must be less than 200 characters';
        taskInput.style.borderColor = 'var(--coral)';
        return false;
    }

    taskError.textContent = '';
    taskInput.style.borderColor = '';
    return true;
}

function validateDateInput() {
    const value = dateInput.value;

    if (value === '') {
        dateError.textContent = 'Please select a due date';
        dateInput.style.borderColor = 'var(--coral)';
        return false;
    }

    const selectedDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
        dateError.textContent = 'Due date cannot be in the past';
        dateInput.style.borderColor = 'var(--coral)';
        return false;
    }

    // Valid input
    dateError.textContent = '';
    dateInput.style.borderColor = '';
    return true;
}

function clearErrors() {
    taskError.textContent = '';
    dateError.textContent = '';
    taskInput.style.borderColor = '';
    dateInput.style.borderColor = '';
}

function setMinDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${year}-${month}-${day}`;
}

function renderTodos() {
    const todoList = taskList;
    todoList.innerHTML = '';

    const filteredTodos = filterTodo();

    updateTaskCount(filteredTodos.length);

    if (filteredTodos.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    } else {
        emptyState.classList.add('hidden');
    }

    filteredTodos.forEach((item, index) => {
        const taskItem = createTaskElement(item, index);
        todoList.appendChild(taskItem);
    });
}

function createTaskElement(item, index) {
    const taskItem = document.createElement('div');
    taskItem.className = 'task-item';
    if (item.completed) {
        taskItem.classList.add('completed');
    }

    const checkbox = document.createElement('div');
    checkbox.className = 'task-checkbox';
    if (item.completed) {
        checkbox.classList.add('checked');
    }
    checkbox.addEventListener('click', () => toggleTaskComplete(item.id));

    const taskContent = document.createElement('div');
    taskContent.className = 'task-content';

    const taskText = document.createElement('div');
    taskText.className = 'task-text';
    taskText.textContent = item.todo;

    const taskMeta = document.createElement('div');
    taskMeta.className = 'task-meta';

    const taskDate = document.createElement('span');
    taskDate.className = 'task-date';
    const dateStatus = getDateStatus(item.date);
    if (dateStatus === 'overdue') {
        taskDate.classList.add('overdue');
    } else if (dateStatus === 'today') {
        taskDate.classList.add('today');
    }
    taskDate.textContent = formatDate(item.date);

    const taskCategory = document.createElement('span');
    taskCategory.className = 'task-category';
    taskCategory.textContent = item.category || 'Personal';

    const taskPriority = document.createElement('span');
    taskPriority.className = 'task-priority';
    taskPriority.textContent = item.priority || 'Medium';
    if (item.priority === 'High') {
        taskPriority.classList.add('high');
    } else if (item.priority === 'Low') {
        taskPriority.classList.add('low');
    }

    taskMeta.appendChild(taskDate);
    taskMeta.appendChild(taskCategory);
    taskMeta.appendChild(taskPriority);

    taskContent.appendChild(taskText);
    taskContent.appendChild(taskMeta);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete';
    deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i>';
    deleteBtn.addEventListener('click', () => deleteTodo(item.id));

    // Assemble task item
    taskItem.appendChild(checkbox);
    taskItem.appendChild(taskContent);
    taskItem.appendChild(deleteBtn);

    return taskItem;
}

function deleteTodo(todoId) {
    if (confirm('Are you sure you want to delete this task?')) {
        todos = todos.filter(item => item.id !== todoId);
        console.log('Todo deleted. Remaining todos:', todos);
        saveTodosToStorage();
        renderTodos();
    }
}

function deleteAllTodo() {
    if (todos.length === 0) {
        alert('No tasks to delete!');
        return;
    }

    if (confirm(`Are you sure you want to delete all ${todos.length} task(s)?`)) {
        todos = [];
        console.log('All todos deleted');
        saveTodosToStorage();
        renderTodos();
    }
}

function toggleTaskComplete(todoId) {
    const todo = todos.find(item => item.id === todoId);
    if (todo) {
        todo.completed = !todo.completed;
        console.log('Todo toggled:', todo);
        saveTodosToStorage();
        renderTodos();
    }
}

function filterTodo() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (currentFilter) {
        case 'all':
            return todos;
        
        case 'today':
            return todos.filter(item => {
                const taskDate = new Date(item.date);
                taskDate.setHours(0, 0, 0, 0);
                return taskDate.getTime() === today.getTime();
            });
        
        case 'upcoming':
            return todos.filter(item => {
                const taskDate = new Date(item.date);
                taskDate.setHours(0, 0, 0, 0);
                return taskDate > today && !item.completed;
            });
        
        case 'completed':
            return todos.filter(item => item.completed);
        
        default:
            return todos;
    }
}

function handleFilterClick(e) {
    const filterType = e.target.dataset.filter;
    
    filterTabs.forEach(tab => tab.classList.remove('active'));
    e.target.classList.add('active');

    currentFilter = filterType;
    console.log('Filter changed to:', currentFilter);

    renderTodos();
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const taskDate = new Date(dateString);
    taskDate.setHours(0, 0, 0, 0);

    if (taskDate.getTime() === today.getTime()) {
        return 'Today';
    }

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (taskDate.getTime() === tomorrow.getTime()) {
        return 'Tomorrow';
    }

    const options = { 
        month: 'short', 
        day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
}

function getDateStatus(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const taskDate = new Date(dateString);
    taskDate.setHours(0, 0, 0, 0);

    if (taskDate < today) {
        return 'overdue';
    } else if (taskDate.getTime() === today.getTime()) {
        return 'today';
    } else {
        return 'upcoming';
    }
}

function updateTaskCount(count) {
    const text = count === 1 ? 'task' : 'tasks';
    taskCount.textContent = `${count} ${text}`;
}

function showSuccessFeedback() {
    const submitBtn = taskForm.querySelector('.btn-add-task');
    const originalHTML = submitBtn.innerHTML;
    
    submitBtn.innerHTML = '<span class="btn-icon">✓</span> Task Added!';
    submitBtn.style.background = 'linear-gradient(135deg, #B8E6D5 0%, #8FD3BA 100%)';
    
    setTimeout(() => {
        submitBtn.innerHTML = originalHTML;
        submitBtn.style.background = '';
    }, 1500);
}

function saveTodosToStorage() {
    try {
        localStorage.setItem('todos', JSON.stringify(todos));
        console.log('Todos saved to localStorage');
    } catch (error) {
        console.error('Error saving todos to localStorage:', error);
    }
}

function loadTodosFromStorage() {
    try {
        const storedTodos = localStorage.getItem('todos');
        if (storedTodos) {
            todos = JSON.parse(storedTodos);
            console.log('Todos loaded from localStorage:', todos);
        }
    } catch (error) {
        console.error('Error loading todos from localStorage:', error);
        todos = [];
    }
}

window.addEventListener('beforeunload', () => {
    saveTodosToStorage();
});

function checkOverdueTasks() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const overdueTasks = todos.filter(item => {
        const taskDate = new Date(item.date);
        taskDate.setHours(0, 0, 0, 0);
        return taskDate < today && !item.completed;
    });

    return overdueTasks.length;
}

if (checkOverdueTasks() > 0) {
    console.log(`You have ${checkOverdueTasks()} overdue task(s)`);
}