import fs from "fs/promises";
import path from "path";
import { readTableRaw } from "@/lib/db/json-store";
import type {
  AdminAssetRecord,
  AdminTicketRecord,
  AnnouncementRecord,
  ApprovalRequestRecord,
  AuditLogRecord,
  BranchRecord,
  ChatMessageRecord,
  CommentRecord,
  ComplianceItemRecord,
  DepartmentBudgetRecord,
  DepartmentRecord,
  EmployeeTeamHistoryRow,
  FinanceExpenseRecord,
  FinanceInvoiceRecord,
  InviteRecord,
  ItIncidentRecord,
  LeaveRequestRecord,
  LegalContractRecord,
  OrgSettingsRecord,
  PayrollEntryRow,
  PayrollRunHeaderRow,
  PolicyRecord,
  PositionRecord,
  ProjectMemberRecord,
  ProjectRecord,
  SalaryIncrementRequestRecord,
  StaffingRequestRecord,
  TaskRecord,
  TeamRecord,
  UserManagedDepartmentRow,
  UserRow,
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
  const teams = await readTableRaw<TeamRecord>("teams");
  const users = await readTableRaw<UserRow>("users");
  const managedDepts = await readTableRaw<UserManagedDepartmentRow>("user_managed_departments");
  const teamHistory = await readTableRaw<EmployeeTeamHistoryRow>("employee_team_history");
  const projects = await readTableRaw<ProjectRecord>("projects");
  const members = await readTableRaw<ProjectMemberRecord>("project_members");
  const tasks = await readTableRaw<TaskRecord>("tasks");
  const comments = await readTableRaw<CommentRecord>("comments");
  const invites = await readTableRaw<InviteRecord>("invites");
  const auditLogs = await readTableRaw<AuditLogRecord>("audit_logs");
  const settings = await readTableRaw<OrgSettingsRecord>("settings");
  const staffingRequests = await readTableRaw<StaffingRequestRecord>("staffing_requests");
  const chatMessages = await readTableRaw<ChatMessageRecord>("chat_messages");
  const salaryIncrements = await readTableRaw<SalaryIncrementRequestRecord>("salary_increments");
  const financeInvoices = await readTableRaw<FinanceInvoiceRecord>("finance_invoices");
  const financeExpenses = await readTableRaw<FinanceExpenseRecord>("finance_expenses");
  const departmentBudgets = await readTableRaw<DepartmentBudgetRecord>("department_budgets");
  const payrollRuns = await readTableRaw<PayrollRunHeaderRow>("payroll_runs");
  const payrollEntries = await readTableRaw<PayrollEntryRow>("payroll_entries");
  const legalContracts = await readTableRaw<LegalContractRecord>("legal_contracts");
  const complianceItems = await readTableRaw<ComplianceItemRecord>("compliance_items");
  const adminAssets = await readTableRaw<AdminAssetRecord>("admin_assets");
  const adminTickets = await readTableRaw<AdminTicketRecord>("admin_tickets");
  const hrLeaves = await readTableRaw<LeaveRequestRecord>("hr_leaves");
  const itIncidents = await readTableRaw<ItIncidentRecord>("it_incidents");
  const announcements = await readTableRaw<AnnouncementRecord>("announcements");
  const branches = await readTableRaw<BranchRecord>("branches");
  const positions = await readTableRaw<PositionRecord>("positions");
  const approvalRequests = await readTableRaw<ApprovalRequestRecord>("approval_requests");
  const policies = await readTableRaw<PolicyRecord>("policies");

  const lines: string[] = [
    "-- Generated from normalized /data/<domain>/*.json for Oracle Free Tier import",
    "SET DEFINE OFF;",
    "",
  ];

  for (const d of departments) {
    lines.push(
      `INSERT INTO DEPARTMENTS (CODE, NAME, DESCRIPTION, CXO_TITLE, HEAD_USER_ID, COST_CENTER, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(d.code)}, ${sqlStr(d.name)}, ${sqlStr(d.description)}, ${sqlStr(d.cxoTitle)}, ${sqlStr(d.headUserId)}, ${sqlStr(d.costCenter)}, ${sqlTs(d.createdAt)}, ${sqlTs(d.updatedAt)});`
    );
  }
  lines.push("");

  for (const t of teams) {
    lines.push(
      `INSERT INTO TEAMS (ID, CODE, NAME, DEPARTMENT_CODE, PROJECT_ID, LEAD_USER_ID, SPRINT_CADENCE, SLA_TIER, LOCATION_HUB, FOCUS_AREAS, CAPACITY, STATUS, DESCRIPTION, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(t.id)}, ${sqlStr(t.code)}, ${sqlStr(t.name)}, ${sqlStr(t.departmentCode)}, ${sqlStr(t.projectId)}, ${sqlStr(t.leadUserId)}, ${sqlStr(t.sprintCadence)}, ${sqlStr(t.slaTier)}, ${sqlStr(t.locationHub)}, ${sqlStr(JSON.stringify(t.focusAreas ?? []))}, ${t.capacity}, ${sqlStr(t.status)}, ${sqlStr(t.description)}, ${sqlTs(t.createdAt)}, ${sqlTs(t.updatedAt)});`
    );
  }
  lines.push("");

  for (const u of users) {
    lines.push(
      `INSERT INTO USERS (ID, EMPLOYEE_ID, NAME, EMAIL, PASSWORD_HASH, IMAGE_URL, SYSTEM_ROLE, DEPARTMENT_CODE, POSITION, AVAILABILITY, TEAM_STATUS, CURRENT_PROJECT_ID, CURRENT_TEAM_POSITION, RESUME_FILE_NAME, RESUME_PATH, RESUME_UPLOADED_AT, PHONE, ADDRESS, SALARY, JOINED_DATE, REPORTS_TO_ID, STATUS, EMAIL_VERIFIED_AT, DELETED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(u.id)}, ${sqlStr(u.employeeId)}, ${sqlStr(u.name)}, ${sqlStr(u.email)}, ${sqlStr(u.passwordHash)}, ${sqlStr(u.imageUrl)}, ${sqlStr(u.systemRole)}, ${sqlStr(u.departmentCode)}, ${sqlStr(u.position)}, ${sqlStr(u.availability)}, ${sqlStr(u.teamStatus)}, ${sqlStr(u.currentProjectId)}, ${sqlStr(u.currentTeamPosition)}, ${sqlStr(u.resumeFileName)}, ${sqlStr(u.resumePath)}, ${sqlTs(u.resumeUploadedAt)}, ${sqlStr(u.phone)}, ${sqlStr(u.address)}, ${sqlStr(u.salary)}, ${sqlStr(u.joinedDate)}, ${sqlStr(u.reportsToId)}, ${sqlStr(u.status)}, ${sqlTs(u.emailVerifiedAt)}, ${sqlTs(u.deletedAt)}, ${sqlTs(u.createdAt)}, ${sqlTs(u.updatedAt)});`
    );
  }
  lines.push("");

  for (const md of managedDepts) {
    lines.push(
      `INSERT INTO USER_MANAGED_DEPARTMENTS (USER_ID, DEPARTMENT_CODE) VALUES (${sqlStr(md.userId)}, ${sqlStr(md.departmentCode)});`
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
      `INSERT INTO TASKS (ID, TITLE, DESCRIPTION, STATUS, PRIORITY, DUE_DATE, COMPLETED_AT, SORT_ORDER, ASSIGNED_TO_ID, CREATED_BY_ID, PROJECT_ID, DEPARTMENT_CODE, DELETED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(t.id)}, ${sqlStr(t.title)}, ${sqlStr(t.description)}, ${sqlStr(t.status)}, ${sqlStr(t.priority)}, ${sqlTs(t.dueDate)}, ${sqlTs(t.completedAt)}, ${t.order}, ${sqlStr(t.assignedToId)}, ${sqlStr(t.createdById)}, ${sqlStr(t.projectId)}, ${sqlStr(t.departmentCode)}, ${sqlTs(t.deletedAt)}, ${sqlTs(t.createdAt)}, ${sqlTs(t.updatedAt)});`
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
  lines.push("");

  for (const r of staffingRequests) {
    lines.push(
      `INSERT INTO STAFFING_REQUESTS (ID, TYPE, STATUS, REQUESTED_BY_ID, TARGET_PROJECT_ID, DEPARTMENT_CODE, TARGET_USER_ID, REQUESTED_ROLE, REQUESTED_POSITION, SKILLS, NOTES, REVIEWED_BY_ID, REVIEW_NOTES, FULFILLED_USER_ID, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(r.id)}, ${sqlStr(r.type)}, ${sqlStr(r.status)}, ${sqlStr(r.requestedById)}, ${sqlStr(r.targetProjectId)}, ${sqlStr(r.departmentCode)}, ${sqlStr(r.targetUserId)}, ${sqlStr(r.requestedRole)}, ${sqlStr(r.requestedPosition)}, ${sqlStr(r.skills)}, ${sqlStr(r.notes)}, ${sqlStr(r.reviewedById)}, ${sqlStr(r.reviewNotes)}, ${sqlStr(r.fulfilledUserId)}, ${sqlTs(r.createdAt)}, ${sqlTs(r.updatedAt)});`
    );
  }
  lines.push("");

  for (const m of chatMessages) {
    lines.push(
      `INSERT INTO CHAT_MESSAGES (ID, ROOM_TYPE, ROOM_ID, PROJECT_ID, SENDER_ID, RECIPIENT_ID, BODY, CREATED_AT) VALUES (${sqlStr(m.id)}, ${sqlStr(m.roomType)}, ${sqlStr(m.roomId)}, ${sqlStr(m.projectId)}, ${sqlStr(m.senderId)}, ${sqlStr(m.recipientId)}, ${sqlStr(m.body)}, ${sqlTs(m.createdAt)});`
    );
  }
  lines.push("");

  for (const inc of salaryIncrements) {
    lines.push(
      `INSERT INTO SALARY_INCREMENTS (ID, TARGET_USER_ID, REQUESTED_BY_ID, DEPARTMENT_CODE, CURRENT_SALARY, CURRENT_SALARY_NUM, PROPOSED_SALARY, PROPOSED_SALARY_NUM, INCREMENT_PERCENT, EFFECTIVE_DATE, REASON, STATUS, REQUIRES_EXECUTIVE_APPROVAL, REVIEWED_BY_ID, REVIEW_NOTES, REVIEWED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(inc.id)}, ${sqlStr(inc.targetUserId)}, ${sqlStr(inc.requestedById)}, ${sqlStr(inc.departmentCode)}, ${sqlStr(inc.currentSalary)}, ${inc.currentSalaryNum}, ${sqlStr(inc.proposedSalary)}, ${inc.proposedSalaryNum}, ${inc.incrementPercent}, ${sqlStr(inc.effectiveDate)}, ${sqlStr(inc.reason)}, ${sqlStr(inc.status)}, ${inc.requiresExecutiveApproval ? 1 : 0}, ${sqlStr(inc.reviewedById)}, ${sqlStr(inc.reviewNotes)}, ${sqlTs(inc.reviewedAt)}, ${sqlTs(inc.createdAt)}, ${sqlTs(inc.updatedAt)});`
    );
  }
  lines.push("");

  for (const inv of financeInvoices) {
    lines.push(
      `INSERT INTO FINANCE_INVOICES (ID, INVOICE_NUMBER, PROJECT_ID, DEPARTMENT_CODE, CLIENT_NAME, REVENUE_STREAM, CONTRACT_VALUE, AMOUNT, STATUS, DUE_DATE, PAID_AT, NOTES, CREATED_BY_ID, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(inv.id)}, ${sqlStr(inv.invoiceNumber)}, ${sqlStr(inv.projectId)}, ${sqlStr(inv.departmentCode)}, ${sqlStr(inv.clientName)}, ${sqlStr(inv.revenueStream)}, ${inv.contractValue}, ${inv.amount}, ${sqlStr(inv.status)}, ${sqlStr(inv.dueDate)}, ${sqlTs(inv.paidAt)}, ${sqlStr(inv.notes)}, ${sqlStr(inv.createdById)}, ${sqlTs(inv.createdAt)}, ${sqlTs(inv.updatedAt)});`
    );
  }
  lines.push("");

  for (const exp of financeExpenses) {
    lines.push(
      `INSERT INTO FINANCE_EXPENSES (ID, TITLE, CATEGORY, DEPARTMENT_CODE, PROJECT_ID, VENDOR_NAME, AMOUNT, STATUS, REQUIRES_EXECUTIVE_APPROVAL, REQUESTED_BY_ID, APPROVED_BY_ID, REVIEW_NOTES, INCURRED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(exp.id)}, ${sqlStr(exp.title)}, ${sqlStr(exp.category)}, ${sqlStr(exp.departmentCode)}, ${sqlStr(exp.projectId)}, ${sqlStr(exp.vendorName)}, ${exp.amount}, ${sqlStr(exp.status)}, ${exp.requiresExecutiveApproval ? 1 : 0}, ${sqlStr(exp.requestedById)}, ${sqlStr(exp.approvedById)}, ${sqlStr(exp.reviewNotes)}, ${sqlStr(exp.incurredAt)}, ${sqlTs(exp.createdAt)}, ${sqlTs(exp.updatedAt)});`
    );
  }
  lines.push("");

  for (const b of departmentBudgets) {
    lines.push(
      `INSERT INTO DEPARTMENT_BUDGETS (DEPARTMENT_CODE, FISCAL_YEAR, ANNUAL_BUDGET, NOTES, UPDATED_BY_ID, UPDATED_AT) VALUES (${sqlStr(b.departmentCode)}, ${sqlStr(b.fiscalYear)}, ${b.annualBudget}, ${sqlStr(b.notes)}, ${sqlStr(b.updatedById)}, ${sqlTs(b.updatedAt)});`
    );
  }
  lines.push("");

  for (const pr of payrollRuns) {
    lines.push(
      `INSERT INTO PAYROLL_RUNS (ID, MONTH, TOTAL_ANNUAL_COMMITMENT, TOTAL_MONTHLY_DISBURSEMENT, EMPLOYEE_COUNT, STATUS, PROCESSED_BY_ID, CREATED_AT) VALUES (${sqlStr(pr.id)}, ${sqlStr(pr.month)}, ${pr.totalAnnualCommitment}, ${pr.totalMonthlyDisbursement}, ${pr.employeeCount}, ${sqlStr(pr.status)}, ${sqlStr(pr.processedById)}, ${sqlTs(pr.createdAt)});`
    );
  }
  lines.push("");

  for (const pe of payrollEntries) {
    lines.push(
      `INSERT INTO PAYROLL_ENTRIES (ID, PAYROLL_RUN_ID, USER_ID, EMPLOYEE_ID, NAME, DEPARTMENT_CODE, ANNUAL_SALARY_NUM, MONTHLY_GROSS) VALUES (${sqlStr(pe.id)}, ${sqlStr(pe.payrollRunId)}, ${sqlStr(pe.userId)}, ${sqlStr(pe.employeeId)}, ${sqlStr(pe.name)}, ${sqlStr(pe.departmentCode)}, ${pe.annualSalaryNum}, ${pe.monthlyGross});`
    );
  }
  lines.push("");

  for (const th of teamHistory) {
    lines.push(
      `INSERT INTO EMPLOYEE_TEAM_HISTORY (ID, USER_ID, PROJECT_ID, PROJECT_TITLE, POSITION, JOINED_AT, LEFT_AT, REMOVED_BY) VALUES (${sqlStr(th.id)}, ${sqlStr(th.userId)}, ${sqlStr(th.projectId)}, ${sqlStr(th.projectTitle)}, ${sqlStr(th.position)}, ${sqlTs(th.joinedAt)}, ${sqlTs(th.leftAt)}, ${sqlStr(th.removedBy)});`
    );
  }
  lines.push("");

  for (const c of legalContracts) {
    lines.push(
      `INSERT INTO LEGAL_CONTRACTS (ID, CONTRACT_NUMBER, TITLE, CONTRACT_TYPE, COUNTERPARTY, PROJECT_ID, DEPARTMENT_CODE, CONTRACT_VALUE, EFFECTIVE_DATE, EXPIRY_DATE, STATUS, SUBMITTED_BY_ID, ASSIGNED_COUNSEL_ID, SIGNED_BY_ID, NOTES, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(c.id)}, ${sqlStr(c.contractNumber)}, ${sqlStr(c.title)}, ${sqlStr(c.contractType)}, ${sqlStr(c.counterparty)}, ${sqlStr(c.projectId)}, ${sqlStr(c.departmentCode)}, ${c.contractValue}, ${sqlStr(c.effectiveDate)}, ${sqlStr(c.expiryDate)}, ${sqlStr(c.status)}, ${sqlStr(c.submittedById)}, ${sqlStr(c.assignedCounselId)}, ${sqlStr(c.signedById)}, ${sqlStr(c.notes)}, ${sqlTs(c.createdAt)}, ${sqlTs(c.updatedAt)});`
    );
  }
  lines.push("");

  for (const cm of complianceItems) {
    lines.push(
      `INSERT INTO COMPLIANCE_ITEMS (ID, FRAMEWORK, TITLE, DEPARTMENT_CODE, OWNER_ID, STATUS, DUE_DATE, LAST_AUDITED_AT, NOTES, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(cm.id)}, ${sqlStr(cm.framework)}, ${sqlStr(cm.title)}, ${sqlStr(cm.departmentCode)}, ${sqlStr(cm.ownerId)}, ${sqlStr(cm.status)}, ${sqlStr(cm.dueDate)}, ${sqlTs(cm.lastAuditedAt)}, ${sqlStr(cm.notes)}, ${sqlTs(cm.createdAt)}, ${sqlTs(cm.updatedAt)});`
    );
  }
  lines.push("");

  for (const a of adminAssets) {
    lines.push(
      `INSERT INTO ADMIN_ASSETS (ID, ASSET_TAG, NAME, CATEGORY, SERIAL_NUMBER, ASSIGNED_TO_ID, DEPARTMENT_CODE, STATUS, PURCHASE_COST, ASSIGNED_AT, NOTES, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(a.id)}, ${sqlStr(a.assetTag)}, ${sqlStr(a.name)}, ${sqlStr(a.category)}, ${sqlStr(a.serialNumber)}, ${sqlStr(a.assignedToId)}, ${sqlStr(a.departmentCode)}, ${sqlStr(a.status)}, ${a.purchaseCost}, ${sqlTs(a.assignedAt)}, ${sqlStr(a.notes)}, ${sqlTs(a.createdAt)}, ${sqlTs(a.updatedAt)});`
    );
  }
  lines.push("");

  for (const tk of adminTickets) {
    lines.push(
      `INSERT INTO ADMIN_TICKETS (ID, TICKET_NUMBER, TITLE, CATEGORY, PRIORITY, STATUS, REQUESTER_ID, ASSIGNED_TO_ID, DEPARTMENT_CODE, DESCRIPTION, RESOLUTION_NOTES, RESOLVED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(tk.id)}, ${sqlStr(tk.ticketNumber)}, ${sqlStr(tk.title)}, ${sqlStr(tk.category)}, ${sqlStr(tk.priority)}, ${sqlStr(tk.status)}, ${sqlStr(tk.requesterId)}, ${sqlStr(tk.assignedToId)}, ${sqlStr(tk.departmentCode)}, ${sqlStr(tk.description)}, ${sqlStr(tk.resolutionNotes)}, ${sqlTs(tk.resolvedAt)}, ${sqlTs(tk.createdAt)}, ${sqlTs(tk.updatedAt)});`
    );
  }
  lines.push("");

  for (const lv of hrLeaves) {
    lines.push(
      `INSERT INTO HR_LEAVES (ID, EMPLOYEE_ID, USER_ID, DEPARTMENT_CODE, LEAVE_TYPE, START_DATE, END_DATE, DAYS, REASON, STATUS, REVIEWED_BY_ID, REVIEW_NOTES, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(lv.id)}, ${sqlStr(lv.employeeId)}, ${sqlStr(lv.userId)}, ${sqlStr(lv.departmentCode)}, ${sqlStr(lv.leaveType)}, ${sqlStr(lv.startDate)}, ${sqlStr(lv.endDate)}, ${lv.days}, ${sqlStr(lv.reason)}, ${sqlStr(lv.status)}, ${sqlStr(lv.reviewedById)}, ${sqlStr(lv.reviewNotes)}, ${sqlTs(lv.createdAt)}, ${sqlTs(lv.updatedAt)});`
    );
  }
  lines.push("");

  for (const inc of itIncidents) {
    lines.push(
      `INSERT INTO IT_INCIDENTS (ID, INCIDENT_NUMBER, TITLE, SEVERITY, STATUS, SERVICE_AREA, PROJECT_ID, COMMANDER_ID, REPORTED_BY_ID, SUMMARY, RESOLVED_AT, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(inc.id)}, ${sqlStr(inc.incidentNumber)}, ${sqlStr(inc.title)}, ${sqlStr(inc.severity)}, ${sqlStr(inc.status)}, ${sqlStr(inc.serviceArea)}, ${sqlStr(inc.projectId)}, ${sqlStr(inc.commanderId)}, ${sqlStr(inc.reportedById)}, ${sqlStr(inc.summary)}, ${sqlTs(inc.resolvedAt)}, ${sqlTs(inc.createdAt)}, ${sqlTs(inc.updatedAt)});`
    );
  }
  lines.push("");

  for (const ann of announcements) {
    lines.push(
      `INSERT INTO ANNOUNCEMENTS (ID, TITLE, BODY, DEPARTMENT_CODE, PINNED, AUTHOR_ID, CREATED_AT) VALUES (${sqlStr(ann.id)}, ${sqlStr(ann.title)}, ${sqlStr(ann.body)}, ${sqlStr(ann.departmentCode)}, ${ann.pinned ? 1 : 0}, ${sqlStr(ann.authorId)}, ${sqlTs(ann.createdAt)});`
    );
  }
  lines.push("");

  for (const br of branches) {
    lines.push(
      `INSERT INTO BRANCHES (ID, CODE, NAME, CITY, COUNTRY, TIMEZONE, ADDRESS, IS_HQ, ACTIVE, CREATED_AT) VALUES (${sqlStr(br.id)}, ${sqlStr(br.code)}, ${sqlStr(br.name)}, ${sqlStr(br.city)}, ${sqlStr(br.country)}, ${sqlStr(br.timezone)}, ${sqlStr(br.address)}, ${br.isHeadquarters ? 1 : 0}, ${br.active ? 1 : 0}, ${sqlTs(br.createdAt)});`
    );
  }
  lines.push("");

  for (const pos of positions) {
    lines.push(
      `INSERT INTO POSITIONS (ID, CODE, TITLE, DEPARTMENT_CODE, ORG_LEVEL, DEFAULT_SYSTEM_ROLE, DESCRIPTION, ACTIVE, CREATED_AT) VALUES (${sqlStr(pos.id)}, ${sqlStr(pos.code)}, ${sqlStr(pos.title)}, ${sqlStr(pos.departmentCode)}, ${pos.level}, ${sqlStr(pos.defaultSystemRole)}, ${sqlStr(pos.description)}, ${pos.active ? 1 : 0}, ${sqlTs(pos.createdAt)});`
    );
  }
  lines.push("");

  for (const apr of approvalRequests) {
    lines.push(
      `INSERT INTO APPROVAL_REQUESTS (ID, REQUEST_NUMBER, REQUEST_TYPE, TITLE, DESCRIPTION, REQUESTED_BY_ID, DEPARTMENT_CODE, WORKFLOW_ID, CURRENT_STEP_ORDER, STATUS, PRIORITY, AMOUNT_INR, HISTORY_JSON, CREATED_AT, UPDATED_AT) VALUES (${sqlStr(apr.id)}, ${sqlStr(apr.requestNumber)}, ${sqlStr(apr.requestType)}, ${sqlStr(apr.title)}, ${sqlStr(apr.description)}, ${sqlStr(apr.requestedById)}, ${sqlStr(apr.departmentCode)}, ${sqlStr(apr.workflowId)}, ${apr.currentStepOrder}, ${sqlStr(apr.status)}, ${sqlStr(apr.priority)}, ${apr.amountInr ?? "NULL"}, ${sqlStr(JSON.stringify(apr.history))}, ${sqlTs(apr.createdAt)}, ${sqlTs(apr.updatedAt)});`
    );
  }
  lines.push("");

  for (const pol of policies) {
    lines.push(
      `INSERT INTO POLICIES (ID, CODE, TITLE, CATEGORY, VERSION, SUMMARY, EFFECTIVE_DATE, OWNER_DEPT, PUBLISHED) VALUES (${sqlStr(pol.id)}, ${sqlStr(pol.code)}, ${sqlStr(pol.title)}, ${sqlStr(pol.category)}, ${sqlStr(pol.version)}, ${sqlStr(pol.summary)}, ${sqlStr(pol.effectiveDate)}, ${sqlStr(pol.ownerDepartment)}, ${pol.published ? 1 : 0});`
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
