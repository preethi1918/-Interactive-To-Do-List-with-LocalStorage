'use strict';

/**
 * Task Ledger — Interactive To-Do List Application
 * Manages task creation, completion, deletion, filtering, and LocalStorage persistence.
 */

const STORAGE_KEY = 'task_ledger_tasks_v1';
const MAX_TASK_LENGTH = 160;
const FEEDBACK_TIMEOUT_MS = 3500;
const VALID_FILTERS = new Set(['all', 'pending', 'completed']);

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
  progressTrack: document.getElementById('progress-track'),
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
 * Computes summary counts and completion percentage for a task array.
 * @param {Array<{ completed: boolean }>} tasks
 * @returns {{ total: number, completed: number, pending: number, percentage: number }}
 */
function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return { total, completed, pending, percentage };
}

/**
 * Updates the Total, Pending, Completed counters and progress bar.
 */
function updateTaskSummary() {
  const { total, completed, pending, percentage } = getTaskStats(state.tasks);

  if (elements.totalCount) {
    elements.totalCount.textContent = String(total);
  }
  if (elements.pendingCount) {
    elements.pendingCount.textContent = String(pending);
  }
  if (elements.completedCount) {
    elements.completedCount.textContent = String(completed);
  }
  if (elements.progressTrack) {
    elements.progressTrack.setAttribute('aria-valuenow', String(percentage));
  }
  if (elements.progressFill) {
    elements.progressFill.style.width = `${percentage}%`;
  }
  if (elements.progressText) {
    elements.progressText.textContent = `${percentage}% complete`;
  }
}

/**
 * Returns tasks matching the currently selected filter.
 * @returns {Array<{ id: string, title: string, completed: boolean, createdAt: number }>}
 */
function getFilteredTasks() {
  if (state.filter === 'pending') {
    return state.tasks.filter((task) => !task.completed);
  }
  if (state.filter === 'completed') {
    return state.tasks.filter((task) => task.completed);
  }
  return state.tasks;
}

/**
 * Syncs filter button visual state and aria-pressed attributes with state.filter.
 */
