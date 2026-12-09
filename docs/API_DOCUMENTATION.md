# ProjectHub REST API Documentation

This document describes the complete REST API for the **ProjectHub – Project Management System**, backed by Node.js, Express.js, and PostgreSQL.

---

## 1. Base URL & Authentication

- **Base URL:** `http://localhost:5000/api`
- **Vite Proxy Path:** `/api` (automatically routed to port 5000 during frontend development)
- **Authentication Scheme:** JWT (JSON Web Token) via standard Bearer token header:
  ```http
  Authorization: Bearer <jwt_token>
  ```
- **Password Protection:** Passwords securely hashed with `bcryptjs` (salt rounds: 10).
- **SQL Protection:** All database operations utilize parameterized queries ($1, $2) to completely eliminate SQL injection vectors.

---

## 2. API Endpoints Overview

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | System & PostgreSQL connection status |
| `POST` | `/auth/register` | Public | Register new user account |
| `POST` | `/auth/login` | Public | Authenticate user & receive JWT |
| `GET` | `/auth/me` | Protected | Get authenticated user profile |
| `POST` | `/auth/forgot-password` | Public | Request password reset |
| `POST` | `/auth/reset-password` | Public | Reset account password |
| `PUT` | `/auth/profile` | Protected | Update profile (name, email, phone, role) |
| `POST` | `/auth/change-password` | Protected | Change account password |
| `POST` | `/auth/logout` | Protected | Logout user session |
| `GET` | `/projects` | Protected | List projects with search, filter, and sort |
| `GET` | `/projects/:id` | Protected | Get project details & associated tasks |
| `POST` | `/projects` | Protected | Create new project & assign members |
| `PUT` | `/projects/:id` | Protected | Update project details & member assignments |
| `DELETE` | `/projects/:id` | Protected | Delete project (cascades to tasks) |
| `GET` | `/tasks` | Protected | List tasks with filters & sorting |
| `GET` | `/tasks/:id` | Protected | Get task details |
| `POST` | `/tasks` | Protected | Create new task |
| `PUT` | `/tasks/:id` | Protected | Update task status, assignee, or details |
| `DELETE` | `/tasks/:id` | Protected | Delete task |
| `GET` | `/team` | Protected | List all team members & project assignments |
| `GET` | `/team/:id` | Protected | Get member details |
| `POST` | `/team` | Protected | Add new team member |
| `PUT` | `/team/:id` | Protected | Update team member |
| `PUT` | `/team/:id/projects` | Protected | Assign projects to team member |
| `DELETE` | `/team/:id` | Protected | Remove team member |
| `GET` | `/dashboard/stats` | Protected | Live aggregated database statistics |
| `GET` | `/reports` | Protected | Comprehensive project progress & workload |
| `GET` | `/activities` | Protected | Recent system activity audit log |
| `POST` | `/activities` | Protected | Manually record activity log |

---

## 3. Data Models & Schemas

### User
```json
{
  "id": "u-1795027390802-dgli",
  "name": "Alex Morgan",
  "email": "admin@projecthub.com",
  "role": "Product Owner",
  "phone": "+1 (555) 010-2233"
}
```

### Project
```json
{
  "id": "p1",
  "name": "E-Commerce Platform Redesign",
  "description": "Complete redesign of customer platform...",
  "startDate": "2026-01-01",
  "dueDate": "2026-06-30",
  "priority": "High",
  "status": "In Progress",
  "memberIds": ["m1", "m3", "m5", "m2"],
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

### Task
```json
{
  "id": "t1",
  "title": "Design new checkout flow",
  "description": "Create high-fidelity mockups...",
  "projectId": "p1",
  "assigneeId": "m5",
  "startDate": "2026-01-10",
  "dueDate": "2026-02-15",
  "priority": "High",
  "status": "In Review",
  "createdAt": "2026-01-10T00:00:00.000Z"
}
```

### Team Member
```json
{
  "id": "m1",
  "name": "Sarah Chen",
  "email": "sarah.chen@projecthub.com",
  "role": "Project Manager",
  "department": "Management",
  "phone": "+1 (555) 101-2001",
  "color": "#2563eb",
  "joinedDate": "2025-01-15",
  "projectIds": ["p1", "p2", "p5"]
}
```

---

## 4. Response Codes & Error Structure

All error responses adhere to the unified format:
```json
{
  "success": false,
  "message": "Specific, actionable error description.",
  "errors": {
    "field": "Validation message"
  }
}
```

- **`200 OK`**: Successful request execution.
- **`201 Created`**: Resource created successfully.
- **`400 Bad Request`**: Validation failed (e.g. invalid email format, due date earlier than start date).
- **`401 Unauthorized`**: Missing, invalid, or expired JWT token.
- **`403 Forbidden`**: Role authorization insufficient.
- **`404 Not Found`**: Target resource does not exist.
- **`409 Conflict`**: Unique constraint violation (e.g. duplicate email address).
- **`500 Internal Server Error`**: Unhandled server exception.
