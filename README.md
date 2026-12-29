# Kernl System — Enterprise Management System (EMS)

**Kernl System** is a full-stack **Enterprise Management System (EMS)** built for a B2B & B2C IT organization across **12 departments**, **12 system roles**, configurable **branches, divisions, teams, positions, custom roles**, a **Centralized Parallel Approval Engine**, an **Employee Self-Service Portal**, **Two-Factor Authentication (TOTP MFA)**, and **16 role/position dashboards**.

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Zod**, **`bcryptjs`**, and **HttpOnly JWT + Refresh Token cookies** over **70 normalized `/data/<domain>/*.json` tables**.

> **Database Status — Pending Migration:** External SQL / **Oracle Autonomous Database Free Tier** connection is intentionally **kept pending**. Right now, the application runs end-to-end against the self-contained **70-table `/data/` JSON store** (`DB_DRIVER="json"`), while [`oracle/schema.sql`](oracle/schema.sql), [`oracle/MIGRATION.md`](oracle/MIGRATION.md), and [`scripts/export-to-oracle.ts`](scripts/export-to-oracle.ts) remain ready for Oracle Free Tier cutover whenever provisioned. Outbound SMTP is likewise replaced by built-in **Notifications** and the `/login` **Contact Admin** ticket workflow.

See [**`architecture.md`**](architecture.md) for system diagrams, RBAC/ABAC architecture, workflow state machines, and complete column specifications across all 70 tables.

---

