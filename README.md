# Kernl System — Enterprise Management System (EMS)

**Kernl System** is a centralized **Enterprise Management System (EMS)** built for an IT company across **12 departments** (`EXEC`, `IT`, `HR`, `FINANCE`, `LAW`, `ADMIN`, `OPERATIONS`, `SALES`, `PROCUREMENT`, `QA`, `SECURITY`, `SUPPORT`), **12 system roles**, configurable **positions & branches**, a **Centralized Approval Workflow Engine**, an **Employee Self-Service Portal**, and **16 role/position dashboards**.

It runs with Next.js 15 App Router, React, TypeScript, Tailwind CSS, Recharts, Zod, `bcryptjs`, and HTTP-only JWT cookies over **58 normalized `/data/<domain>/*.json` tables** engineered for 1:1 migration to **Oracle Autonomous Database Free Tier**.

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

## 12 Department Portals & Core EMS Systems

| Portal | Scope / Owner | Key Modules |
|---|---|---|
| **Executive & Dashboards** (`/dashboard`) | 16 Personas | Distinct server-filtered dashboards (`Super Admin`, `Chairman`, `CEO`, `COO`, `CTO`, `CFO`, `CHRO`, `CISO`, `CLO`, `CMO`, `Dept Head`, `Manager`, `Team Lead`, `Auditor`, `Employee`, `Intern`) |
| **Employee Portal** (`/portal`) | All Staff | Attendance clock-in/out, personal salary slips, holiday calendar, company policies handbook, travel & confidential grievances |
| **Approval Engine** (`/approvals`) | Cross-Dept | Multi-stage sequential approvals with separation of duties (`403` self-approval block), delegated limits, and immutable audit trail |
| **IT & Engineering** (`/projects`, `/tasks`) | CTO | Projects, single-team bench rule (`teamStatus: null`), Kanban tasks + Manager verification, SEV incidents |
| **Human Resources** (`/hr`, `/employees`) | CHRO | Staffing desk, ATS jobs & candidates, appraisals, leaves, PDF resumes, grievances, salary increment proposals, automated offboarding |
| **Finance & Accounts** (`/finance`) | CFO | Enterprise P&L, department budgets, B2B/B2C invoicing, tiered expense/increment approvals, payroll runs & CSV |
| **Legal & Compliance** (`/law`) | CLO | B2B MSAs/DPAs/NDAs, vendor contracts, DPDP/GDPR/SOC2 compliance tracker, security audit logs |
| **Administration** (`/admin-ops`, `/access-control`) | CAO / Admin | MDM devices, helpdesk tickets, meeting rooms, visitors, travel approvals, configurable positions & branches |
| **Operations & PMO** (`/operations`) | COO | Agile sprints, billable weekly timesheets, IT software licenses |
| **Sales & Marketing** (`/sales`) | CMO | Client accounts, lead pipeline stages, commercial proposals |
| **Procurement** (`/procurement`) | Procurement Head | Approved vendor registry, purchase requests wired into `/approvals`, POs |
| **Quality Assurance** (`/qa`) | QA Head | Test suites, execution gating, defects & verification workflow |
| **Information Security** (`/security`) | CISO | Security incidents, CVE remediation tracker, quarterly access reviews |
| **Customer Support** (`/support`) | Support Head | Enterprise B2B & B2C support tickets, SLA breach alerts, CSAT |
| **Reports & Analytics** (`/reports`) | Authorized Leads+ | Dynamic Recharts analytics, CSV export, Print/PDF export |

*(See [project.md](project.md) for the full organizational workflow guide and role matrix.)*

---

## Organization Structure & 9-Tier Role Pyramid (10 Roles)

