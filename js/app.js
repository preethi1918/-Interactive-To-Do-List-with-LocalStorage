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
 * Renders the current task list and empty state visibility.
 */
function renderTasks() {
  if (!elements.taskList || !elements.emptyState) {
    return;
  }

  elements.taskList.innerHTML = '';
  elements.emptyState.hidden = state.tasks.length > 0;
}

/**
 * Initializes the application once the DOM is ready.
 */
function initializeApp() {
  if (!hasRequiredElements()) {
    console.error('Task Ledger could not initialize: missing required DOM elements.');
    return;
  }

  renderTasks();
}

document.addEventListener('DOMContentLoaded', initializeApp);