## Table of Contents
1. [Motivation & Key Capabilities](#motivation--key-capabilities)
2. [How to Setup & Run Locally](#how-to-setup--run-locally)
3. [Environment Configuration (`.env`)](#environment-configuration-env)
4. [Database Schema Overview (70 Tables)](#database-schema-overview-70-tables)
5. [Default Seeded Credentials](#default-seeded-credentials)
6. [12 Department Portals & Security Guardrails](#12-department-portals--security-guardrails)
7. [Verification & Testing](#verification--testing)
8. [Oracle Free Tier Cutover (Pending)](#oracle-free-tier-cutover-pending)

---

## Motivation & Key Capabilities

Growing IT organizations often scatter HR onboarding, payroll approvals, project staffing, legal contracts, IT ticketing, and audit compliance across disconnected spreadsheets without strict boundaries. Kernl System unifies them in a single RBAC + ABAC modular monolith:

- **Strict `CEO != ADMIN` Mutual Exclusion**: System Administrators (`ADMIN`) manage platform configuration, custom roles, permission overrides, and password resets; the `CEO` supervises executive business metrics and escalations without holding technical system-admin controls or modifying `ADMIN` accounts.
- **Position-Driven Role Synchronization**: Assigning or changing an employee's organizational `Position` automatically synchronizes their application `systemRole`, `positionId`, `employee_positions` timeline, primary `user_roles`, and `role_assignments` audit record.
- **Employee Suspension & Instant Session Revocation**: Suspending an account immediately invalidates active refresh tokens, rejects `/api/auth/me` and `/api/auth/login` with HTTP `403` (`"You are suspended..."`), clears session cookies, and shows the **Contact Admin** button on `/login`.
- **Two-Factor Authentication (TOTP MFA)**: Built-in RFC-6238 6-digit authenticator enrollment/disable in `/profile` and interactive challenge on `/login`.
- **Configurable Hierarchy & Granular RBAC/ABAC**: Independently managed `Branches`, `Departments` (with non-empty deactivation guard), `Divisions`, `Teams`, `Positions`, custom `Roles`, and per-user `ALLOW`/`DENY` permission overrides.
- **Parallel Approval Workflows & Automated Escalations**: Multi-stage sequential + `parallelGroup` approval flows, separation of duties (cannot self-approve), delegated monetary caps, and automated housekeeping sweeps (`/api/v1/jobs/run`).
- **Reports & Multi-Format Exports**: Role-scoped charts, Finance P&L / receivables snapshot, and downloadable **CSV**, **Excel (`.xls`)**, and **PDF** files in `/reports`.
- **Global Command Search (`Ctrl+K`)**: Instant navigation across all authorized portals.

---

## How to Setup & Run Locally

### Prerequisites
- **Node.js 20+** and **npm** (or compatible package manager)
- No external database or SMTP server required to run locally (`/data` serves as the relational file DB).

### Quickstart Steps

```bash
# 1. Clone / open the workspace and install dependencies
npm install

# 2. Configure local environment variables
# Copy .env.example to .env and replace JWT secrets with strong random strings
cp .env.example .env

# 3. Seed all 70 normalized relational tables in /data (120 employees across 12 departments)
npx tsx scripts/seed-data.ts
# (or: npm run seed)

# 4. Run the development server
npm run dev
```

Open **[http://localhost:3000/login](http://localhost:3000/login)** in your browser.

### Production Build & Start

```bash
npx tsc --noEmit
npm run build
npm run start
```

### Utility Commands

| Script / Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server on port `3000` |
| `npm run seed` (`npx tsx scripts/seed-data.ts`) | Reset and seed all 70 tables under `/data/<domain>/*.json` |
| `npm test` | Run automated unit & architecture tests (`tests/*.test.ts`) |
| `npx tsc --noEmit` | Run strict TypeScript typecheck |
| `npm run lint` | Run ESLint across the repository |
| `npx next build` | Build production routes and static optimization |
| `npx tsx scripts/export-to-oracle.ts` | Export live `/data` records into [`oracle/seed_from_data.sql`](oracle/seed_from_data.sql) |

---

## Environment Configuration (`.env`)

See [`.env.example`](.env.example):

```env
# Storage Driver: "json" (default /data/*.json) or "oracle" (Pending Oracle Free Tier cutover)
DB_DRIVER="json"

# Pending Oracle Autonomous DB / Oracle 23ai Free Tier settings (used only when DB_DRIVER="oracle")
ORACLE_USER=""
ORACLE_PASSWORD=""
ORACLE_CONNECT_STRING=""
ORACLE_WALLET_DIR=""
ORACLE_WALLET_PASSWORD=""

# Auth Secrets (required)
JWT_SECRET="replace-with-32-byte-random-secret"
JWT_REFRESH_SECRET="replace-with-another-32-byte-random-secret"

# App URL
NEXT_PUBLIC_API_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## Database Schema Overview (70 Tables)

All persistence runs through domain DAO repositories in [`lib/db/repositories/`](lib/db/repositories) backed by [`lib/db/json-store.ts`](lib/db/json-store.ts), matching [`oracle/schema.sql`](oracle/schema.sql) 1:1.

### Schema Entity Relationship Summary

```
BRANCHES ──< USERS >── DEPARTMENTS ──< DIVISIONS ──< TEAMS
               │              │
               ├──< EMPLOYEE_POSITIONS >── POSITIONS
               ├──< REPORTING_RELATIONSHIPS (acyclic manager graph)
               ├──< USER_ROLES >── ROLES >──< ROLE_PERMISSIONS >── PERMISSIONS
               ├──< USER_PERMISSIONS (ALLOW / DENY per-user overrides)
               └──< APPROVAL_REQUESTS >── APPROVAL_WORKFLOWS (sequential + parallelGroup)
```

### Normalized `/data` Domain Breakdown

| Domain Folder | Table Count | Tables & Relational Scope |
|---|---|---|
| [`data/core/`](data/core) | 17 | `departments`, `branches`, `divisions`, `positions`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permissions`, `employee_positions`, `reporting_relationships`, `holidays`, `teams`, `users`, `user_managed_departments`, `invites`, `settings` |
| [`data/it/`](data/it) | 6 | `projects`, `project_members`, `tasks`, `comments`, `incidents`, `software_licenses` |
| [`data/hr/`](data/hr) | 9 | `staffing_requests`, `leaves`, `team_history`, `attendance`, `jobs`, `candidates`, `appraisals`, `grievances`, `policies` (+ uploaded PDF resumes) |
| [`data/finance/`](data/finance) | 6 | `budgets`, `invoices`, `expenses`, `salary_increments`, `payroll_runs`, `payroll_entries` |
| [`data/law/`](data/law) | 2 | `contracts`, `compliance_items` |
| [`data/admin/`](data/admin) | 7 | `assets`, `tickets`, `announcements`, `meeting_rooms`, `room_bookings`, `visitors`, `travel_requests` |
| [`data/operations/`](data/operations) | 2 | `sprints`, `timesheets` |
| [`data/sales/`](data/sales) | 3 | `clients`, `leads`, `proposals` |
| [`data/procurement/`](data/procurement) | 2 | `vendors`, `purchase_orders` |
| [`data/qa/`](data/qa) | 2 | `test_cases`, `defects` |
| [`data/security/`](data/security) | 3 | `incidents`, `vulnerabilities`, `access_reviews` |
| [`data/support/`](data/support) | 1 | `tickets` |
| [`data/system/`](data/system) | 10 | `approval_workflows`, `approval_requests`, `dashboard_layouts`, `user_dashboard_prefs`, `role_assignments`, `login_history`, `notifications`, `audit_logs`, `refresh_tokens`, `chat_messages` |

> For full column definitions, keys, constraints, and workflow tables, read [**`architecture.md`**](architecture.md) and [`oracle/schema.sql`](oracle/schema.sql).

---

## Default Seeded Credentials

Seeding creates **120 active employees** across all **12 departments** (`firstname@kernl.<department>`).

### Mohit's Department-Full-Access Logins (`Mohit@2808`)

| Access Scope | Email | Role | Password |
|---|---|---|---|
| **Global Technical Admin (`ADMIN`, `*`)** | `mohit@kernl.admin` (`EMP-001`) | `ADMIN` | `Mohit@2808` |
| **IT Department (`IT`)** | `mohit@kernl.it` (`EMP-041`) | `CXO` (CTO) | `Mohit@2808` |
| **HR Department (`HR`)** | `mohit@kernl.hr` (`EMP-042`) | `CXO` (CHRO) | `Mohit@2808` |
| **Law Department (`LAW`)** | `mohit@kernl.law` (`EMP-043`) | `CXO` (CLO) | `Mohit@2808` |
| **Finance Department (`FINANCE`)** | `mohit@kernl.finance` (`EMP-044`) | `CXO` (CFO) | `Mohit@2808` |

### Sample Role Pyramid Accounts (`Kernl@2026!`)

| Role | Name | Email | Department |
|---|---|---|---|
| **CEO (`CEO`)** | Vikramaditya Rao (`EMP-002`) | `vikramaditya@kernl.admin` | `EXEC` / All Business |
| **Chairman / Owner (`CEO`)** | Rajeshwar Singhania (`EMP-101`) | `chairman@kernl.exec` | `EXEC` |
| **CTO (`CXO`)** | Arjun Mehta (`EMP-003`) | `arjun@kernl.it` | `IT` |
| **CFO (`CXO`)** | Priya Deshmukh (`EMP-006`) | `priya@kernl.finance` | `FINANCE` |
| **CHRO (`CXO`)** | Meera Nair (`EMP-004`) | `meera@kernl.hr` | `HR` |
| **CLO (`CXO`)** | Nisha Bansal (`EMP-005`) | `nisha@kernl.law` | `LAW` |
| **COO (`CXO`)** | Siddharth Menon (`EMP-102`) | `coo@kernl.operations` | `OPERATIONS` |
| **CISO (`CXO`)** | Raghavendra Rao (`EMP-103`) | `ciso@kernl.security` | `SECURITY` |
| **CMO (`CXO`)** | Nandini Kapur (`EMP-104`) | `cmo@kernl.sales` | `SALES` |
| **Auditor (`AUDITOR`)** | Gaurav Chhabra (`EMP-108`) | `auditor@kernl.admin` | `ADMIN` (Read-Only) |
| **Senior Manager (`SENIOR_MANAGER`)** | Neha Kulkarni (`EMP-008`) | `neha@kernl.it` | `IT` |
| **Technical Lead (`TEAM_LEAD`)** | Karthik Subramanian (`EMP-109`) | `techlead@kernl.it` | `IT` |
| **SDE-2 / MERN (`MID`)** | Aditya Verma (`EMP-011`) | `aditya@kernl.it` | `IT` |
| **IT Intern (`INTERN`)** | Aarav Singh (`EMP-016`) | `aarav@kernl.it` | `IT` |

*(Need new credentials or locked out? Use **Contact Admin** on `/login` to submit a helpdesk ticket or provision users from `/access-control`.)*

---

## 12 Department Portals & Security Guardrails

| Portal | Route | Core Capabilities |
|---|---|---|
| **Dashboards & Portal** | `/dashboard`, `/portal` | 16 dynamic permission-filtered role dashboards, widget layout preferences, attendance, payslips, holidays, policies |
| **Approval Engine** | `/approvals` | Multi-stage sequential & parallel `parallelGroup` approvals, returns, escalations, separation of duties |
| **IT & Engineering** | `/projects`, `/tasks`, `/chat` | Projects, single-team bench tracking (`teamStatus: null`), Kanban tasks (Dev -> `REVIEW`, Manager -> `COMPLETED`), SEV incidents, team chat |
| **HR & Directory** | `/hr`, `/employees`, `/profile` | Recruitment/ATS, staffing transfers, appraisals, leaves, PDF resumes, grievances, TOTP MFA, password change |
| **Finance & Accounts** | `/finance` | Enterprise P&L, department budgets, B2B/B2C invoicing, tiered expenses & salary increments, payroll batches |
| **Legal & Compliance** | `/law` | B2B MSAs/DPAs/NDAs, vendor contracts, DPDP/GDPR/SOC2 compliance deadlines, security audit logs |
| **Admin & Operations** | `/admin-ops`, `/operations` | Assets/MDM, IT helpdesk + admin password resets, rooms, visitors, travel, Agile sprints, timesheets, licenses |
| **Commercial & Quality** | `/sales`, `/procurement`, `/qa`, `/security`, `/support` | CRM pipeline, approved vendors & POs, test suites & defects, security CVEs/access reviews, B2B/B2C support SLAs |
| **Governance & Analytics** | `/access-control`, `/reports` | Org tree, branches, divisions, position-role sync, custom roles, permission overrides, suspension, automation sweep, CSV/Excel/PDF exports |

---

## Verification & Testing

Run the automated test suite and static checks:

```bash
npm test
npx tsc --noEmit
npm run lint
```

Tests in [`tests/ems-architecture.test.ts`](tests/ems-architecture.test.ts) verify `/data` seed integrity (120 employees, 70 tables), `CEO != ADMIN` mutual exclusion, automatic position-to-role sync, ABAC self-approval & monetary cap blocks, acyclic reporting validation, TOTP MFA generation/verification, Excel/PDF report exports, and housekeeping SLA sweeps.

---

## Oracle Free Tier Cutover (Pending)

Live database migration is **pending**. Once you provision an Oracle Autonomous Database (Always Free) or Oracle Database 23ai Free instance:

1. Apply [`oracle/schema.sql`](oracle/schema.sql) in OCI SQL Worksheet or SQLcl.
2. Export your current `/data` tables with `npx tsx scripts/export-to-oracle.ts`.
3. Follow [`oracle/MIGRATION.md`](oracle/MIGRATION.md) to set `DB_DRIVER="oracle"` and swap [`lib/db/repositories/`](lib/db/repositories) to `oracledb`.