1. **Apex Authority (`ADMIN`, `CEO`)** — Rank `100` — Global read/write authority across all 5 departments, CXO assignments, budgets, settings, and audit trails (**Executive Dashboard**).
2. **Department C-Suite (`CXO`)** — Rank `95` — Dedicated executive per department (`CTO`, `CHRO`, `CLO`, `CFO`, `CAO`) with **`CEO = CXO`** full control strictly inside their assigned department (**Dept Executive Dashboard**).
3. **VP / Director (`DIRECTOR`)** — Rank `75` — Division leadership, project delivery, leaves, announcements, task verification, and executive Finance approvals (**Manager Dashboard**).
4. **Senior Manager (`SENIOR_MANAGER`)** — Rank `60` — Multi-team delivery manager: assigns engineers across pods, marks `URGENT` priorities, and verifies/approves `REVIEW` tasks (**Manager Dashboard**).
5. **Manager (`MANAGER`)** — Rank `50` — Team management, HR staffing/transfer requests, task assignment & urgency, `REVIEW -> COMPLETED` verification, contracts/expenses submission, and standard Finance approvals (**Manager Dashboard**).
6. **Senior / Lead (`SENIOR`, e.g. `SDE-3`)** — Rank `35` — Executes tasks (`REVIEW` submission only — Manager approves completion) plus department-specialist access (`HR`: hiring & increments; `FINANCE`: ledger & payroll views; `LAW`: contract sign-off & audit logs; `ADMIN`: assets & helpdesk; `IT`: incident resolution) (**Developer Dashboard**).
7. **Mid-Level (`MID`, e.g. `SDE-2`, `MERN Stack`, `QA`)** — Rank `25` — Core contributor executing assigned tasks (`TODO -> IN_PROGRESS -> REVIEW`) with PII/compensation redacted (**Developer Dashboard**).
8. **Junior (`JUNIOR`, e.g. `SDE-1`, `Software Developer`)** — Rank `15` — Guided contributor executing assigned tasks (`TODO -> IN_PROGRESS -> REVIEW`); no deletions, no role edits, no direct task completion, no sensitive records (**Developer Dashboard**).
9. **Intern (`INTERN`)** — Rank `5` — Sees assigned projects only; updates/comments on own assigned tasks (`TODO -> IN_PROGRESS -> REVIEW`); can use Team Chat, apply for leaves, raise helpdesk tickets, and log incidents (**Developer Dashboard**).

---

## Initial Seeded Credentials (Strict Email + Password Auth)

Corporate email convention: **`firstname@kernl.<department>`** (100 active seeded employees across all 5 departments).

### Mohit's Full-Control Credentials Across All 5 Departments
Every department has a dedicated credential with password **`Mohit@2808`** giving full access to that department (and `mohit@kernl.admin` holds global Apex `ADMIN` access across all 5 departments):

| Department Scope | Email | Role | Password |
|---|---|---|---|
| **Global + Admin (`ADMIN`, `*`)** | `mohit@kernl.admin` (`EMP-001`) | `ADMIN` | `Mohit@2808` |
| **IT Department (`IT`)** | `mohit@kernl.it` (`EMP-041`) | `CXO` (CTO Lead) | `Mohit@2808` |
| **HR Department (`HR`)** | `mohit@kernl.hr` (`EMP-042`) | `CXO` (CHRO Lead) | `Mohit@2808` |
| **Law Department (`LAW`)** | `mohit@kernl.law` (`EMP-043`) | `CXO` (CLO Lead) | `Mohit@2808` |
| **Finance Department (`FINANCE`)** | `mohit@kernl.finance` (`EMP-044`) | `CXO` (CFO Lead) | `Mohit@2808` |

