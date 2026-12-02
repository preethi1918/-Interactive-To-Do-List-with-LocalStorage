# Task Ledger — Interactive To-Do List

A simple, clean, and responsive To-Do List web application built with **HTML5, CSS3, Vanilla JavaScript, and Browser LocalStorage**. Designed around a calm, human-centered Green and Red colour palette, it helps users add, complete, filter, and manage daily tasks without external frameworks or dependencies.

## Features

- **Add Tasks:** Quickly add tasks up to 160 characters from the input form.
- **Input Validation:** Blocks empty or whitespace-only submissions and over-length tasks with inline error feedback.
- **Complete & Pending Toggle:** Mark tasks completed or revert them to pending via accessible checkboxes.
- **Delete & Bulk Clear:** Remove individual tasks or clear all completed tasks in one action.
- **LocalStorage Persistence:** Automatically saves tasks under `task_ledger_tasks_v1` and restores them after page refreshes or across browser tabs (`storage` event sync).
- **Task Filters:** Switch seamlessly between **All**, **Pending**, and **Completed** views.
- **Live Counters & Progress Bar:** Track **Total**, **Pending**, and **Completed** task counts alongside an accessible progress bar (`role="progressbar"`).
- **Contextual Empty States & Feedback:** Displays helpful empty-state messages for each filter view and clear status feedback banners for every user action.
- **Responsive & Accessible Layout:** Adapts cleanly across desktop, tablet, and mobile screens (`<= 600px` and `<= 380px`) with keyboard focus indicators and reduced-motion support.

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Semantic page layout and accessible controls |
| CSS3 | Custom properties, card layout, subtle transitions, and responsive breakpoints |
| Vanilla JavaScript | DOM manipulation, input validation, filtering, and error handling |
| Browser LocalStorage | Persistent client-side storage across refreshes |
| Git & GitHub | Structured commit history and repository hosting |

## Colour Palette

| Role | Hex |
|---|---|
| Primary Green | `#315C45` |
| Secondary Green | `#527B60` |
| Action Red | `#B94B4B` |
| Background | `#F5F6F1` |
| Card Background | `#FFFFFF` |
| Main Text | `#29372F` |
| Secondary Text | `#777F78` |

## Project Structure

```text
interactive-todo-list/
│
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── .gitignore
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/preethi1918/-Interactive-To-Do-List-with-LocalStorage.git
```

### 2. Navigate to the project folder

```bash
cd -Interactive-To-Do-List-with-LocalStorage
```

### 3. Open the project

Open `index.html` directly in your browser, or serve the folder locally with any static server (such as the VS Code Live Server extension).

## How It Works

1. Type a task into the **New Task** input field and click **Add Task** (or press `Enter`).
2. Empty or whitespace-only inputs trigger an inline validation error without creating blank items.
3. Check the checkbox next to any task to mark it as **Completed** (or uncheck to return it to **Pending**).
4. Filter your list using **All**, **Pending**, or **Completed**.
5. Click **Delete** on an item to remove it, or **Clear Completed** to remove all completed tasks at once.
6. Refresh or close and reopen the page—your tasks and completion states remain preserved in LocalStorage.

## LocalStorage Details

Tasks are stored in `window.localStorage` under the key `task_ledger_tasks_v1` as JSON objects with:
- `id` — unique task identifier
- `title` — trimmed task text
- `completed` — boolean completion status
- `createdAt` — creation timestamp

Malformed records or unavailable storage are handled gracefully without crashing the UI.

## Author

**Preethi Ravi**

Artificial Intelligence and Data Science Student

GitHub: [preethi1918](https://github.com/preethi1918)
