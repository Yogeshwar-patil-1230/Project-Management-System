# ProjectHub - AI-Assisted Testing Guide

This guide is formatted specifically to enable automated AI test generation agents and STQA models to understand application behavior, invariants, state machines, and boundary constraints.

---

## 1. Domain Entities & State Machines

### 1.1 Project Status Transition Machine
Allowed statuses: `['Not Started', 'In Progress', 'Completed', 'On Hold']`
- **Initial Status on Creation:** `Not Started` or `In Progress`.
- **Completion Invariant:** When a project status becomes `Completed`, the progress calculation returns 100% and it is excluded from active project lists in calendar views.
- **Cascading Invariant:** Deleting a project automatically deletes all child tasks and removes all associations from `project_members`.

### 1.2 Task Status Transition Machine
Allowed statuses: `['To Do', 'In Progress', 'In Review', 'Done']`
- **Linear Path:** `To Do` ➔ `In Progress` ➔ `In Review` ➔ `Done` (Direct jumps between any two statuses are also permitted via Kanban drag & drop).
- **Overdue Invariant:** A task is flagged as **Overdue** if and only if:
  `due_date < CURRENT_DATE AND status != 'Done'`.
- **Null Assignee Invariant:** A task's `assignee_id` may be `NULL` (unassigned). When the assigned team member is deleted, `assignee_id` automatically transitions to `NULL` (`ON DELETE SET NULL`), preserving the task.

---

## 2. Validation & Business Rule Matrix

| Field | Rule / Regular Expression | Error Message on Failure |
|---|---|---|
| `name` (User / Member) | Length >= 3, trimmed string | `"Name must be at least 3 characters."` |
| `email` | `^[^\s@]+@[^\s@]+\.[^\s@]+$` | `"Enter a valid email address."` |
| `email` (Uniqueness) | `LOWER(email)` unique across DB | `"An account with this email already exists."` |
| `password` | String length >= 6 | `"Password must be at least 6 characters."` |
| `startDate` & `dueDate` | ISO string format `YYYY-MM-DD` | `"Start date is required."` / `"Due date is required."` |
| Date Order | `dueDate >= startDate` | `"Due date cannot be before start date."` |
| `priority` | One of `['Low', 'Medium', 'High']` | `"Invalid priority value."` |
| `status` (Project) | One of `['Not Started', 'In Progress', 'Completed', 'On Hold']` | `"Invalid status value."` |
| `status` (Task) | One of `['To Do', 'In Progress', 'In Review', 'Done']` | `"Invalid status value."` |

---

## 3. UI Element Locators for AI Test Runners

| Screen | Target Action / Element | CSS / XPath Selector |
|---|---|---|
| `/login` | Email input | `[data-testid='login-email-input']` |
| `/login` | Password input | `[data-testid='login-password-input']` |
| `/login` | Submit button | `[data-testid='login-submit-button']` |
| `/login` | Demo credentials fill | `[data-testid='login-fill-demo-button']` |
| `/register` | Full Name input | `[data-testid='register-name-input']` |
| `/register` | Email input | `[data-testid='register-email-input']` |
| `/register` | Password input | `[data-testid='register-password-input']` |
| `/register` | Confirm Password input | `[data-testid='register-confirm-input']` |
| `/register` | Terms checkbox | `[data-testid='register-terms-checkbox']` |
| `/register` | Submit button | `[data-testid='register-submit-button']` |
| `/dashboard` | Total Projects Stat Card | `[data-testid='stat-total-projects']` |
| `/dashboard` | Active Projects Stat Card | `[data-testid='stat-active-projects']` |
| `/dashboard` | Completed Projects Stat Card | `[data-testid='stat-completed-projects']` |
| `/dashboard` | Pending Tasks Stat Card | `[data-testid='stat-pending-tasks']` |
| `/dashboard` | Overdue Tasks Stat Card | `[data-testid='stat-overdue-tasks']` |
| `/projects` | Add New Project button | `[data-testid='add-project-button']` |
| `/projects` | Projects search input | `[data-testid='projects-search-input']` |
| `/projects` | Status filter dropdown | `[data-testid='projects-status-filter']` |
| `/projects` | Priority filter dropdown | `[data-testid='projects-priority-filter']` |
| `/projects` | Sort dropdown | `[data-testid='projects-sort-by']` |
| `ProjectModal` | Project Name input | `[data-testid='project-name-input']` |
| `ProjectModal` | Project Description input | `[data-testid='project-desc-input']` |
| `ProjectModal` | Start Date input | `[data-testid='project-start-date-input']` |
| `ProjectModal` | Due Date input | `[data-testid='project-due-date-input']` |
| `ProjectModal` | Priority select | `[data-testid='project-priority-select']` |
| `ProjectModal` | Status select | `[data-testid='project-status-select']` |
| `ProjectModal` | Submit modal button | `[data-testid='project-submit-button']` |
| `/tasks` | Add Task button | `[data-testid='add-task-button']` |
| `/tasks` | Tasks search input | `[data-testid='tasks-search-input']` |
| `/tasks` | Kanban view button | `[data-testid='tasks-kanban-toggle']` |
| `/tasks` | List view button | `[data-testid='tasks-list-toggle']` |
| `TaskModal` | Task Title input | `[data-testid='task-title-input']` |
| `TaskModal` | Task Project select | `[data-testid='task-project-select']` |
| `TaskModal` | Task Assignee select | `[data-testid='task-assignee-select']` |
| `TaskModal` | Task Due Date input | `[data-testid='task-due-date-input']` |
| `TaskModal` | Task Priority select | `[data-testid='task-priority-select']` |
| `TaskModal` | Task Status select | `[data-testid='task-status-select']` |
| `TaskModal` | Submit task button | `[data-testid='task-submit-button']` |
| `/team` | Add Team Member button | `[data-testid='add-member-button']` |
| `/team` | Team search input | `[data-testid='team-search-input']` |
| `MemberModal` | Member Name input | `[data-testid='member-name-input']` |
| `MemberModal` | Member Email input | `[data-testid='member-email-input']` |
| `MemberModal` | Member Role select | `[data-testid='member-role-select']` |
| `MemberModal` | Submit member button | `[data-testid='member-submit-button']` |
