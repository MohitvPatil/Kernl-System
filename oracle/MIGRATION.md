# Migrating `/data` JSON Database to Oracle Free Tier

Kernl System currently persists all tables in the `/data/*.json` folder through a clean repository layer (`lib/db/repositories.ts`). Every table and column matches `oracle/schema.sql` 1:1 so migrating to **Oracle Autonomous Database (Always Free)** or **Oracle Database 23ai Free** requires no business-logic rewrite.

## 1. Current `/data` Tables -> Oracle Tables Mapping

| `/data` JSON File | Oracle Table | Primary Key |
|---|---|---|
| `data/departments.json` | `DEPARTMENTS` | `CODE` |
| `data/users.json` | `USERS` | `ID` |
| `data/projects.json` | `PROJECTS` | `ID` |
| `data/project_members.json` | `PROJECT_MEMBERS` | `ID` |
| `data/tasks.json` | `TASKS` | `ID` |
| `data/comments.json` | `TASK_COMMENTS` | `ID` |
| `data/invites.json` | `PROJECT_INVITES` | `ID` |
| `data/refresh_tokens.json` | `REFRESH_TOKENS` | `ID` |
| `data/audit_logs.json` | `AUDIT_LOGS` | `ID` |
| `data/settings.json` | `ORG_SETTINGS` | `ID` |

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
