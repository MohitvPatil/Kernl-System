# Kernl System — Internal Organization Guide

Kernl System is an internal operations portal for a **B2B & B2C IT organization** with **5 departments** (`IT`, `HR`, `FINANCE`, `LAW`, `ADMIN`) and a strict **role pyramid**. All data is stored in `/data/*.json` (24 tables) with matching **Oracle Free Tier** SQL (`oracle/schema.sql` and `oracle/seed_from_data.sql`).

---

## 1. What Each Department Does

### 1. Information Technology (`IT`) — Head: `CTO` (`CXO`)
- **Projects & Delivery (`/projects`, `/projects/[id]`)**: Manages B2B SaaS client projects and B2C consumer app releases across `PLANNING`, `ONGOING`, `ON_HOLD`, and `COMPLETED`.
- **Single-Team Assignment & Bench Rule**: Managers assign employees to project teams with specific roles/positions (`POST /api/projects/[id]/members`). Removing a member sets their `teamStatus` back to `null` (available bench) and archives their assignment in `teamHistory`.
- **Tasks & Deadlines (`/tasks`, `/deadlines`)**: Kanban board (`TODO` -> `IN_PROGRESS` -> `REVIEW` -> `COMPLETED`), due dates, and task comments (`completed`, `onIt`, `scheduled` metrics tracked per employee).
- **IT Staffing Requests (`/hr`)**: Managers request new hires or cross-team transfers directly from HR when building a project team.
- **Production Incidents & SLA Desk (`/projects`)**: Log and resolve `SEV1`–`SEV3` incidents across `B2B_SAAS`, `B2C_APP`, `ORACLE_DB`, and `INFRA_SECURITY` (`INVESTIGATING` -> `MITIGATED` -> `RESOLVED`).
- **Team Chat (`/chat`)**: Project rooms and 1-on-1 DMs across the organization.

### 2. Human Resources (`HR`) — Head: `CHRO` (`CXO`)
- **Hiring & Bench Lifecycle (`/hr`, `/employees`)**: Onboards new hires onto the bench (`teamStatus: null`), fulfills IT/department hiring requests, and approves cross-team transfers.
- **Employee PDF Resumes (`/employees`, `/hr`)**: Upload and view employee resume PDFs (`/api/employees/[id]/resume`) alongside past team history and task stats.
- **Salary Increment Proposals (`/hr`, `/finance`)**: HR `SENIOR+` (or a Dept `CXO`) proposes pay hikes with effective dates and appraisal notes; Finance reviews and approves before salaries update.
- **Leaves & WFH (`/hr`)**: Employees apply for `ANNUAL`, `SICK`, `CASUAL`, `PARENTAL`, or `WFH` leave; department Managers or HR `SENIOR+` approve/reject (self-approval blocked).
- **Automated Offboarding (`/employees`)**: Offboarding an employee (`DELETE /api/employees/[id]`) removes them from active project teams, resets `teamStatus: null`, and automatically opens an `OFFBOARDING` Admin Ops ticket listing their assigned laptops/badges for reclamation.

### 3. Finance & Accounting (`FINANCE`) — Head: `CFO` (`CXO`)
- **Enterprise P&L & Budgets (`/finance`)**: Tracks B2B contracts + B2C subscription revenue, receivables, approved expenses, department budget limits, and year-to-date net P&L.
- **Client Invoices (`/finance`)**: Issues B2B/B2C invoices linked to projects, marks them `SENT` / `PAID` / `OVERDUE`, and exports CSV reports.
- **Expense Approvals (`/finance`)**: Managers submit department/cloud/vendor expenses. Finance `MANAGER` approves expenses up to ₹2,00,000; amounts above ₹2,00,000 require `FINANCE DIRECTOR`, `CFO`, `CEO`, or `ADMIN`.
- **Salary Increment Approvals (`/finance`)**: Approves/rejects HR proposals (`<= 20%` by Finance `MANAGER+`; `> 20%` or `DIRECTOR`+ targets require Finance `DIRECTOR`, `CFO`, `CEO`, or `ADMIN`).
- **Monthly Payroll Runs (`/finance`)**: Snapshots active salaries into `payroll_runs.json` and exports payroll CSV sheets.

### 4. Law & Compliance (`LAW`) — Head: `CLO` (`CXO`)
- **Contracts & Agreements Desk (`/law`)**: Tracks `B2B_MSA`, `DPA`, `NDA`, `VENDOR_AGREEMENT`, and `PARTNERSHIP` agreements with counterparties, contract values, and expiry dates. Managers/HR submit drafts; Law `SENIOR+` / `CLO` vet and mark contracts `SIGNED`.
- **Regulatory Compliance (`/law`)**: Tracks `DPDP`, `GDPR`, `SOC2`, `ISO27001`, and `IP_TRADEMARK` controls with owners, audit dates, and risk status.
- **Audit Logs (`/access-control`, `/api/audit`)**: Law `SENIOR+` and `CLO` can inspect compliance and security audit trails across the org.

### 5. Corporate Administration & Operations (`ADMIN`) — Head: `CAO` (`CXO`) + Apex `CEO` / `ADMIN`
- **MDM & Asset Inventory (`/admin-ops`)**: Registers company laptops, phones, servers, security badges, and SaaS seats; assigns assets to staff and reclaims them (`IN_STOCK` / `ASSIGNED` / `MAINTENANCE` / `RETIRED`).
- **Internal Helpdesk & Facilities (`/admin-ops`)**: Any employee can submit `IT_ACCESS`, `HARDWARE`, `FACILITIES`, `TRAVEL_PROCUREMENT`, or `OFFBOARDING` tickets; `ADMIN` `SENIOR+` / `CAO` triage and resolve them.
- **Org Announcements & Settings (`/dashboard`, `/settings`, `/access-control`)**: Company/department pinned notices (`CXO`/`DIRECTOR`/`CEO`/`ADMIN`), organization-wide settings, and strict user/role governance.

