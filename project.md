# Kernl System — Enterprise Management System (EMS) Guide

Kernl System is a unified **Enterprise Management System (EMS)** for a **B2B & B2C IT organization** covering **12 departments** (`EXEC`, `IT`, `HR`, `FINANCE`, `LAW`, `ADMIN`, `OPERATIONS`, `SALES`, `PROCUREMENT`, `QA`, `SECURITY`, `SUPPORT`) and **12 roles across 6 organizational levels**. All 58 relational tables live in `/data/<domain>/*.json` with matching **Oracle Free Tier** SQL (`oracle/schema.sql` and `oracle/seed_from_data.sql`).

---

## 1. Department Portals & Capabilities

1. **Executive Management (`EXEC`)**: Chairman/Owner & CEO oversight, enterprise revenue/spend, 12-department scorecard, risk alerts, and executive sign-offs (`/dashboard`, `/reports`).
2. **Information Technology (`IT`) — Head: `CTO`**: Projects, Kanban tasks & Manager verification (`/tasks`), SEV1–SEV3 incident SLA desk (`/projects`), software licenses (`/operations`), and helpdesk tickets.
3. **Human Resources (`HR`) — Head: `CHRO`**: Bench staffing desk, ATS hiring & candidates, attendance, leaves, appraisals, PDF resumes, salary increment proposals, grievances, and automated offboarding (`/hr`, `/employees`).
4. **Finance & Accounts (`FINANCE`) — Head: `CFO`**: Enterprise P&L, department budgets, B2B/B2C invoicing, tiered expense (`> ₹2L`) and increment (`> 20%`) approvals, and monthly payroll runs (`/finance`).
5. **Legal & Compliance (`LAW`) — Head: `CLO`**: B2B MSAs/DPAs/NDAs, vendor agreements, regulatory compliance (`DPDP`, `GDPR`, `SOC2`, `ISO27001`), and security audit trails (`/law`, `/access-control`).
6. **Administration (`ADMIN`) — Head: `CAO`**: MDM laptop/hardware assets, internal helpdesk & offboarding tickets, meeting room bookings, visitor desk, travel approvals (`/admin-ops`), configurable positions & branches (`/access-control`).
7. **Operations & PMO (`OPERATIONS`) — Head: `COO`**: Agile sprints, velocity tracking, billable/non-billable weekly timesheets, and client deliverables (`/operations`).
8. **Sales & Marketing (`SALES`) — Head: `CMO`**: B2B client accounts, lead pipeline stages, and client commercial proposals (`/sales`).
9. **Procurement & Vendor Management (`PROCUREMENT`)**: Approved vendor registry, purchase requests wired into the Approval Engine, Purchase Orders, and Goods Receipts (`/procurement`).
10. **Quality Assurance (`QA`)**: Test case suites, automated/manual pass-fail execution, defect lifecycle, and QA Lead/Manager release verification (`/qa`).
11. **Information Security (`SECURITY`) — Head: `CISO`**: Security incident tracking, CVE vulnerability remediation, and quarterly RBAC access reviews (`/security`).
12. **Customer Support (`SUPPORT`)**: B2B Enterprise & B2C consumer support tickets, SLA breach monitoring, escalations, and CSAT scores (`/support`).

---

## 2. Core Cross-Department Systems

- **16 Persona Dashboards (`/dashboard`)**: Separate views resolved server-side via `/api/dashboard/summary` for `SUPER_ADMIN`, `CHAIRMAN`, `CEO`, `COO`, `CTO`, `CFO`, `CHRO`, `CISO`, `CLO`, `CMO`, `DEPT_HEAD`, `MANAGER`, `TEAM_LEAD`, `AUDITOR`, `SENIOR_EMPLOYEE`, `EMPLOYEE`, and `INTERN`.
- **Centralized Approval Workflow Engine (`/approvals`)**: Multi-step sequential workflows (`LEAVE`, `EXPENSE`, `PURCHASE_REQUEST`, `CLIENT_CONTRACT`, `IT_ACCESS`) enforcing **separation of duties** (self-approval returns `403`), monetary thresholds, `RETURNED`/`ESCALATED`/`CANCELLED` states, and immutable history trails.
- **Central Employee Self-Service Portal (`/portal`)**: Daily attendance check-in/out (`PRESENT`/`WFH`), personal salary slips, holiday calendar, company policies handbook, travel requests, and confidential HR grievances.
- **Enterprise Reports & Analytics (`/reports`)**: RBAC-gated real-time reports with Recharts visualizations, CSV export (`?format=csv`), and Printable PDF output.
- **Notifications & Team Chat (`/api/notifications`, `/chat`)**: Live unread notification bell triggered by approvals, assignments, and operational updates alongside project rooms and 1-on-1 DMs.

---

## 3. Role Hierarchy & Access Boundaries

| Role | Rank | Scope | Access Summary |
|---|---:|---|---|
| **`ADMIN`** (Super Admin) | 100 | Global Technical | Manages users, roles, configurable positions, branches, integrations, audit logs, and system settings. |
| **`CEO`** (`Chairman` / `CEO`) | 100 | Global Enterprise | Full executive visibility across all 12 departments, financial summaries, strategic approvals, and compliance. |
| **`CXO`** (`COO`, `CTO`, `CFO`, `CHRO`, `CISO`, `CLO`, `CMO`, `CAO`) | 95 | Assigned Dept | Full department executive control inside their assigned department (`403` cross-department). |
| **`DIRECTOR`** (Department Head) | 75 | Assigned Dept | Division/dept oversight, budgets, staffing, approvals, and task verification. |
| **`AUDITOR`** | 70 | Global Read-Only | Independent read-only review of audit logs, finance P&L, contracts, compliance, and approvals (`403` on all mutations). |
| **`SENIOR_MANAGER`** / **`MANAGER`** | 60 / 50 | Dept / Team | Assigns tasks & staff, marks `URGENT`, verifies developer `REVIEW -> COMPLETED`, approves standard workflows & leaves. |
| **`TEAM_LEAD`** | 42 | Squad | Level 4 supervisor distributing squad tasks and reviewing WIP/QA submissions before Manager completion sign-off. |
| **`SENIOR`** / **`MID`** / **`JUNIOR`** | 35–15 | Individual + Dept Desk | Executes assigned tasks (`TODO -> IN_PROGRESS -> REVIEW`), uses Portal (`/portal`), submits expenses/leaves; `SENIOR` gets domain desk authority (`HR`, `FINANCE`, `LAW`, `IT`, `QA`, `SECURITY`). |
| **`INTERN`** | 5 | Assigned Projects | Restricted trainee access: assigned projects & tasks only (`REVIEW` submission), Portal attendance/leaves, helpdesk, and chat. |
