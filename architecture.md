# Kernl System — Architecture & Database Schema Reference

This document defines the modular monolith architecture, Role-Based and Attribute-Based Access Control (RBAC + ABAC), organizational governance rules, workflow state machine, and full 70-table relational database schema for **Kernl System (EMS)**.

> **Database Cutover Status (Pending):** External SQL/Oracle Autonomous Database provisioning is currently **pending**. All 70 tables operate natively via atomic, file-locked JSON storage in `/data/<domain>/*.json`, designed 1:1 with [`oracle/schema.sql`](oracle/schema.sql) for drop-in SQL migration.

---

## 1. High-Level System Architecture

Kernl System uses a **Modular Monolith** layered inside Next.js App Router (`app/`), cleanly decoupling UI routes, API controllers, security/policy middleware, domain services, and JSON/Oracle repositories.

```mermaid
flowchart LR
    Client["Next.js App Router UI\n(16 Dashboards, 12 Dept Portals, Global Ctrl+K)"]
    API["API Route Handlers\napp/api/* & app/api/v1/*"]
    AuthMW["Auth & Context Middleware\nJWT + Refresh + Suspension Check"]
    Policy["RBAC + ABAC Policy Guard\nMutual Exclusion + Monetary Caps + Dept Scope"]
    Services["Modular Domain Services\nsrc/modules/* & src/jobs/scheduler.ts"]
    Repos["Repository Layer\nlib/db/repositories/*"]
    JsonDB[("Active Local DB\n/data/<domain>/*.json (70 tables)")]
    OracleDB[("Pending Production DB\nOracle Free Tier (oracle/schema.sql)")]

    Client -->|"HTTP + HttpOnly Cookies"| API
    API --> AuthMW
    AuthMW -->|"401/403 if suspended/invalid"| Policy
    Policy --> Services
    Services --> Repos
    Repos -->|"DB_DRIVER=json (Active)"| JsonDB
    Repos -.->|"DB_DRIVER=oracle (Pending)"| OracleDB
```

### Codebase Module Map
- **`app/`**: SSR/CSR pages (`dashboard`, `portal`, `approvals`, `access-control`, `employees`, `projects`, `tasks`, `hr`, `finance`, `law`, `admin-ops`, `operations`, `sales`, `procurement`, `qa`, `security`, `support`, `reports`, `profile`, `login`, `register`) and REST endpoints (`app/api/**` & `app/api/v1/**`).
- **`src/common/errors/`**: Standardized typed `AppError` -> JSON HTTP error mapping.
- **`src/middleware/`**:
  - `authContext.ts` — Builds full `AuthContext` (user record, active `user_roles`, active primary `employee_positions`, `reporting_relationships`, merged granular permission keys with `ALLOW`/`DENY` overrides).
  - `policyGuard.ts` — Evaluates `module:resource:action` keys, owner self-approval separation of duties, auditor read-only lock, department isolation, and rank-based monetary caps.
- **`src/modules/`**: Domain business services (`authentication`, `organization`, `positions`, `roles`, `dashboards`, `approvals`).
- **`src/jobs/scheduler.ts`**: Automated enterprise housekeeping sweeps (approval SLA reminders >48h, escalations >72h, legal contract expiry flags, compliance deadlines, temporary role expiration).
- **`lib/`**: Shared RBAC guards (`lib/rbac/`), TOTP RFC-6238 (`lib/totp.ts`), Excel/PDF report builders (`lib/report-export.ts`), Zod schemas (`lib/validations.ts`), repository DAOs (`lib/db/repositories/`), and atomic file store (`lib/db/json-store.ts`).
- **`oracle/` & `scripts/`**: DDL (`oracle/schema.sql`), exporter (`scripts/export-to-oracle.ts`), seed runner (`scripts/seed-data.ts`), and cutover guide (`oracle/MIGRATION.md`).

---

## 2. Organizational Hierarchy & Access Control Invariants

Positions, functional roles, and granular permissions are stored independently and joined dynamically.

