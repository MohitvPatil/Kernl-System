# Kernl System — Corporate B2B & B2C IT Organization Platform

Internal operations, project governance, and role-pyramid access control platform built with Next.js 15 App Router, backed by a `/data/*.json` persistent database store designed for 1:1 migration to **Oracle Free Tier (Autonomous DB / Oracle 23ai Free)**.

---

## B2B & B2C Corporate Structure (5 Departments + Role Pyramid)

### 1. Apex Authority (Full Access Across All Departments)
- **System Admin (`ADMIN`)** — `mohit@kernl.admin` (`EMP-001`)
- **Chief Executive Officer (`CEO`)** — `vikramaditya@kernl.admin` (`EMP-002`)

### 2. Five Departments & Dedicated CXOs (`CXO` Layer)
| Code | Department | Dedicated CXO | CXO Email |
|---|---|---|---|
| `IT` | Information Technology (B2B & B2C) | Chief Technology Officer (`CTO`) | `arjun@kernl.it` (`EMP-003`) |
| `HR` | Human Resources | Chief Human Resources Officer (`CHRO`) | `meera@kernl.hr` (`EMP-004`) |
| `LAW` | Law & Compliance | Chief Legal Officer (`CLO`) | `nisha@kernl.law` (`EMP-005`) |
| `FINANCE` | Finance & Accounting | Chief Financial Officer (`CFO`) | `priya@kernl.finance` (`EMP-006`) |
| `ADMIN` | Corporate Administration & Operations | Chief Administrative Officer (`CAO`) | `kabir@kernl.admin` (`EMP-007`) |

### 3. Role Pyramid (Populated in Every Department)
1. **Tier 1 — Apex (`ADMIN`, `CEO`)**: Complete enterprise control across all 5 departments.
2. **Tier 2 — CXO (`CXO`)**: Complete control over their assigned department (`IT`, `HR`, `LAW`, `FINANCE`, or `ADMIN`).
3. **Tier 3 — VP / Director (`DIRECTOR`)**: Department leadership, projects, and lower-tier staffing.
4. **Tier 4 — Manager (`MANAGER`)**: Sprint/operations execution, B2B/B2C project delivery, and task assignment.
5. **Tier 5 — Senior / Lead (`SENIOR`)**: Technical/domain leads; Senior+ `HR` & `FINANCE` have department-appropriate sensitive PII/payroll access; Senior+ `LAW` has audit log access.
6. **Tier 6 — Mid-Level (`MID`)**: Standard departmental contributor.
7. **Tier 7 — Junior (`JUNIOR`)**: Junior staff (e.g., Junior Developer, Junior HR, Junior Paralegal, Junior Accountant, Junior Admin).
8. **Tier 8 — Intern (`INTERN`)**: Restricted trainee access (assigned projects & updating own tasks/comments only; no deletions, no project creation, no audit logs, no sensitive PII/salary).

---

## Initial Seeded Credentials (Strict Email + Password Auth)

Email format across the organization: **`firstname@kernl.<department>`**

- **System Admin (`ADMIN`)**: `mohit@kernl.admin` · Password: `Mohit@2808`
- **All other 39 seeded accounts in `/data/core/users.json`**: initial password `Kernl@2026!`

Examples across tiers:
- **System Admin (`ADMIN`)**: `mohit@kernl.admin`
- **CEO (`CEO`)**: `vikramaditya@kernl.admin`
- **CTO (`CXO` · `IT`)**: `arjun@kernl.it`
- **CHRO (`CXO` · `HR`)**: `meera@kernl.hr`
- **CLO (`CXO` · `LAW`)**: `nisha@kernl.law`
- **CFO (`CXO` · `FINANCE`)**: `priya@kernl.finance`
- **CAO (`CXO` · `ADMIN`)**: `kabir@kernl.admin`
- **Senior HR (`SENIOR` · `HR`)**: `ananya@kernl.hr`
- **IT Intern (`INTERN` · `IT`)**: `aarav@kernl.it`

Re-seed `/data` anytime with:
```bash
npx tsx scripts/seed-data.ts
```

---

## Normalized `/data` Structure & Oracle Free Tier Migration

- **Normalized Database (`/data/<domain>/*.json`)**: All 27 relational tables are grouped by department/domain and stored flat (1:1 with [oracle/schema.sql](oracle/schema.sql)):
  - `data/core/`: `departments.json`, `users.json`, `user_managed_departments.json`, `invites.json`, `settings.json`
  - `data/it/`: `projects.json`, `project_members.json`, `tasks.json`, `comments.json`, `incidents.json`
  - `data/hr/`: `staffing_requests.json`, `leaves.json`, `team_history.json` (plus `resumes/` PDFs)
  - `data/finance/`: `budgets.json`, `invoices.json`, `expenses.json`, `salary_increments.json`, `payroll_runs.json`, `payroll_entries.json`
  - `data/law/`: `contracts.json`, `compliance_items.json`
  - `data/admin/`: `assets.json`, `tickets.json`, `announcements.json`
  - `data/system/`: `audit_logs.json`, `refresh_tokens.json`, `chat_messages.json`
- **Modular Code Layout**: Domain types live in `lib/types/`, RBAC guards in `lib/rbac/`, repositories in `lib/db/repositories/`, and seeds in `lib/db/seed/`.
- **Modules**: `/dashboard` (Org KPIs & Announcements), `/projects` (B2B/B2C Pipelines & IT Production Incidents), `/tasks` (Kanban & Task Creation), `/employees` (PDF Resumes & Directory), `/hr` (Staffing Desk, Salary Increments, Leaves & WFH), `/finance` (P&L, Tiered Approvals, Invoices/Payroll CSV), `/law` (B2B/B2C Contracts & DPDP/GDPR/SOC2 Compliance), `/admin-ops` (MDM Assets, Facilities & Helpdesk Tickets), `/chat` (Team & 1:1 Chat), `/access-control` (Role Pyramid).
- **Oracle DDL Schema**: [oracle/schema.sql](oracle/schema.sql).
- **Export `/data` to Oracle SQL**:
  ```bash
  npx tsx scripts/export-to-oracle.ts
  ```
- **Migration Guide**: [oracle/MIGRATION.md](oracle/MIGRATION.md).
