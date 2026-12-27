# Kernl System — Corporate B2B & B2C IT Organization Platform

Internal operations, project governance, and role-pyramid access control platform built with Next.js 15 App Router, backed by a `/data/*.json` persistent database store designed for 1:1 migration to **Oracle Free Tier (Autonomous DB / Oracle 23ai Free)**.

---

## B2B & B2C Corporate Structure (5 Departments + Role Pyramid)

### 1. Apex Authority (Full Access Across All Departments)
- **System Admin (`ADMIN`)** — `admin@kernl.local` (`EMP-001`)
- **Chief Executive Officer (`CEO`)** — `ceo@kernl.local` (`EMP-002`)

### 2. Five Departments & Dedicated CXOs (`CXO` Layer)
| Code | Department | Dedicated CXO | CXO Email |
|---|---|---|---|
| `IT` | Information Technology (B2B & B2C) | Chief Technology Officer (`CTO`) | `cto@kernl.local` (`EMP-003`) |
| `HR` | Human Resources | Chief Human Resources Officer (`CHRO`) | `chro@kernl.local` (`EMP-004`) |
| `LAW` | Law & Compliance | Chief Legal Officer (`CLO`) | `clo@kernl.local` (`EMP-005`) |
| `FINANCE` | Finance & Accounting | Chief Financial Officer (`CFO`) | `cfo@kernl.local` (`EMP-006`) |
| `ADMIN` | Corporate Administration & Operations | Chief Administrative Officer (`CAO`) | `cao@kernl.local` (`EMP-007`) |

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

All 40 seeded corporate accounts in `/data/users.json` use the initial password:

`Kernl@2026!`

Examples across tiers:
- **System Admin (`ADMIN`)**: `admin@kernl.local`
- **CEO (`CEO`)**: `ceo@kernl.local`
- **CTO (`CXO` · `IT`)**: `cto@kernl.local`
- **CHRO (`CXO` · `HR`)**: `chro@kernl.local`
- **CLO (`CXO` · `LAW`)**: `clo@kernl.local`
- **CFO (`CXO` · `FINANCE`)**: `cfo@kernl.local`
- **CAO (`CXO` · `ADMIN`)**: `cao@kernl.local`
- **Senior HR (`SENIOR` · `HR`)**: `ananya.hr@kernl.local`
- **IT Intern (`INTERN` · `IT`)**: `aarav.it@kernl.local`

Re-seed `/data` anytime with:
```bash
npx tsx scripts/seed-data.ts
```

---

## `/data` Storage & Oracle Free Tier Migration

- **Current Database (`/data/*.json`)**: All 10 relational tables (`departments`, `users`, `projects`, `project_members`, `tasks`, `comments`, `invites`, `refresh_tokens`, `audit_logs`, `settings`) are persisted atomically via [lib/db/json-store.ts](lib/db/json-store.ts) and [lib/db/repositories.ts](lib/db/repositories.ts).
- **Oracle DDL Schema**: [oracle/schema.sql](oracle/schema.sql).
- **Export `/data` to Oracle SQL**:
  ```bash
  npx tsx scripts/export-to-oracle.ts
  ```
- **Migration Guide**: [oracle/MIGRATION.md](oracle/MIGRATION.md).
