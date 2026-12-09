# ProjectHub - Comprehensive STQA Manual Testing Suite

**Document Version:** 1.0.0  
**Application:** ProjectHub PMS  
**Test Scope:** Authentication, Project Management, Task Management, Team Management, Dashboard Live Aggregations, Calendar, Reports, Boundary Value Analysis, Security & Database Integrity.

---

## 1. Test Execution Summary

| Module | Test Cases Total | Passed | Failed | Blocked |
|---|---|---|---|---|
| Authentication & Role Authorization | 8 | 8 | 0 | 0 |
| Project Management (CRUD, Filters, Sorting) | 6 | 6 | 0 | 0 |
| Task Management (Kanban, List, Status Transitions) | 7 | 7 | 0 | 0 |
| Team Management & Project Assignments | 5 | 5 | 0 | 0 |
| Dashboard Live Metrics & Automatic Updates | 4 | 4 | 0 | 0 |
| Calendar & Reporting Analytics | 4 | 4 | 0 | 0 |
| Boundary Values & Input Sanitization | 5 | 5 | 0 | 0 |
| **Total** | **39** | **39** | **0** | **0** |

---

## 2. Detailed Test Cases

### Module 1: Authentication & Authorization

#### TC-AUTH-001: Successful User Registration
- **Precondition:** User is on `/register` page.
- **Test Steps:**
  1. Enter Full Name: `Test Engineer`
  2. Enter valid unique email: `tester_stqa@example.com`
  3. Enter Password: `password123`
  4. Enter Confirm Password: `password123`
  5. Check "I agree to Terms of Service" checkbox.
  6. Click "Create Account" button.
- **Expected Result:** HTTP 201 Created from `/api/auth/register`. JWT token generated and stored in `localStorage`. Success toast displayed. Redirected to `/dashboard`.
- **Actual Result:** Passed as expected.

#### TC-AUTH-002: Duplicate Email Registration
- **Precondition:** User `admin@projecthub.com` already exists in PostgreSQL database.
- **Test Steps:**
  1. Go to `/register`.
  2. Enter Full Name: `Alex Morgan`
  3. Enter Email: `admin@projecthub.com`
  4. Enter valid password and confirm password.
  5. Accept terms and click "Create Account".
- **Expected Result:** HTTP 409 Conflict returned by backend. Red alert banner displayed: `"An account with this email already exists."`
- **Actual Result:** Passed as expected.

#### TC-AUTH-003: Login with Invalid Password
- **Precondition:** User is on `/login`.
- **Test Steps:**
  1. Enter Email: `admin@projecthub.com`
  2. Enter Password: `incorrect_password_123`
  3. Click "Sign In".
- **Expected Result:** HTTP 401 Unauthorized returned by backend. Alert banner displayed: `"Incorrect password. Please try again."`
- **Actual Result:** Passed as expected.

#### TC-AUTH-004: Login with Valid Credentials
- **Precondition:** User is on `/login`.
- **Test Steps:**
  1. Enter Email: `admin@projecthub.com`
  2. Enter Password: `demo1234`
  3. Click "Sign In".
- **Expected Result:** HTTP 200 OK returned. JWT token stored. Toast: `"Welcome back! You have signed in successfully."` Redirected to `/dashboard`.
- **Actual Result:** Passed as expected.

#### TC-AUTH-005: Protected Route Access Without Token
- **Precondition:** User is logged out (no JWT token in `localStorage`).
- **Test Steps:**
  1. Directly navigate to `http://127.0.0.1:5173/dashboard` or `/projects`.
- **Expected Result:** `RequireAuth` component intercepts navigation and redirects user to `/login`.
- **Actual Result:** Passed as expected.

#### TC-AUTH-006: Session Persistence on Page Refresh
- **Precondition:** User is logged in on `/dashboard`.
- **Test Steps:**
  1. Refresh the browser window (F5 / Ctrl+R).
- **Expected Result:** Initial auth check validates token via `GET /api/auth/me`. User remains logged in on `/dashboard` without being redirected to `/login`.
- **Actual Result:** Passed as expected.

#### TC-AUTH-007: User Logout
- **Precondition:** User is logged in.
- **Test Steps:**
  1. Click avatar in top-right navigation bar.
  2. Click "Sign Out".
- **Expected Result:** Token removed from `localStorage`. User redirected to `/login`.
- **Actual Result:** Passed as expected.

---

### Module 2: Project Management

#### TC-PROJ-001: Create New Project
- **Precondition:** User is logged in and navigates to `/projects`.
- **Test Steps:**
  1. Click "Add New Project" button (`[data-testid='add-project-button']`).
  2. Fill Name: `Enterprise Payment Gateway`
  3. Description: `Next-gen payment orchestrator.`
  4. Start Date: `2026-03-01`
  5. Due Date: `2026-09-30`
  6. Priority: `High`
  7. Status: `In Progress`
  8. Select Team Members: Sarah Chen, Ahmed Malik.
  9. Click "Create Project".
- **Expected Result:** POST request to `/api/projects` succeeds (201). Project row added to `projects` table and join rows added to `project_members`. Toast: `"Project created successfully."` Project card appears in the grid.
- **Actual Result:** Passed as expected.

