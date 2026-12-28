# Kernl System — Enterprise B2B & B2C IT Operations Platform

**Kernl System** is a unified internal enterprise operations, project delivery, and strict **Role-Based Access Control (RBAC)** platform built for a B2B & B2C IT organization with 5 core departments: **IT**, **HR**, **Finance**, **Law**, and **Corporate Admin**.

It runs locally with Next.js 15 App Router over a normalized, relational `/data/<domain>/*.json` store (27 tables) engineered for 1:1 migration to **Oracle Autonomous Database Free Tier / Oracle 23ai Free**.

---

## Motivation Behind This Project

In a growing B2B & B2C IT organization, critical internal workflows usually fracture across disconnected spreadsheets, email threads, and tools without proper boundaries:

- **No clear hierarchy or department isolation**: Junior contributors or interns accidentally see payroll, legal contracts, or staff PII, while department heads (`CXO`s) struggle to enforce governance cleanly within their own divisions.
- **Broken cross-department handoffs**:
  - Project Managers need a structured way to request new hires or team transfers from **HR**, enforce single-team assignments, and track employee bench availability (`teamStatus: null`).
  - **HR** salary appraisal increments need tiered sign-off workflows in **Finance** (`<= 20%` vs `> 20%` executive approval) rather than ad-hoc edits.
  - B2B MSAs/DPAs and DPDP/GDPR/SOC2 compliance deadlines need a dedicated **Law** desk tied directly to IT/vendor projects.
  - Employee offboarding often leaves laptops, security keys, and VPN access orphaned — **Corporate Admin** needs automatic offboarding clearance tickets triggered the moment HR or leadership offboards someone.
- **Database lock-in vs prototyping speed**: Teams want zero-setup local iteration today while keeping a clean repository boundary and normalized tables ready for **Oracle Free Tier** SQL in production.

Kernl System solves all of these in one codebase, with strict email/password authentication (`bcryptjs` + HTTP-only JWT cookies), server-enforced RBAC across 9 organizational tiers, and automated cross-department workflows.

---

## What This System Covers (By Department)

| Department | Head (`CXO`) | Portal(s) | Core Capabilities |
|---|---|---|---|
| **IT** | CTO (`arjun@kernl.it`) | `/projects`, `/tasks`, `/deadlines`, `/chat` | B2B SaaS & B2C app project pipelines, single-team assignments (`teamStatus: null` when removed), Kanban tasks & comments, SEV1–SEV3 production incident SLA desk, project chat & 1-on-1 DMs |
| **HR** | CHRO (`meera@kernl.hr`) | `/hr`, `/employees` | Staffing desk (new hires & cross-team transfers), available bench filtering, PDF resume upload/viewer, salary increment proposals to Finance, Leave & WFH approvals, automated offboarding cleanup |
| **Finance** | CFO (`priya@kernl.finance`) | `/finance` | Enterprise P&L & department budgets, B2B/B2C client invoicing, tiered expense (`> ₹2,00,000`) & increment (`> 20%`) approvals, monthly payroll runs, 1-click Invoice & Payroll CSV exports |
| **Law** | CLO (`nisha@kernl.law`) | `/law`, `/access-control` | B2B MSAs, DPAs, NDAs & vendor contracts with legal review/sign-off workflow, DPDP/GDPR/SOC2/ISO27001/IP compliance control tracker, security audit log access (`SENIOR+`) |
| **Admin** | CAO (`kabir@kernl.admin`) + `CEO` / `ADMIN` | `/admin-ops`, `/dashboard`, `/access-control`, `/settings` | MDM hardware/badge/software asset inventory, internal helpdesk & auto-created `OFFBOARDING` tickets, executive/department announcements, full role pyramid & org governance |

*(See [project.md](project.md) for a concise department-by-department workflow breakdown and full role matrix.)*

---

## Organization Structure & 9-Tier Role Pyramid

