<<<<<<< HEAD
# ProjectHub – Full-Stack Project Management System

A production-grade, full-stack Project Management System built with **React + TypeScript** on the frontend, **Node.js + Express** on the backend, and **PostgreSQL** for relational data persistence.

> **Visual Design Guarantee:** 100% of the existing UI/UX, components, typography, layout, themes, and responsiveness have been preserved exactly as designed. All mock and localStorage handlers have been replaced with real PostgreSQL REST operations.

---

## 🏗️ Architecture & Technology Stack

- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS v4, Lucide React, Recharts, Framer Motion.
- **Backend:** Node.js, Express.js REST API with modular routing.
- **Database:** PostgreSQL with full relational integrity, foreign key cascading, check constraints, and performance indexes.
- **Security:** Bcrypt password hashing (10 salt rounds), JSON Web Tokens (JWT) for stateless session authentication, parameterized SQL queries preventing SQL Injection.
- **STQA Testing Suite:** Automated API tests, Database integrity tests, Concurrency benchmarks, Selenium automation script, and complete Postman Collection (v2.1).

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js:** v20+ (with npm)
- **PostgreSQL:** v14+ (running on port `5433` or standard `5432`)

### 2. Database & Backend Configuration
In `server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# PostgreSQL Database Configuration
DB_HOST=127.0.0.1
DB_PORT=5433
DB_USER=postgres
DB_PASSWORD=
DB_NAME=projecthub_db

# JWT Configuration
JWT_SECRET=projecthub_super_secret_jwt_key_2026_stqa_production_grade
JWT_EXPIRES_IN=7d
```

### 3. Install Dependencies & Initialize Database
```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Run database migration & seed initial data
npm run seed

# 3. Start backend server
npm start
```
*Backend runs on `http://localhost:5000`.*  
*Health Check: `http://localhost:5000/api/health`.*

### 4. Start the Frontend Application
In a separate terminal:
```bash
cd ..
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173` (proxies `/api` directly to backend).*

### 5. Default Credentials
- **Admin / Demo Account:**
  - **Email:** `admin@projecthub.com`
  - **Password:** `demo1234`
- Or click the **Demo account: admin@projecthub.com / demo1234 — click to autofill** button on the Login page!

---

## 🧪 STQA Testing Suite Execution

### 1. Comprehensive REST API Test Suite (14 Tests)
```bash
cd server
node test/api-test.js
```
*Verifies registration, duplicate email rejection, invalid password rejection, JWT validation, /auth/me, projects CRUD, tasks CRUD, team CRUD, dashboard statistics, reports, and cascade cleanups.*

### 2. Database Integrity & Constraints Test Suite (6 Tests)
```bash
cd server
node test/db-test.js
```
*Verifies table schemas, unique constraints, foreign key cascading (`ON DELETE CASCADE`, `ON DELETE SET NULL`), check constraints, and index verification.*

### 3. Performance & Concurrency Benchmark
```bash
cd server
node test/performance-test.js
```
*Simulates 150 concurrent requests across endpoints and measures throughput (RPS), p50, p95, and p99 response times.*

### 4. Selenium End-to-End Automation
```bash
python tests/selenium/test_projecthub.py
```
*Automates login, validation banners, project creation via modal, search, task view toggling, and page navigation with session persistence.*

### 5. Postman Collection
Import `docs/ProjectHub_Postman_Collection.json` into Postman to run the full collection with automated assertion scripts.

---

## 📁 Repository Structure

```
projecthub/
├── docs/                               # STQA Documentation
│   ├── API_DOCUMENTATION.md            # REST API endpoint specifications
│   ├── ProjectHub_Postman_Collection.json # Postman v2.1 export
│   ├── STQA_MANUAL_TESTING.md          # 39 manual test cases with BVA
│   ├── SECURITY_TESTING.md             # Security & vulnerability analysis
│   └── AI_ASSISTED_TESTING_GUIDE.md    # Machine-readable test guide
├── server/                             # Node.js + Express Backend
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                   # PostgreSQL connection pool & helpers
│   │   │   └── schema.sql              # DDL schema, constraints & indexes
│   │   ├── middleware/
│   │   │   ├── auth.js                 # JWT & RBAC middleware
│   │   │   ├── validate.js             # Input sanitization
│   │   │   └── errorHandler.js         # Centralized error handler
│   │   ├── routes/
│   │   │   ├── auth.js                 # Authentication & profile routes
│   │   │   ├── projects.js             # Projects CRUD & members join
│   │   │   ├── tasks.js                # Tasks CRUD & assignments
│   │   │   ├── team.js                 # Team member management
│   │   │   ├── dashboard.js            # Live PostgreSQL dashboard stats
│   │   │   ├── reports.js              # Comprehensive reports & workload
│   │   │   └── activities.js           # Audit logs & event feed
│   │   ├── scripts/
│   │   │   └── seed.js                 # Database seeder
│   │   ├── app.js                      # Express application
│   │   └── server.js                   # Server entrypoint
│   └── test/
│       ├── api-test.js                 # 14 API automated tests
│       ├── db-test.js                  # 6 DB integrity tests
│       └── performance-test.js         # Concurrency benchmark
├── src/                                # Existing React + TypeScript Frontend
│   ├── components/                     # Unchanged visual components & modals
│   ├── lib/
│   │   ├── api.ts                      # Fetch client with JWT handling
│   │   ├── store.tsx                   # Central reactive state backed by PostgreSQL
│   │   ├── types.ts                    # TypeScript data models
│   │   └── utils.ts                    # Formatting & utility helpers
│   ├── pages/                          # Unchanged UI pages
│   ├── App.tsx                         # App routes & auth guards
│   └── main.tsx                        # React DOM entrypoint
├── tests/
│   └── selenium/
│       └── test_projecthub.py          # Selenium automated UI tests
└── package.json
```
=======
# Project-Management-System
Data-driven Project Management System powered by PostgreSQL . Features relational data modeling, real-time KPI &amp; workload analytics, sprint reporting dashboards, Python Selenium automation, and quantitative latency/concurrency benchmarking.
>>>>>>> 37f18c187ea6a1e427ce09cfd98742b29a16bc9d
