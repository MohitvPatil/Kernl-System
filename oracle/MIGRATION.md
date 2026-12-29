# Migrating `/data` JSON Database to Oracle Free Tier

> **Status: Pending** — The system currently uses the 70 normalized JSON tables under `/data/<domain>/*.json` as its active database (`DB_DRIVER="json"`).

Kernl System persists all domain tables through repository DAOs in [`lib/db/repositories/`](../lib/db/repositories) aligned 1:1 with `oracle/schema.sql` so migrating to **Oracle Autonomous Database (Always Free)** or **Oracle Database 23ai Free** requires no business-logic rewrite.

## 1. Key `/data` Tables -> Oracle Tables Mapping (70 Tables Across 13 Domains)

| `/data` Domain Folder | Oracle Tables | Details |
|---|---|---|
| `data/core/` | `DEPARTMENTS`, `BRANCHES`, `DIVISIONS`, `POSITIONS`, `ROLES`, `PERMISSIONS`, `ROLE_PERMISSIONS`, `USER_ROLES`, `USER_PERMISSIONS`, `EMPLOYEE_POSITIONS`, `REPORTING_RELATIONSHIPS`, `HOLIDAYS`, `TEAMS`, `USERS`, `USER_MANAGED_DEPARTMENTS`, `PROJECT_INVITES`, `ORG_SETTINGS` | 17 core org & RBAC tables |
| `data/it/` | `PROJECTS`, `PROJECT_MEMBERS`, `TASKS`, `TASK_COMMENTS`, `IT_INCIDENTS`, `SOFTWARE_LICENSES` | 6 IT & project delivery tables |
| `data/hr/` | `STAFFING_REQUESTS`, `HR_LEAVES`, `EMPLOYEE_TEAM_HISTORY`, `ATTENDANCE`, `JOBS`, `CANDIDATES`, `APPRAISALS`, `GRIEVANCES`, `POLICIES` | 9 HR & talent tables |
| `data/finance/` | `DEPARTMENT_BUDGETS`, `FINANCE_INVOICES`, `FINANCE_EXPENSES`, `SALARY_INCREMENTS`, `PAYROLL_RUNS`, `PAYROLL_ENTRIES` | 6 finance & payroll tables |
| `data/law/` | `LEGAL_CONTRACTS`, `COMPLIANCE_ITEMS` | 2 legal & compliance tables |
| `data/admin/` | `ADMIN_ASSETS`, `ADMIN_TICKETS`, `ANNOUNCEMENTS`, `MEETING_ROOMS`, `ROOM_BOOKINGS`, `VISITORS`, `TRAVEL_REQUESTS` | 7 admin & facilities tables |
| `data/operations/`, `sales/`, `procurement/`, `qa/`, `security/`, `support/` | `SPRINTS`, `TIMESHEETS`, `CLIENTS`, `LEADS`, `PROPOSALS`, `VENDORS`, `PURCHASE_ORDERS`, `TEST_CASES`, `DEFECTS`, `SECURITY_INCIDENTS`, `VULNERABILITIES`, `ACCESS_REVIEWS`, `SUPPORT_TICKETS` | 13 operational department tables |
| `data/system/` | `APPROVAL_WORKFLOWS`, `APPROVAL_REQUESTS`, `DASHBOARD_LAYOUTS`, `USER_DASHBOARD_PREFS`, `ROLE_ASSIGNMENTS`, `LOGIN_HISTORY`, `NOTIFICATIONS`, `AUDIT_LOGS`, `REFRESH_TOKENS`, `CHAT_MESSAGES` | 10 workflow, audit & auth tables |

*(See [`../architecture.md`](../architecture.md) for the complete ERD and column schema across all 70 tables.)*

## 2. Step-by-Step Oracle Free Tier Cutover

1. **Provision Oracle Always Free Autonomous DB (ATP/AJD)** in OCI and download the connection wallet (or use one-way TLS connection string).
2. **Apply DDL**: Execute `oracle/schema.sql` in OCI Database Actions (SQL Worksheet) or SQLcl.
3. **Export `/data/*.json` to Oracle SQL**:
   ```bash
   npx tsx scripts/export-to-oracle.ts
   ```
   This reads your live `/data/*.json` files and writes `oracle/seed_from_data.sql` with `INSERT` statements ready for SQLcl / SQL Worksheet.
4. **Install `oracledb` (Thin Mode — no native Instant Client needed)**:
   ```bash
   npm install oracledb
   ```
5. **Configure `.env`**:
   ```env
   DB_DRIVER=oracle
   ORACLE_USER=KERNL_APP
   ORACLE_PASSWORD=your_strong_password
   ORACLE_CONNECT_STRING="your_tns_alias_or_descriptor"
   ```
6. **Swap Repository Backend**: Update `lib/db/repositories.ts` to execute Oracle SQL queries via `oracledb` pool when `isOracleConfigured()` is `true`.
