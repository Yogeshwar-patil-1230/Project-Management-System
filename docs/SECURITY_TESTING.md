# ProjectHub - Security & Vulnerability Assessment Report

**System:** ProjectHub PMS  
**Backend:** Node.js, Express.js  
**Database:** PostgreSQL  
**Authentication Standard:** JSON Web Token (JWT) + Bcrypt  

---

## 1. Security Architecture Summary

ProjectHub implements multi-layered defense-in-depth:

```
[ Client Browser / STQA Tools ]
         │
         ▼  (HTTPS / CORS restricted)
[ Express Middleware Layer ]
    ├── CORS Validation (Methods & Headers whitelisting)
    ├── JSON Body Size Limits (10MB payload max - DoS mitigation)
    ├── Input Sanitization & Format Validation (Regex + Type Checking)
    ├── JWT Authentication Guard (Bearer token signature & expiration)
    └── Role-Based Access Control (RBAC middleware)
         │
         ▼
[ Parameterized Query Layer ($1, $2) ]
         │  (Zero string interpolation in SQL)
         ▼
[ PostgreSQL 18 Engine ]
    ├── Foreign Key Cascades & Constraints
    ├── Strict Column Types & CHECK Constraints
    └── Indexed Unique Constraints
```

---

## 2. Security Test Matrix & Verification

### 2.1 Password Hashing & Storage
- **Mechanism:** `bcryptjs` with salt rounds = 10.
- **Verification:**
  - Raw passwords are never written to disk, database, or console logs.
  - Rainbow table attacks are neutralized by unique per-password cryptographic salts.
  - SQL verification: `SELECT password_hash FROM users;` returns 60-character bcrypt strings starting with `$2a$10$`.

### 2.2 SQL Injection Protection
- **Mechanism:** Parameterized queries across all endpoints (`pg.query(text, params)`).
- **Test Payloads Tested:**
  ```sql
  ' OR '1'='1
  admin' --
  '; DROP TABLE users; --
  " UNION SELECT null, username, password FROM users --
  ```
- **Result:** **PASSED**. PostgreSQL safely treats all injection strings as literal string parameters in query execution plans. Tables remain unmodified and no unauthorized data is returned.

### 2.3 JWT Expiration & Tamper Resistance
- **Signature Algorithm:** HMAC-SHA256 with strong server-side secret (`JWT_SECRET`).
- **Token Verification:**
  - Altering payload or header fails signature verification immediately (`INVALID_TOKEN`, 401).
  - Expired tokens are rejected with `TOKEN_EXPIRED` (401), enforcing re-authentication.

### 2.4 CORS Configuration
- **Policy:** Configured with explicit `allowedHeaders` (`Content-Type`, `Authorization`) and `methods` (`GET`, `POST`, `PUT`, `DELETE`, `OPTIONS`).

### 2.5 Role-Based Authorization
- **Middleware:** `authorizeRoles('Admin', 'Product Owner', ...)`
- **Verification:** Non-permitted roles receive HTTP 403 Forbidden with descriptive error detail.
