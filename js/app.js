'use strict';

/**
 * Task Ledger — Interactive To-Do List Application
 * Manages task creation, completion, deletion, filtering, and LocalStorage persistence.
 */

const state = {
  tasks: [],
  filter: 'all',
  feedbackTimer: null,
};

const elements = {
  taskForm: document.getElementById('task-form'),
  taskInput: document.getElementById('task-input'),
  taskError: document.getElementById('task-error'),
  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  emptyStateTitle: document.getElementById('empty-state-title'),
  emptyStateMessage: document.getElementById('empty-state-message'),
  feedbackBanner: document.getElementById('feedback-banner'),
  totalCount: document.getElementById('total-count'),
  pendingCount: document.getElementById('pending-count'),
  completedCount: document.getElementById('completed-count'),
  progressFill: document.getElementById('progress-fill'),
  progressText: document.getElementById('progress-text'),
  filterButtons: Array.from(document.querySelectorAll('.filter-btn')),
  clearCompletedBtn: document.getElementById('clear-completed-btn'),
};

/**
 * Verifies required DOM elements exist before initializing interactions.
 * @returns {boolean}
 */
function hasRequiredElements() {
  return Boolean(
    elements.taskForm &&
      elements.taskInput &&
      elements.taskError &&
      elements.taskList &&
      elements.emptyState &&
      elements.feedbackBanner
  );
}

/**
 * Generates a unique identifier for each task.
 * @returns {string}
 */
function generateTaskId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Creates a normalized task object.
 * @param {string} title
 * @returns {{ id: string, title: string, completed: boolean, createdAt: number }}
 */
function createTask(title) {
  return {
    id: generateTaskId(),
    title,
    completed: false,
    createdAt: Date.now(),
  };
}

/**
 * Builds the DOM list item element for a given task.
 * @param {{ id: string, title: string, completed: boolean }} task
 * @returns {HTMLLIElement}
 */
function createTaskElement(task) {
  const listItem = document.createElement('li');
  listItem.className = `task-item${task.completed ? ' is-completed' : ''}`;
  listItem.dataset.taskId = task.id;

  const taskMain = document.createElement('div');
  taskMain.className = 'task-main';

  const checkboxId = `task-check-${task.id}`;
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.id = checkboxId;
  checkbox.className = 'task-checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`);

  const label = document.createElement('label');
  label.className = 'task-text-label';
  label.htmlFor = checkboxId;

  const titleSpan = document.createElement('span');
  titleSpan.className = 'task-title';
  titleSpan.textContent = task.title;

  const statusBadge = document.createElement('span');
  statusBadge.className = 'task-status-badge';
  statusBadge.textContent = task.completed ? 'Completed' : 'Pending';

  label.append(titleSpan, statusBadge);
  taskMain.append(checkbox, label);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'task-delete-btn';
  deleteButton.textContent = 'Delete';
  deleteButton.setAttribute('aria-label', `Delete "${task.title}"`);

  actions.appendChild(deleteButton);
  listItem.append(taskMain, actions);

  return listItem;
}

/**
 * Renders the current task list and empty state visibility.
 */
function renderTasks() {
  if (!elements.taskList || !elements.emptyState) {
    return;
  }

  elements.taskList.innerHTML = '';

  const fragment = document.createDocumentFragment();
  state.tasks.forEach((task) => {
    fragment.appendChild(createTaskElement(task));
  });

  elements.taskList.appendChild(fragment);
  elements.emptyState.hidden = state.tasks.length > 0;

  if (elements.clearCompletedBtn) {
    const hasCompleted = state.tasks.some((task) => task.completed);
    elements.clearCompletedBtn.hidden = !hasCompleted;
  }
}

/**
 * Adds a new task to the top of the list and re-renders.
 * @param {string} title
 */
function addTask(title) {
  const newTask = createTask(title);
  state.tasks.unshift(newTask);
  renderTasks();
}

/**
 * Toggles the completed status of a task by its ID.
 * @param {string} taskId
 */
function toggleTaskCompletion(taskId) {
  const targetTask = state.tasks.find((task) => task.id === taskId);
  if (!targetTask) {
    return;
  }

  targetTask.completed = !targetTask.completed;
  renderTasks();
}

/**
 * Deletes a single task by its ID.
 * @param {string} taskId
 */
function deleteTask(taskId) {
  const previousCount = state.tasks.length;
  state.tasks = state.tasks.filter((task) => task.id !== taskId);

  if (state.tasks.length === previousCount) {
    return;
  }

  renderTasks();
}

/**
 * Removes all tasks marked as completed.
 */
function clearCompletedTasks() {
  const completedCount = state.tasks.filter((task) => task.completed).length;
  if (completedCount === 0) {
    return;
  }

  state.tasks = state.tasks.filter((task) => !task.completed);
  renderTasks();
}

/**
 * Handles checkbox toggle events inside the task list.
 * @param {Event} event
 */
function handleTaskListChange(event) {
  const checkbox = event.target.closest('.task-checkbox');
  if (!checkbox) {
    return;
  }

  const listItem = checkbox.closest('.task-item');
  if (!listItem || !listItem.dataset.taskId) {
    return;
  }

  toggleTaskCompletion(listItem.dataset.taskId);
}

/**
 * Handles delete button clicks inside the task list.
 * @param {MouseEvent} event
 */
function handleTaskListClick(event) {
  const deleteButton = event.target.closest('.task-delete-btn');
  if (!deleteButton) {
    return;
  }

  const listItem = deleteButton.closest('.task-item');
  if (!listItem || !listItem.dataset.taskId) {
    return;
  }

  deleteTask(listItem.dataset.taskId);
}

/**
 * Handles new task form submission.
 * @param {SubmitEvent} event
 */
function handleTaskFormSubmit(event) {
  event.preventDefault();

  const title = elements.taskInput.value.trim();
  if (!title) {
    return;
  }

  addTask(title);
  elements.taskForm.reset();
  elements.taskInput.focus();
}

/**
 * Initializes the application once the DOM is ready.
 */
function initializeApp() {
  if (!hasRequiredElements()) {
    console.error('Task Ledger could not initialize: missing required DOM elements.');
    return;
  }

  elements.taskForm.addEventListener('submit', handleTaskFormSubmit);
  elements.taskList.addEventListener('change', handleTaskListChange);
  elements.taskList.addEventListener('click', handleTaskListClick);

  if (elements.clearCompletedBtn) {
    elements.clearCompletedBtn.addEventListener('click', clearCompletedTasks);
  }

  renderTasks();
}

document.addEventListener('DOMContentLoaded', initializeApp);