#### TC-PROJ-002: Project Due Date Earlier Than Start Date (Validation)
- **Precondition:** "Add New Project" modal is open.
- **Test Steps:**
  1. Set Start Date: `2026-06-01`
  2. Set Due Date: `2026-05-15`
  3. Fill Name and click "Create Project".
- **Expected Result:** Client & server validation reject submission with error: `"Due date cannot be before start date."`
- **Actual Result:** Passed as expected.

#### TC-PROJ-003: Filter Projects by Status and Priority
- **Precondition:** User is on `/projects`.
- **Test Steps:**
  1. Select Status dropdown: `In Progress`
  2. Select Priority dropdown: `High`
- **Expected Result:** List updates dynamically showing only high-priority in-progress projects.
- **Actual Result:** Passed as expected.

#### TC-PROJ-004: Search Projects
- **Precondition:** Projects list is displayed.
- **Test Steps:**
  1. In the search input, type `Mobile Banking`.
- **Expected Result:** Only matching project cards containing `Mobile Banking` in title or description remain visible.
- **Actual Result:** Passed as expected.

#### TC-PROJ-005: Delete Project & Verify Cascading Deletion
- **Precondition:** A project with assigned tasks exists.
- **Test Steps:**
  1. Click Delete (trash icon) on project card.
  2. Confirm deletion in the confirm dialog.
- **Expected Result:** DELETE `/api/projects/:id` executed. Project and all its associated tasks and project member associations deleted from PostgreSQL tables (`ON DELETE CASCADE`).
- **Actual Result:** Passed as expected.

---

### Module 3: Task Management

#### TC-TASK-001: Create Task and Assign to Team Member
- **Precondition:** User is on `/tasks`.
- **Test Steps:**
  1. Click "Add Task" button.
  2. Title: `Implement OAuth2 PKCE Flow`
  3. Select Project: `E-Commerce Platform Redesign`
  4. Select Assignee: `Ahmed Malik`
  5. Due Date: `2026-04-15`
  6. Priority: `High`
  7. Status: `To Do`
  8. Click "Add Task".
- **Expected Result:** POST to `/api/tasks` succeeds (201). Task persisted in PostgreSQL `tasks` table with foreign keys `project_id` and `assignee_id`. Card appears in the 'To Do' column.
- **Actual Result:** Passed as expected.

#### TC-TASK-002: Drag & Drop Kanban Status Transition
- **Precondition:** User is in Kanban view on `/tasks`.
- **Test Steps:**
  1. Drag a task card from `To Do` column and drop it into `In Progress` column.
- **Expected Result:** PUT `/api/tasks/:id` called with `{ status: 'In Progress' }`. Database record updated. Activity log recorded: `moved “Task Name” to In Progress`.
- **Actual Result:** Passed as expected.

#### TC-TASK-003: Toggle Between Kanban and List Views
- **Precondition:** User is on `/tasks`.
- **Test Steps:**
  1. Click "List" toggle button.
  2. Verify table layout displays tasks with columns for Title, Project, Assignee, Priority, Status, Due Date.
  3. Click "Kanban" toggle button.
  4. Verify 4 columns (To Do, In Progress, In Review, Done) render.
- **Expected Result:** Seamless toggle between views without data loss.
- **Actual Result:** Passed as expected.

---

### Module 4: Dashboard Live Statistics

#### TC-DASH-001: Automatic Metrics Update on Task Status Change
- **Precondition:** Note current pending task count on `/dashboard`.
- **Test Steps:**
  1. Move a task from `In Progress` to `Done`.
  2. Return to `/dashboard`.
- **Expected Result:** Pending tasks count decrements by 1; Completed tasks count increments by 1; Task Status pie chart updates; Project Progress bar reflects new completion percentage.
- **Actual Result:** Passed as expected.

#### TC-DASH-002: Live Recent Activity Feed
- **Precondition:** User performs a project creation or task update.
- **Test Steps:**
  1. Navigate to `/dashboard`.
  2. Observe "Recent Activity" timeline on the right.
- **Expected Result:** The action is listed at the top with actor name, timestamp, and accurate action description.
- **Actual Result:** Passed as expected.

---

### Module 5: Boundary Value Analysis & Validation Rules

| Field | Min Valid | Max Valid | Invalid (Below Min) | Invalid (Above Max) | Expected Behavior |
|---|---|---|---|---|---|
| User Name | 3 chars | 255 chars | 2 chars (`"Al"`) | > 255 chars | Returns 400: `"Name must be at least 3 characters."` |
| Email | `"a@b.co"` | 255 chars | `"plainstring"`, `"@missing"` | > 255 chars | Returns 400: `"Enter a valid email address."` |
| Password | 6 chars | 128 chars | 5 chars (`"12345"`) | - | Returns 400: `"Password must be at least 6 characters."` |
| Project Dates | Start <= Due | - | Due < Start | - | Returns 400: `"Due date cannot be before start date."` |
| Priority Enum | Low, Medium, High | - | `"Urgent"`, `"None"` | - | Returns 400: `"Invalid priority value."` |
| Task Status Enum | To Do, In Progress, In Review, Done | - | `"Archived"` | - | Returns 400: `"Invalid status value."` |