```mermaid
flowchart TD
    CO["Kernl System Enterprise"] --> BR["Branches\nBLR-HQ · MUM-FIN · HYD-DEV"]
    BR --> DEP["Departments (12)\nEXEC, IT, HR, FINANCE, LAW, ADMIN,\nOPERATIONS, SALES, PROCUREMENT, QA, SECURITY, SUPPORT"]
    DEP --> DIV["Divisions"]
    DIV --> TM["Teams / Pods"]
    DEP --> POS["Positions (Configurable Level 1-6)"]
    POS -->|"syncUserRoleToPosition()"| EMP["Employees (USERS)"]
```

### Mandatory Business & Security Rules
1. **Strict `CEO != ADMIN` Mutual Exclusion**:
   - `ADMIN` (`SUPER_ADMIN`) manages technical configuration (`/api/settings`, custom roles, permission overrides, password resets for non-admins, system configuration).
   - `CEO` holds business/executive supervision and final workflow escalation authority without holding technical admin privileges (`settings:manage`, `org:manage_all`, `org:manage_roles`) and cannot edit, suspend, reset passwords for, or assign `ADMIN` (`403 Forbidden`).
2. **Position-Driven Role Synchronization**:
   - Assigning or updating an employee's position via `POST /api/v1/positions/assign`, `POST /api/v1/org/tree`, `POST /api/employees`, or `PATCH /api/employees/[id]` automatically sets `USERS.systemRole`, updates `positionId`, closes old primary `employee_positions`, and binds the corresponding primary `user_roles` entry + `role_assignments` audit log.
3. **Employee Suspension & Instant Revocation**:
   - Setting `status: "SUSPENDED"` revokes all rows in `refresh_tokens`, returns HTTP `403` (`code: "ACCOUNT_SUSPENDED"`, `"You are suspended..."`) from `/api/auth/login` and `/api/auth/me`, clears cookies, and routes the user to `/login?suspended=1` with the built-in **Contact Admin** desk.
4. **Separation of Duties & Department Isolation**:
   - Requesters can never approve their own workflow steps (`403`).
   - Auditors (`AUDITOR`) have global read access and are blocked on all mutations (`403`).
   - Salary and sensitive PII are masked (`sensitiveRestricted: true`) for unauthorized colleagues.
5. **Single-Team Bench Tracking**:
   - Removing an engineer from a project resets `teamStatus: null` and appends `leftAt` to `team_history`, surfacing them on the HR/PM available bench.

---