### Other Sample Credentials (`Kernl@2026!`)
| Role | Name | Email | Password |
|---|---|---|---|
| **CEO (`CEO`)** | Vikramaditya Rao (`EMP-002`) | `vikramaditya@kernl.admin` | `Kernl@2026!` |
| **CTO (`CXO` · `IT`)** | Arjun Mehta (`EMP-003`) | `arjun@kernl.it` | `Kernl@2026!` |
| **CHRO (`CXO` · `HR`)** | Meera Nair (`EMP-004`) | `meera@kernl.hr` | `Kernl@2026!` |
| **CLO (`CXO` · `LAW`)** | Nisha Bansal (`EMP-005`) | `nisha@kernl.law` | `Kernl@2026!` |
| **CFO (`CXO` · `FINANCE`)** | Priya Deshmukh (`EMP-006`) | `priya@kernl.finance` | `Kernl@2026!` |
| **CAO (`CXO` · `ADMIN`)** | Kabir Malhotra (`EMP-007`) | `kabir@kernl.admin` | `Kernl@2026!` |
| **Senior Manager (`SENIOR_MANAGER` · `IT`)** | Neha Kulkarni (`EMP-008`) | `neha@kernl.it` | `Kernl@2026!` |
| **SDE-2 / MERN (`MID` · `IT`)** | Aditya Verma (`EMP-011`) | `aditya@kernl.it` | `Kernl@2026!` |
| **Senior HR (`SENIOR` · `HR`)** | Ananya Sharma (`EMP-019`) | `ananya@kernl.hr` | `Kernl@2026!` |
| **IT Intern (`INTERN` · `IT`)** | Aarav Singh (`EMP-016`) | `aarav@kernl.it` | `Kernl@2026!` |
| **Chairman / Owner (`CEO` · `EXEC`)** | Rajeshwar Singhania (`EMP-101`) | `chairman@kernl.exec` | `Kernl@2026!` |
| **COO (`CXO` · `OPERATIONS`)** | Siddharth Menon (`EMP-102`) | `coo@kernl.operations` | `Kernl@2026!` |
| **CISO (`CXO` · `SECURITY`)** | Raghavendra Rao (`EMP-103`) | `ciso@kernl.security` | `Kernl@2026!` |
| **CMO (`CXO` · `SALES`)** | Nandini Kapur (`EMP-104`) | `cmo@kernl.sales` | `Kernl@2026!` |
| **Auditor (`AUDITOR` · `FINANCE`)** | Gaurav Chhabra (`EMP-108`) | `auditor@kernl.admin` | `Kernl@2026!` |
| **Technical Lead (`TEAM_LEAD` · `IT`)** | Karthik Subramanian (`EMP-109`) | `techlead@kernl.it` | `Kernl@2026!` |

*(All 115 non-Mohit seeded employees in `/data/core/users.json` start with password `Kernl@2026!`. Need new credentials? Sign in as Admin and provision an employee in `/access-control`, or invite & activate via `/register`.)*

---

## Normalized `/data` Structure & Oracle Free Tier Migration

All **58 relational tables** are stored flat in domain subfolders under `/data/`, matching [oracle/schema.sql](oracle/schema.sql) 1:1:

- `data/core/`: `departments.json`, `branches.json`, `positions.json`, `holidays.json`, `teams.json`, `users.json`, `user_managed_departments.json`, `invites.json`, `settings.json`
- `data/it/`: `projects.json`, `project_members.json`, `tasks.json`, `comments.json`, `incidents.json`, `software_licenses.json`
- `data/hr/`: `staffing_requests.json`, `leaves.json`, `team_history.json`, `attendance.json`, `jobs.json`, `candidates.json`, `appraisals.json`, `grievances.json`, `policies.json` (plus `resumes/` PDFs)
- `data/finance/`: `budgets.json`, `invoices.json`, `expenses.json`, `salary_increments.json`, `payroll_runs.json`, `payroll_entries.json`
- `data/law/`: `contracts.json`, `compliance_items.json`
- `data/admin/`: `assets.json`, `tickets.json`, `announcements.json`, `meeting_rooms.json`, `room_bookings.json`, `visitors.json`, `travel_requests.json`
- `data/operations/`, `sales/`, `procurement/`, `qa/`, `security/`, `support/`: Domain operational records (`sprints`, `timesheets`, `clients`, `leads`, `proposals`, `vendors`, `purchase_orders`, `test_cases`, `defects`, `incidents`, `vulnerabilities`, `access_reviews`, `tickets`)
- `data/system/`: `approval_workflows.json`, `approval_requests.json`, `notifications.json`, `audit_logs.json`, `refresh_tokens.json`, `chat_messages.json`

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