1. **Apex Authority (`ADMIN`, `CEO`)** — Rank `100` — Global read/write authority across all 5 departments, CXO assignments, budgets, settings, and audit trails.
2. **Department C-Suite (`CXO`)** — Rank `80` — Dedicated executive per department (`CTO`, `CHRO`, `CLO`, `CFO`, `CAO`) with full control strictly inside their assigned department.
3. **VP / Director (`DIRECTOR`)** — Rank `65` — Division leadership, project delivery, leaves, announcements, and executive Finance approvals.
4. **Manager (`MANAGER`)** — Rank `50` — Team management, HR staffing/transfer requests, task assignment, contracts/expenses submission, and standard Finance approvals.
5. **Senior / Lead (`SENIOR`)** — Rank `35` — Technical/domain leads with department-specialist access (`HR`: hiring & increments; `FINANCE`: ledger & payroll views; `LAW`: contract sign-off & audit logs; `ADMIN`: assets & helpdesk; `IT`: incident resolution).
6. **Mid-Level (`MID`)** — Rank `25` — Core departmental contributor with PII/compensation redacted.
7. **Junior (`JUNIOR`)** — Rank `15` — Guided contributor; no deletions, no role edits, no sensitive records.
8. **Intern (`INTERN`)** — Rank `5` — Sees assigned projects only; updates/comments on own assigned tasks only; can use Team Chat, apply for leaves, raise helpdesk tickets, and log incidents.

---

## Initial Seeded Credentials (Strict Email + Password Auth)

Corporate email convention: **`firstname@kernl.<department>`**

| Role | Name | Email | Password |
|---|---|---|---|
| **System Admin (`ADMIN`)** | Mohit Patil (`EMP-001`) | `mohit@kernl.admin` | `Mohit@2808` |
| **CEO (`CEO`)** | Vikramaditya Rao (`EMP-002`) | `vikramaditya@kernl.admin` | `Kernl@2026!` |
| **CTO (`CXO` · `IT`)** | Arjun Mehta (`EMP-003`) | `arjun@kernl.it` | `Kernl@2026!` |
| **CHRO (`CXO` · `HR`)** | Meera Nair (`EMP-004`) | `meera@kernl.hr` | `Kernl@2026!` |
| **CLO (`CXO` · `LAW`)** | Nisha Bansal (`EMP-005`) | `nisha@kernl.law` | `Kernl@2026!` |
| **CFO (`CXO` · `FINANCE`)** | Priya Deshmukh (`EMP-006`) | `priya@kernl.finance` | `Kernl@2026!` |
| **CAO (`CXO` · `ADMIN`)** | Kabir Malhotra (`EMP-007`) | `kabir@kernl.admin` | `Kernl@2026!` |
| **Senior HR (`SENIOR` · `HR`)** | Ananya Sharma (`EMP-019`) | `ananya@kernl.hr` | `Kernl@2026!` |
| **IT Intern (`INTERN` · `IT`)** | Aarav Singh (`EMP-016`) | `aarav@kernl.it` | `Kernl@2026!` |

*(All 39 non-admin seeded employees in `/data/core/users.json` start with password `Kernl@2026!`. Need new credentials? Sign in as Admin and provision an employee in `/access-control`, or invite & activate via `/register`.)*

---

## Normalized `/data` Structure & Oracle Free Tier Migration

All **27 relational tables** are stored flat in domain subfolders under `/data/`, matching [oracle/schema.sql](oracle/schema.sql) 1:1:

- `data/core/`: `departments.json`, `users.json`, `user_managed_departments.json`, `invites.json`, `settings.json`
- `data/it/`: `projects.json`, `project_members.json`, `tasks.json`, `comments.json`, `incidents.json`
- `data/hr/`: `staffing_requests.json`, `leaves.json`, `team_history.json` (plus `resumes/` PDFs)
- `data/finance/`: `budgets.json`, `invoices.json`, `expenses.json`, `salary_increments.json`, `payroll_runs.json`, `payroll_entries.json`
- `data/law/`: `contracts.json`, `compliance_items.json`
- `data/admin/`: `assets.json`, `tickets.json`, `announcements.json`
- `data/system/`: `audit_logs.json`, `refresh_tokens.json`, `chat_messages.json`

### Codebase Organization
- `lib/types/` — Domain TypeScript definitions (`org`, `it`, `hr`, `finance`, `law`, `admin`)
- `lib/rbac/` — Role permissions (`roles.ts`) and department/workflow guards (`departments.ts`)
- `lib/db/repositories/` — Domain DAO repositories + atomic locked file persistence ([json-store.ts](lib/db/json-store.ts))
- `lib/db/seed/` — Domain seed builders ([seed/index.ts](lib/db/seed/index.ts))
- `oracle/` — [Oracle DDL schema](oracle/schema.sql), [seed export](oracle/seed_from_data.sql), and [Migration Guide](oracle/MIGRATION.md)

---

## Local Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Seed all 27 normalized tables in /data
npx tsx scripts/seed-data.ts

# 3. Run development server
npm run dev

# 4. (Optional) Export current /data tables to Oracle INSERT SQL
npx tsx scripts/export-to-oracle.ts
```

Open `http://localhost:3000/login` and sign in with `mohit@kernl.admin` / `Mohit@2808`.