---

## 2. What Every Role Does & Has Access To

All logins use strict email + password authentication (`bcryptjs` + HTTP-only JWT cookies).

| Role | Rank | Scope | What They Can Do & Access |
|---|---:|---|---|
| **`ADMIN`** (System Admin) | 100 | Global (All 5 Depts) | Full control over every module, user, role assignment, CXO dept ownership, org settings, finance, HR, legal, admin ops, and audit logs. |
| **`CEO`** | 100 | Global (All 5 Depts) | Complete executive control matching `ADMIN` across all 5 departments, budgets, approvals, hiring, announcements, and audit logs. |
| **`CXO`** (`CTO`, `CHRO`, `CLO`, `CFO`, `CAO`) | 80 | Assigned Dept | Full control within their assigned department (provision/edit staff up to `DIRECTOR`, manage dept projects/tasks/chat, view dept PII/salaries & audit logs, post announcements, propose dept increments). Cross-dept writes return `403`. |
| **`DIRECTOR`** (VP / Director) | 65 | Assigned Dept | Oversees department divisions, creates/manages projects & teams, requests staff from HR, manages roles up to `MANAGER`, views dept audit logs, approves dept leaves, posts dept announcements. `FINANCE DIRECTOR` approves all increments & expenses (`> 20%` and `> ₹2L`). |
| **`MANAGER`** | 50 | Team / Pod | Creates/manages projects, assigns/removes project team members (`teamStatus` lifecycle), submits HR hiring/transfer requests, creates/assigns tasks, submits contracts & expenses, approves team leaves. `FINANCE MANAGER` manages invoices/payroll & approves increments `<= 20%` / expenses `<= ₹2L`. |
| **`SENIOR`** (Lead / Specialist) | 35 | Squad + Dept Desk | Creates/edits own projects, assigns tasks, mentors juniors. Plus **Department Specialist Powers**: <br>• **`IT SENIOR`**: Mitigates/resolves SEV1–SEV3 incidents.<br>• **`HR SENIOR`**: Hires onto bench, approves transfers, uploads/views resumes, views non-exec PII/salaries, proposes increments, approves leaves.<br>• **`FINANCE SENIOR`**: Views enterprise P&L ledger, invoices, expenses, and employee salaries.<br>• **`LAW SENIOR`**: Vets/signs contracts, updates DPDP/GDPR/SOC2 compliance, views audit logs.<br>• **`ADMIN SENIOR`**: Assigns/reclaims MDM assets and resolves helpdesk/offboarding tickets. |
| **`MID`** | 25 | Assigned Dept | Views dept projects & directory (`salary`/`phone`/`address` hidden), creates & updates own tasks, uses Team Chat, applies for leaves, raises Admin Ops tickets, logs IT incidents. |
| **`JUNIOR`** | 15 | Assigned Dept | Executes assigned tasks & creates basic tasks (`tasks:create`, `tasks:update_own`), chats, applies for leaves, raises Admin Ops tickets, logs IT incidents. No deletes, no role edits, no PII/finance access. |
| **`INTERN`** | 5 | Assigned Projects Only | Strictly sees only projects they are assigned to, updates status/comments on their own assigned tasks only. Can chat, apply for leaves, raise helpdesk tickets, and log incidents. Blocked from creating/deleting projects or tasks, viewing peers' PII/salaries, or viewing audit logs. |

---

## 3. System Check: Applied vs Remaining (Real-Org Comparison)

### Verified & Working End-to-End
- **5-Department Isolation + Role Pyramid**: `ADMIN`/`CEO` global control, per-dept `CXO` locks (`403` cross-dept), and specialist permissions for `HR`, `FINANCE`, `LAW`, `ADMIN`, and `IT`.
- **Single-Team Enforcement + Bench (`teamStatus: null`)**: Project removal resets employee `teamStatus` to `null`; hiring/transfers flow through HR; employee resumes are stored and served as PDFs.
- **Cross-Department Workflows**:
  - `IT Manager` -> **HR Staffing Desk** -> **New Hire** -> `IT Team` -> `Team Chat`.
  - `HR` -> **Salary Increment Proposal** -> **Finance Tiered Approval** -> **Updated Salary & Payroll CSV**.
  - `IT/Manager` -> **Contract Submission** -> **Law Review & Sign-Off**.
  - `HR/CXO Offboarding` -> **Project Team Removal (`teamStatus: null`)** -> **Auto-Created Admin Ops `OFFBOARDING` Ticket** to reclaim assets & revoke access.

### Remaining Items (Production Deployment Only)
These require external cloud credentials/services when moving beyond local `/data` testing:
1. **Oracle Autonomous DB Cutover**: Run `oracle/schema.sql` + `oracle/seed_from_data.sql` and wire `node-oracledb` behind `lib/db/repositories.ts`.
2. **External Notifications**: Connect SMTP / Slack / Teams webhooks for instant email/push alerts on leave approvals, SEV1 incidents, and offboarding tickets.
3. **Enterprise SSO & Payment Webhooks**: Connect SAML/OIDC (Okta/Google Workspace) for corporate SSO and Razorpay/Stripe webhooks to auto-reconcile B2C/B2B invoices.
4. **Object Storage for Resumes/Contracts**: Store uploaded PDF resumes and signed MSA PDFs in OCI Object Storage / S3 instead of local disk uploads.
