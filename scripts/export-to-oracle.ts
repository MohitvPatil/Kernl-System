import fs from "fs/promises";
import path from "path";
import { readTableRaw } from "@/lib/db/json-store";
import type {
  AuditLogRecord,
  CommentRecord,
  DepartmentRecord,
  InviteRecord,
  OrgSettingsRecord,
  ProjectMemberRecord,
  ProjectRecord,
  TaskRecord,
  UserRecord,
} from "@/lib/org-types";

function sqlStr(val: string | null | undefined): string {
  if (val === null || val === undefined) return "NULL";
  return `'${val.replace(/'/g, "''")}'`;
}

function sqlTs(val: string | null | undefined): string {
  if (!val) return "NULL";
  return `TO_TIMESTAMP_TZ(${sqlStr(val)}, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')`;
}

async function main() {
  const departments = await readTableRaw<DepartmentRecord>("departments");
  const users = await readTableRaw<UserRecord>("users");
  const projects = await readTableRaw<ProjectRecord>("projects");
  const members = await readTableRaw<ProjectMemberRecord>("project_members");
  const tasks = await readTableRaw<TaskRecord>("tasks");
  const comments = await readTableRaw<CommentRecord>("comments");
  const invites = await readTableRaw<InviteRecord>("invites");
  const auditLogs = await readTableRaw<AuditLogRecord>("audit_logs");
  const settings = await readTableRaw<OrgSettingsRecord>("settings");

  const lines: string[] = [
    "-- Generated from /data/*.json for Oracle Free Tier import",
    "SET DEFINE OFF;",
    "",
  ];

  for (const d of departments) {
    lines.push(
      `INSERT INTO DEPARTMENTS (CODE, NAME, DESCRIPTION, CXO_TITLE, HEAD_USER_ID, COST_CENTER, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(d.code)}, ${sqlStr(d.name)}, ${sqlStr(d.description)}, ${sqlStr(d.cxoTitle)}, ${sqlStr(d.headUserId)}, ${sqlStr(d.costCenter)}, ${sqlTs(d.createdAt)}, ${sqlTs(d.updatedAt)});`
    );
  }
  lines.push("");

  for (const u of users) {
    lines.push(
      `INSERT INTO USERS (ID, EMPLOYEE_ID, NAME, EMAIL, PASSWORD_HASH, IMAGE_URL, SYSTEM_ROLE, DEPARTMENT_CODE, MANAGED_DEPARTMENTS, POSITION, AVAILABILITY, PHONE, ADDRESS, SALARY, JOINED_DATE, REPORTS_TO_ID, STATUS, EMAIL_VERIFIED_AT, DELETED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(u.id)}, ${sqlStr(u.employeeId)}, ${sqlStr(u.name)}, ${sqlStr(u.email)}, ${sqlStr(u.passwordHash)}, ${sqlStr(u.imageUrl)}, ${sqlStr(u.systemRole)}, ${sqlStr(u.departmentCode)}, ${sqlStr(JSON.stringify(u.managedDepartments))}, ${sqlStr(u.position)}, ${sqlStr(u.availability)}, ${sqlStr(u.phone)}, ${sqlStr(u.address)}, ${sqlStr(u.salary)}, ${sqlStr(u.joinedDate)}, ${sqlStr(u.reportsToId)}, ${sqlStr(u.status)}, ${sqlTs(u.emailVerifiedAt)}, ${sqlTs(u.deletedAt)}, ${sqlTs(u.createdAt)}, ${sqlTs(u.updatedAt)});`
    );
  }
  lines.push("");

  for (const p of projects) {
    lines.push(
      `INSERT INTO PROJECTS (ID, TITLE, DESCRIPTION, DEPARTMENT_CODE, ASSIGNED_AT, DEADLINE, COMPLETED_AT, STATE, HEALTH, PROGRESS, OWNER_ID, DELETED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(p.id)}, ${sqlStr(p.title)}, ${sqlStr(p.description)}, ${sqlStr(p.departmentCode)}, ${sqlTs(p.assignedAt)}, ${sqlTs(p.deadline)}, ${sqlTs(p.completedAt)}, ${sqlStr(p.state)}, ${sqlStr(p.health)}, ${p.progress}, ${sqlStr(p.ownerId)}, ${sqlTs(p.deletedAt)}, ${sqlTs(p.createdAt)}, ${sqlTs(p.updatedAt)});`
    );
  }
  lines.push("");

  for (const m of members) {
    lines.push(
      `INSERT INTO PROJECT_MEMBERS (ID, PROJECT_ID, USER_ID, ROLE, POSITION, CREATED_AT) VALUES (${sqlStr(m.id)}, ${sqlStr(m.projectId)}, ${sqlStr(m.userId)}, ${sqlStr(m.role)}, ${sqlStr(m.position)}, ${sqlTs(m.createdAt)});`
    );
  }
  lines.push("");

  for (const t of tasks) {
    lines.push(
      `INSERT INTO TASKS (ID, TITLE, DESCRIPTION, STATUS, PRIORITY, DUE_DATE, SORT_ORDER, ASSIGNED_TO_ID, CREATED_BY_ID, PROJECT_ID, DEPARTMENT_CODE, DELETED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(t.id)}, ${sqlStr(t.title)}, ${sqlStr(t.description)}, ${sqlStr(t.status)}, ${sqlStr(t.priority)}, ${sqlTs(t.dueDate)}, ${t.order}, ${sqlStr(t.assignedToId)}, ${sqlStr(t.createdById)}, ${sqlStr(t.projectId)}, ${sqlStr(t.departmentCode)}, ${sqlTs(t.deletedAt)}, ${sqlTs(t.createdAt)}, ${sqlTs(t.updatedAt)});`
    );
  }
  lines.push("");

  for (const c of comments) {
    lines.push(
      `INSERT INTO TASK_COMMENTS (ID, BODY, TASK_ID, USER_ID, DELETED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(c.id)}, ${sqlStr(c.body)}, ${sqlStr(c.taskId)}, ${sqlStr(c.userId)}, ${sqlTs(c.deletedAt)}, ${sqlTs(c.createdAt)}, ${sqlTs(c.updatedAt)});`
    );
  }
  lines.push("");

  for (const i of invites) {
    lines.push(
      `INSERT INTO PROJECT_INVITES (ID, EMAIL, EMPLOYEE_ID, PROJECT_ID, DEPARTMENT_CODE, ROLE, POSITION, TOKEN, ACCEPTED, INVITED_BY_ID, EXPIRES_AT, CREATED_AT) VALUES (${sqlStr(i.id)}, ${sqlStr(i.email)}, ${sqlStr(i.employeeId)}, ${sqlStr(i.projectId)}, ${sqlStr(i.departmentCode)}, ${sqlStr(i.role)}, ${sqlStr(i.position)}, ${sqlStr(i.token)}, ${i.accepted ? 1 : 0}, ${sqlStr(i.invitedById)}, ${sqlTs(i.expiresAt)}, ${sqlTs(i.createdAt)});`
    );
  }
  lines.push("");

  for (const a of auditLogs) {
    lines.push(
      `INSERT INTO AUDIT_LOGS (ID, ACTION, ENTITY, ENTITY_ID, DEPARTMENT_CODE, METADATA, USER_ID, ACTOR_NAME, ACTOR_ROLE, CREATED_AT) VALUES (${sqlStr(a.id)}, ${sqlStr(a.action)}, ${sqlStr(a.entity)}, ${sqlStr(a.entityId)}, ${sqlStr(a.departmentCode)}, ${sqlStr(a.metadata ? JSON.stringify(a.metadata) : null)}, ${sqlStr(a.userId)}, ${sqlStr(a.actorName)}, ${sqlStr(a.actorRole)}, ${sqlTs(a.createdAt)});`
    );
  }
  lines.push("");

  for (const s of settings) {
    lines.push(
      `INSERT INTO ORG_SETTINGS (ID, COMPANY_NAME, DOMAIN, DATABASE_TARGET, ENFORCE_DEPARTMENT_ISOLATION, RESTRICT_INTERN_DELETES, UPDATED_AT, UPDATED_BY_ID) VALUES (${sqlStr(s.id)}, ${sqlStr(s.companyName)}, ${sqlStr(s.domain)}, ${sqlStr(s.databaseTarget)}, ${s.enforceDepartmentIsolation ? 1 : 0}, ${s.restrictInternDeletes ? 1 : 0}, ${sqlTs(s.updatedAt)}, ${sqlStr(s.updatedById)});`
    );
  }

  lines.push("", "COMMIT;");
  const outPath = path.join(process.cwd(), "oracle", "seed_from_data.sql");
  await fs.writeFile(outPath, lines.join("\n"), "utf-8");
  console.log(`Exported Oracle seed SQL to ${outPath}`);
}

main().catch((err) => {
  console.error("Failed to export Oracle SQL:", err);
  process.exit(1);
});