function updateFilterButtonsUI() {
  elements.filterButtons.forEach((button) => {
    const isSelected = button.dataset.filter === state.filter;
    button.classList.toggle('is-active', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
}

/**
 * Updates the active filter state and filter button UI, then re-renders.
 * @param {string} nextFilter
 */
function setActiveFilter(nextFilter) {
  if (!VALID_FILTERS.has(nextFilter) || state.filter === nextFilter) {
    return;
  }

  state.filter = nextFilter;
  updateFilterButtonsUI();
  renderTasks();
}

/**
 * Returns contextual empty-state copy based on total tasks and active filter.
 * @returns {{ title: string, message: string }}
 */
function getEmptyStateContent() {
  if (state.tasks.length === 0) {
    return {
      title: 'No tasks yet',
      message:
        'Add your first task above to get started. Your list is saved automatically in your browser.',
    };
  }

  if (state.filter === 'pending') {
    return {
      title: 'All caught up',
      message: 'Every task on your list is completed. Add a new task or switch to All to review.',
    };
  }

  if (state.filter === 'completed') {
    return {
      title: 'No completed tasks yet',
      message: 'Check off a pending task to track your completed progress here.',
    };
  }

  return {
    title: 'No matching tasks',
    message: 'Try switching filters or adding a new task.',
  };
}

/**
 * Updates empty state visibility and contextual messaging.
 * @param {number} visibleCount
 */
function updateEmptyState(visibleCount) {
  if (!elements.emptyState) {
    return;
  }

  elements.emptyState.hidden = visibleCount > 0;
  if (visibleCount > 0) {
    return;
  }

  const { title, message } = getEmptyStateContent();
  if (elements.emptyStateTitle) {
    elements.emptyStateTitle.textContent = title;
  }
  if (elements.emptyStateMessage) {
    elements.emptyStateMessage.textContent = message;
  }
}

/**
 * Renders the filtered task list and empty state visibility.
 */
function renderTasks() {
  if (!elements.taskList || !elements.emptyState) {
    return;
  }

  const visibleTasks = getFilteredTasks();
  elements.taskList.innerHTML = '';

  const fragment = document.createDocumentFragment();
  visibleTasks.forEach((task) => {
    fragment.appendChild(createTaskElement(task));
  });

  elements.taskList.appendChild(fragment);
  updateEmptyState(visibleTasks.length);

  if (elements.clearCompletedBtn) {
    const hasCompleted = state.tasks.some((task) => task.completed);
    elements.clearCompletedBtn.hidden = !hasCompleted;
  }

  updateTaskSummary();
}

/**
 * Displays a temporary status banner to give clear action feedback.
 * @param {string} message
 * @param {'success' | 'danger' | 'info'} [tone]
 */
function showFeedback(message, tone = 'info') {
  if (!elements.feedbackBanner) {
    return;
  }

  if (state.feedbackTimer) {
    window.clearTimeout(state.feedbackTimer);
  }

  elements.feedbackBanner.className = `feedback-banner is-${tone}`;
  elements.feedbackBanner.textContent = message;
  elements.feedbackBanner.hidden = false;

  state.feedbackTimer = window.setTimeout(() => {
    elements.feedbackBanner.hidden = true;
    elements.feedbackBanner.textContent = '';
    state.feedbackTimer = null;
  }, FEEDBACK_TIMEOUT_MS);
}

/**
 * Validates raw task input before creating a task.
 * @param {string} rawValue
 * @returns {{ valid: boolean, value?: string, message?: string }}
 */
function validateTaskInput(rawValue) {
  const trimmed = typeof rawValue === 'string' ? rawValue.trim() : '';

  if (!trimmed) {
    return {
      valid: false,
      message: 'Please enter a task description before adding.',
    };
  }

  if (trimmed.length > MAX_TASK_LENGTH) {
    return {
      valid: false,
      message: `Tasks must be ${MAX_TASK_LENGTH} characters or fewer.`,
    };
  }

  return {
    valid: true,
    value: trimmed,
  };
}

/**
 * Shows an inline validation error on the task input.
 * @param {string} message
 */
function showInputError(message) {
  elements.taskInput.classList.add('is-invalid');
  elements.taskInput.setAttribute('aria-invalid', 'true');
  elements.taskError.textContent = message;
  elements.taskError.hidden = false;
}

/**
 * Clears any active inline validation error on the task input.
 */
function clearInputError() {
  elements.taskInput.classList.remove('is-invalid');
  elements.taskInput.removeAttribute('aria-invalid');
  elements.taskError.textContent = '';
  elements.taskError.hidden = true;
}

/**
 * Checks whether browser LocalStorage is accessible.
 * @returns {boolean}
 */
function isLocalStorageAvailable() {
  try {
    const testKey = '__task_ledger_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Serializes and saves tasks to browser LocalStorage.
 * @param {Array<{ id: string, title: string, completed: boolean, createdAt: number }>} tasks
 * @returns {boolean}
 */
function saveTasksToStorage(tasks) {
  if (!isLocalStorageAvailable()) {
    return false;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error('Failed to save tasks to LocalStorage:', error);
    showFeedback('Unable to save tasks to browser storage.', 'danger');
    return false;
  }
}

/**
 * Validates and normalizes a raw task record loaded from LocalStorage.
 * @param {unknown} item
 * @returns {{ id: string, title: string, completed: boolean, createdAt: number } | null}
 */
function normalizeStoredTask(item) {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const title = typeof item.title === 'string' ? item.title.trim() : '';
  if (!title) {
    return null;
  }

  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id : generateTaskId(),
    title: title.slice(0, MAX_TASK_LENGTH),
    completed: Boolean(item.completed),
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
  };
}

/**
 * Loads saved tasks from browser LocalStorage on startup.
 * @returns {Array<{ id: string, title: string, completed: boolean, createdAt: number }>}
 */
function loadTasksFromStorage() {
  if (!isLocalStorageAvailable()) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map(normalizeStoredTask).filter(Boolean);
  } catch (error) {
    console.error('Failed to load tasks from LocalStorage:', error);
    showFeedback('Saved tasks could not be read from browser storage.', 'danger');
    return [];
  }
}

/**
 * Adds a new task to the top of the list, saves to storage, and re-renders.
 * @param {string} title
 */
function addTask(title) {
  const newTask = createTask(title);
  state.tasks.unshift(newTask);

  const switchedFromCompleted = state.filter === 'completed';
  if (switchedFromCompleted) {
    state.filter = 'all';
    updateFilterButtonsUI();
  }

  const saved = saveTasksToStorage(state.tasks);
  renderTasks();

  if (!saved) {
    showFeedback(`Added "${newTask.title}" (not saved to browser storage).`, 'info');
    return;
  }

  showFeedback(
    switchedFromCompleted
      ? `Added "${newTask.title}" and switched view to All tasks.`
      : `Added "${newTask.title}".`,
    'success'
  );
}

/**
 * Toggles the completed status of a task by its ID and persists the update.
 * @param {string} taskId
 */
function toggleTaskCompletion(taskId) {
  const targetTask = state.tasks.find((task) => task.id === taskId);
  if (!targetTask) {
    showFeedback('Could not find that task to update.', 'danger');
    return;
  }

  targetTask.completed = !targetTask.completed;
  saveTasksToStorage(state.tasks);
  renderTasks();
  showFeedback(
    targetTask.completed
      ? `Completed "${targetTask.title}".`
      : `Marked "${targetTask.title}" as pending.`,
    targetTask.completed ? 'success' : 'info'
  );
}

/**
 * Deletes a single task by its ID and persists the updated list.
 * @param {string} taskId
 */
function deleteTask(taskId) {
  const targetTask = state.tasks.find((task) => task.id === taskId);
  if (!targetTask) {
    showFeedback('Could not find that task to delete.', 'danger');
    return;
  }

  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  saveTasksToStorage(state.tasks);
  renderTasks();
  showFeedback(`Deleted "${targetTask.title}".`, 'danger');
}

/**
 * Removes all tasks marked as completed and persists the updated list.
 */
function clearCompletedTasks() {
  const completedCount = state.tasks.filter((task) => task.completed).length;
  if (completedCount === 0) {
    return;
  }

  state.tasks = state.tasks.filter((task) => !task.completed);
  saveTasksToStorage(state.tasks);
  renderTasks();
  showFeedback(
    `Cleared ${completedCount} completed ${completedCount === 1 ? 'task' : 'tasks'}.`,
    'danger'
  );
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
 * Handles live input updates to clear stale validation errors.
 */
function handleTaskInputChange() {
  if (!elements.taskError.hidden && elements.taskInput.value.trim().length > 0) {
    clearInputError();
  }
}

/**
 * Handles new task form submission.
 * @param {SubmitEvent} event
 */
function handleTaskFormSubmit(event) {
  event.preventDefault();

  try {
    const validation = validateTaskInput(elements.taskInput.value);
    if (!validation.valid) {
      showInputError(validation.message);
      elements.taskInput.focus();
      return;
    }

    clearInputError();
    addTask(validation.value);
    elements.taskForm.reset();
    elements.taskInput.focus();
  } catch (error) {
    console.error('Failed to add task:', error);
    showFeedback('Something went wrong while adding the task. Please try again.', 'danger');
  }
}

/**
 * Keeps task state in sync if LocalStorage changes in another browser tab.
 * @param {StorageEvent} event
 */
function handleStorageSync(event) {
  if (event.key !== STORAGE_KEY) {
    return;
  }

  state.tasks = loadTasksFromStorage();
  renderTasks();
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
  elements.taskInput.addEventListener('input', handleTaskInputChange);
  elements.taskList.addEventListener('change', handleTaskListChange);
  elements.taskList.addEventListener('click', handleTaskListClick);

  elements.filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setActiveFilter(button.dataset.filter || 'all');
    });
  });

  if (elements.clearCompletedBtn) {
    elements.clearCompletedBtn.addEventListener('click', clearCompletedTasks);
  }

  if (typeof window.addEventListener === 'function') {
    window.addEventListener('storage', handleStorageSync);
  }

  state.tasks = loadTasksFromStorage();
  renderTasks();
}

document.addEventListener('DOMContentLoaded', initializeApp);