## 3. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    BRANCHES ||--o{ USERS : "hosts"
    DEPARTMENTS ||--o{ DIVISIONS : "contains"
    DEPARTMENTS ||--o{ TEAMS : "owns"
    DEPARTMENTS ||--o{ POSITIONS : "scopes"
    DEPARTMENTS ||--o{ USERS : "employs"

    USERS ||--o{ USER_MANAGED_DEPARTMENTS : "cxo_controls"
    USERS ||--o{ EMPLOYEE_POSITIONS : "holds"
    POSITIONS ||--o{ EMPLOYEE_POSITIONS : "defines"
    USERS ||--o{ REPORTING_RELATIONSHIPS : "reports_to"

    USERS ||--o{ USER_ROLES : "granted"
    ROLES ||--o{ USER_ROLES : "assigned_as"
    ROLES ||--o{ ROLE_PERMISSIONS : "bundles"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "includes"
    USERS ||--o{ USER_PERMISSIONS : "overrides"

    APPROVAL_WORKFLOWS ||--o{ APPROVAL_REQUESTS : "governs"
    USERS ||--o{ APPROVAL_REQUESTS : "initiates"

    PROJECTS ||--o{ PROJECT_MEMBERS : "assigns"
    PROJECTS ||--o{ TASKS : "tracks"
    TASKS ||--o{ TASK_COMMENTS : "discusses"
```

---

## 4. Database Schema Specification (70 Normalized Tables)

Every file in `/data/<domain>/*.json` maps cleanly to an Oracle SQL table in [`oracle/schema.sql`](oracle/schema.sql).

### 4.1 `data/core/` — Identity, Organization & Governance (17 Tables)
| JSON Path | Relational Table | Primary Key | Key Columns & Relationships |
|---|---|---|---|
| `core/departments.json` | `DEPARTMENTS` | `CODE` | `NAME`, `CXO_TITLE`, `HEAD_USER_ID` (FK -> `USERS`), `COST_CENTER`, `ACTIVE` |
| `core/branches.json` | `BRANCHES` | `ID` | `CODE` (UQ), `NAME`, `CITY`, `COUNTRY`, `TIMEZONE`, `IS_HQ`, `ACTIVE` |
| `core/divisions.json` | `DIVISIONS` | `ID` | `CODE` (UQ), `NAME`, `DEPARTMENT_CODE` (FK), `LEAD_USER_ID` (FK), `ACTIVE` |
| `core/positions.json` | `POSITIONS` | `ID` | `CODE` (UQ), `TITLE`, `DEPARTMENT_CODE` (FK), `ORG_LEVEL` (`1`–`6`), `DEFAULT_SYSTEM_ROLE`, `ACTIVE` |
| `core/roles.json` | `ROLES` | `ID` | `CODE` (UQ), `NAME`, `RANK` (`1`–`100`), `SCOPE`, `MAPPED_SYSTEM_ROLE`, `IS_SYSTEM`, `ACTIVE` |
| `core/permissions.json` | `PERMISSIONS` | `ID` | `KEY` (UQ, `<module>:<resource>:<action>`), `MODULE`, `RESOURCE`, `ACTION` |
| `core/role_permissions.json` | `ROLE_PERMISSIONS` | `ID` | `ROLE_ID` (FK), `PERMISSION_ID` (FK) |
| `core/user_roles.json` | `USER_ROLES` | `ID` | `USER_ID` (FK), `ROLE_ID` (FK), `SCOPE_DEPARTMENT_CODE`, `IS_TEMPORARY`, `EXPIRES_AT`, `ACTIVE` |
| `core/user_permissions.json` | `USER_PERMISSIONS` | `ID` | `USER_ID` (FK), `PERMISSION_ID` (FK), `EFFECT` (`ALLOW`\|`DENY`), `REASON`, `GRANTED_BY_ID` |
| `core/employee_positions.json` | `EMPLOYEE_POSITIONS` | `ID` | `USER_ID` (FK), `POSITION_ID` (FK), `DEPARTMENT_CODE`, `BRANCH_ID`, `IS_PRIMARY`, `EFFECTIVE_FROM`, `EFFECTIVE_TO` |
| `core/reporting_relationships.json` | `REPORTING_RELATIONSHIPS` | `ID` | `EMPLOYEE_ID` (FK), `MANAGER_ID` (FK), `RELATIONSHIP_TYPE` (acyclic check enforced) |
| `core/users.json` | `USERS` | `ID` | `EMPLOYEE_ID` (UQ), `EMAIL` (UQ), `PASSWORD_HASH`, `SYSTEM_ROLE`, `DEPARTMENT_CODE` (FK), `POSITION_ID`, `BRANCH_ID`, `TEAM_STATUS`, `STATUS` (`ACTIVE`\|`INVITED`\|`SUSPENDED`\|`OFFBOARDED`), `MFA_ENABLED`, `MFA_SECRET` |
| `core/user_managed_departments.json` | `USER_MANAGED_DEPARTMENTS` | `(USER_ID, DEPARTMENT_CODE)` | Explicit CXO multi-department ownership join |
| `core/teams.json` | `TEAMS` | `ID` | `CODE` (UQ), `NAME`, `DEPARTMENT_CODE` (FK), `PROJECT_ID` (FK), `LEAD_USER_ID`, `SLA_TIER`, `CAPACITY`, `STATUS` |
| `core/holidays.json` | `HOLIDAYS` | `ID` | `NAME`, `DATE`, `BRANCH_CODE`, `CATEGORY` (`PUBLIC`\|`COMPANY`\|`OPTIONAL`) |
| `core/invites.json` | `PROJECT_INVITES` | `ID` | `EMAIL`, `EMPLOYEE_ID`, `DEPARTMENT_CODE`, `ROLE`, `TOKEN` (UQ), `ACCEPTED`, `EXPIRES_AT` |
| `core/settings.json` | `ORG_SETTINGS` | `ID` | `COMPANY_NAME`, `DOMAIN`, `DATABASE_TARGET`, `ENFORCE_DEPARTMENT_ISOLATION`, `RESTRICT_INTERN_DELETES` |

### 4.2 `data/it/` — IT Engineering & Infrastructure (6 Tables)
| JSON Path | Relational Table | Primary Key | Key Columns & Relationships |
|---|---|---|---|
| `it/projects.json` | `PROJECTS` | `ID` | `TITLE`, `DEPARTMENT_CODE` (FK), `STATE`, `HEALTH`, `PROGRESS`, `OWNER_ID` (FK) |
| `it/project_members.json` | `PROJECT_MEMBERS` | `ID` | `PROJECT_ID` (FK), `USER_ID` (FK), `ROLE`, `POSITION`, unique `(PROJECT_ID, USER_ID)` |
| `it/tasks.json` | `TASKS` | `ID` | `TITLE`, `STATUS` (`TODO`\|`IN_PROGRESS`\|`REVIEW`\|`COMPLETED`), `PRIORITY`, `ASSIGNED_TO_ID`, `PROJECT_ID`, `DEPARTMENT_CODE` |
| `it/comments.json` | `TASK_COMMENTS` | `ID` | `BODY`, `TASK_ID` (FK), `USER_ID` (FK) |
| `it/incidents.json` | `IT_INCIDENTS` | `ID` | `INCIDENT_NUMBER` (UQ), `SEVERITY`, `STATUS`, `SERVICE_AREA`, `PROJECT_ID`, `COMMANDER_ID` |
| `it/software_licenses.json` | `SOFTWARE_LICENSES` | `ID` | Software seat allocations, renewal dates, vendor owners |

### 4.3 `data/hr/` — Human Resources (9 Tables)
| JSON Path | Table | Purpose |
|---|---|---|
| `hr/staffing_requests.json` | `STAFFING_REQUESTS` | PM -> HR `NEW_HIRE` & `TRANSFER` staffing desk |
| `hr/leaves.json` | `HR_LEAVES` | Leave requests (`PENDING`, `APPROVED`, `REJECTED`) & balances |
| `hr/team_history.json` | `EMPLOYEE_TEAM_HISTORY` | Immutable project join/leave & past role assignments |
| `hr/attendance.json` | `ATTENDANCE` | Daily check-in / check-out / WFH logs |
| `hr/jobs.json` | `JOBS` | Open hiring requisitions per department |
| `hr/candidates.json` | `CANDIDATES` | ATS candidate pipeline (`APPLIED` -> `HIRED`) |
| `hr/appraisals.json` | `APPRAISALS` | Performance reviews & recommended hike % |
| `hr/grievances.json` | `GRIEVANCES` | Confidential employee relations cases |
| `hr/policies.json` | `POLICIES` | Published HR, Security, IT, Legal policies (`v1.0`+) |

### 4.4 `data/finance/` & `data/law/` — Finance, Payroll, Legal & Compliance (8 Tables)
| JSON Path | Table | Purpose |
|---|---|---|
| `finance/budgets.json` | `DEPARTMENT_BUDGETS` | Fiscal year allocations per department |
| `finance/invoices.json` | `FINANCE_INVOICES` | Client B2B contracts & B2C subscription billing |
| `finance/expenses.json` | `FINANCE_EXPENSES` | Expense claims with threshold routing |
| `finance/salary_increments.json` | `SALARY_INCREMENTS` | HR-proposed raises (`<=20%` Finance vs `>20%` Exec) |
| `finance/payroll_runs.json` | `PAYROLL_RUNS` | Monthly organization payroll summary batches |
| `finance/payroll_entries.json` | `PAYROLL_ENTRIES` | Per-employee monthly disbursement rows (FK -> `PAYROLL_RUNS`) |
| `law/contracts.json` | `LEGAL_CONTRACTS` | MSAs, DPAs, NDAs, expiry dates, counsel assignment |
| `law/compliance_items.json` | `COMPLIANCE_ITEMS` | DPDP, GDPR, SOC2, ISO27001 controls & audit due dates |

### 4.5 `data/admin/`, `operations/`, `sales/`, `procurement/`, `qa/`, `security/`, `support/` (20 Tables)
- **`admin/` (7)**: `assets.json` (`ADMIN_ASSETS`), `tickets.json` (`ADMIN_TICKETS`), `announcements.json` (`ANNOUNCEMENTS`), `meeting_rooms.json`, `room_bookings.json`, `visitors.json`, `travel_requests.json`.
- **`operations/` (2)**: `sprints.json`, `timesheets.json`.
- **`sales/` (3)**: `clients.json`, `leads.json`, `proposals.json`.
- **`procurement/` (2)**: `vendors.json`, `purchase_orders.json`.
- **`qa/` (2)**: `test_cases.json`, `defects.json`.
- **`security/` (3)**: `incidents.json`, `vulnerabilities.json`, `access_reviews.json`.
- **`support/` (1)**: `tickets.json`.

### 4.6 `data/system/` — Workflows, Dashboards, Sessions & Audit (10 Tables)
| JSON Path | Relational Table | Purpose |
|---|---|---|
| `system/approval_workflows.json` | `APPROVAL_WORKFLOWS` | Configurable multi-stage + `parallelGroup` approval chains |
| `system/approval_requests.json` | `APPROVAL_REQUESTS` | Active workflow instances + immutable `history[]` decisions |
| `system/dashboard_layouts.json` | `DASHBOARD_LAYOUTS` | Role-mapped widget templates across 16 personas |
| `system/user_dashboard_prefs.json` | `USER_DASHBOARD_PREFS` | Per-user customized widget order & date presets |
| `system/role_assignments.json` | `ROLE_ASSIGNMENTS` | Permanent audit trail of role grants, revocations, expirations |
| `system/login_history.json` | `LOGIN_HISTORY` | Login success/failure, IP, user-agent, MFA flag (lockout window) |
| `system/notifications.json` | `NOTIFICATIONS` | In-app notifications (approvals, tickets, contract expiry, jobs) |
| `system/audit_logs.json` | `AUDIT_LOGS` | Immutable security & compliance audit stream |
| `system/refresh_tokens.json` | `REFRESH_TOKENS` | SHA-256 hashed refresh sessions (revoked on logout/suspend/reset) |
| `system/chat_messages.json` | `CHAT_MESSAGES` | Internal project & DM team communication |

---

## 5. Authentication, TOTP MFA & Session Flow

```mermaid
sequenceDiagram
    participant U as User (/login)
    participant API as POST /api/auth/login
    participant DB as /data/core/users.json
    participant TOTP as lib/totp.ts (RFC 6238)
    participant RT as refresh_tokens.json

    U->>API: email + password (+ optional mfaCode)
    API->>DB: Verify rate limit (<5 fails / 15m) + status + bcrypt
    alt status == "SUSPENDED"
        API-->>U: 403 ACCOUNT_SUSPENDED ("You are suspended...")
    else mfaEnabled && !mfaCode
        API-->>U: 401 MFA_REQUIRED (prompts 6-digit TOTP input)
    else mfaEnabled && mfaCode present
        API->>TOTP: verifyTotp(user.mfaSecret, mfaCode, +-1 step)
        TOTP-->>API: true
        API->>RT: Store SHA-256 refresh session
        API-->>U: 200 + HttpOnly access_token & refresh_token cookies
    end
```

---

## 6. Centralized Approval Workflow Engine

`approval_workflows` supports both **sequential steps** (`stepOrder: 1 -> 2 -> 3`) and **parallel sign-offs** (`parallelGroup` / multiple steps sharing the same `stepOrder`):

1. Requests enter at `SUBMITTED` on `currentStepOrder: 1`.
2. In `/api/approvals/[id]` (`PATCH`):
   - Requester self-approval is rejected (`403`).
   - Auditors are rejected (`403`).
   - All steps sharing `request.currentStepOrder` are checked; when one parallel step is approved, status moves to `UNDER_REVIEW` at the same `stepOrder` until **all** peer steps in that stage are approved, after which it advances to the next `stepOrder` or final `APPROVED`.
3. Running `POST /api/v1/jobs/run` executes `runEnterpriseHousekeepingSweep()`, reminding stalled requests (>48h) and auto-escalating >72h requests to `ESCALATED`.
