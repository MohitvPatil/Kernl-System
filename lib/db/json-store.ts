import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export type TableName =
  | "departments"
  | "branches"
  | "divisions"
  | "positions"
  | "roles"
  | "permissions"
  | "role_permissions"
  | "user_roles"
  | "user_permissions"
  | "employee_positions"
  | "reporting_relationships"
  | "holidays"
  | "teams"
  | "users"
  | "user_managed_departments"
  | "invites"
  | "settings"
  | "projects"
  | "project_members"
  | "tasks"
  | "comments"
  | "it_incidents"
  | "software_licenses"
  | "staffing_requests"
  | "hr_leaves"
  | "employee_team_history"
  | "attendance"
  | "jobs"
  | "candidates"
  | "appraisals"
  | "grievances"
  | "policies"
  | "department_budgets"
  | "finance_invoices"
  | "finance_expenses"
  | "salary_increments"
  | "payroll_runs"
  | "payroll_entries"
  | "legal_contracts"
  | "compliance_items"
  | "admin_assets"
  | "admin_tickets"
  | "announcements"
  | "meeting_rooms"
  | "room_bookings"
  | "visitors"
  | "travel_requests"
  | "sprints"
  | "timesheets"
  | "clients"
  | "leads"
  | "proposals"
  | "vendors"
  | "purchase_orders"
  | "test_cases"
  | "defects"
  | "security_incidents"
  | "vulnerabilities"
  | "access_reviews"
  | "support_tickets"
  | "approval_workflows"
  | "approval_requests"
  | "dashboard_layouts"
  | "user_dashboard_prefs"
  | "role_assignments"
  | "login_history"
  | "notifications"
  | "audit_logs"
  | "refresh_tokens"
  | "chat_messages";

export const TABLE_RELATIVE_PATHS: Record<TableName, string> = {
  // Core org & identity
  departments: path.join("core", "departments.json"),
  branches: path.join("core", "branches.json"),
  divisions: path.join("core", "divisions.json"),
  positions: path.join("core", "positions.json"),
  roles: path.join("core", "roles.json"),
  permissions: path.join("core", "permissions.json"),
  role_permissions: path.join("core", "role_permissions.json"),
  user_roles: path.join("core", "user_roles.json"),
  user_permissions: path.join("core", "user_permissions.json"),
  employee_positions: path.join("core", "employee_positions.json"),
  reporting_relationships: path.join("core", "reporting_relationships.json"),
  holidays: path.join("core", "holidays.json"),
  teams: path.join("core", "teams.json"),
  users: path.join("core", "users.json"),
  user_managed_departments: path.join("core", "user_managed_departments.json"),
  invites: path.join("core", "invites.json"),
  settings: path.join("core", "settings.json"),

  // IT & engineering
  projects: path.join("it", "projects.json"),
  project_members: path.join("it", "project_members.json"),
  tasks: path.join("it", "tasks.json"),
  comments: path.join("it", "comments.json"),
  it_incidents: path.join("it", "incidents.json"),
  software_licenses: path.join("it", "software_licenses.json"),

  // Human resources
  staffing_requests: path.join("hr", "staffing_requests.json"),
  hr_leaves: path.join("hr", "leaves.json"),
  employee_team_history: path.join("hr", "team_history.json"),
  attendance: path.join("hr", "attendance.json"),
  jobs: path.join("hr", "jobs.json"),
  candidates: path.join("hr", "candidates.json"),
  appraisals: path.join("hr", "appraisals.json"),
  grievances: path.join("hr", "grievances.json"),
  policies: path.join("hr", "policies.json"),

  // Finance & payroll
  department_budgets: path.join("finance", "budgets.json"),
  finance_invoices: path.join("finance", "invoices.json"),
  finance_expenses: path.join("finance", "expenses.json"),
  salary_increments: path.join("finance", "salary_increments.json"),
  payroll_runs: path.join("finance", "payroll_runs.json"),
  payroll_entries: path.join("finance", "payroll_entries.json"),

  // Law & compliance
  legal_contracts: path.join("law", "contracts.json"),
  compliance_items: path.join("law", "compliance_items.json"),

  // Corporate admin & facilities
  admin_assets: path.join("admin", "assets.json"),
  admin_tickets: path.join("admin", "tickets.json"),
  announcements: path.join("admin", "announcements.json"),
  meeting_rooms: path.join("admin", "meeting_rooms.json"),
  room_bookings: path.join("admin", "room_bookings.json"),
  visitors: path.join("admin", "visitors.json"),
  travel_requests: path.join("admin", "travel_requests.json"),

  // Operations & PMO
  sprints: path.join("operations", "sprints.json"),
  timesheets: path.join("operations", "timesheets.json"),

  // Sales & marketing
  clients: path.join("sales", "clients.json"),
  leads: path.join("sales", "leads.json"),
  proposals: path.join("sales", "proposals.json"),

  // Procurement & vendor management
  vendors: path.join("procurement", "vendors.json"),
  purchase_orders: path.join("procurement", "purchase_orders.json"),

  // Quality assurance
  test_cases: path.join("qa", "test_cases.json"),
  defects: path.join("qa", "defects.json"),

  // Information security
  security_incidents: path.join("security", "incidents.json"),
  vulnerabilities: path.join("security", "vulnerabilities.json"),
  access_reviews: path.join("security", "access_reviews.json"),

  // Customer support
  support_tickets: path.join("support", "tickets.json"),

  // System workflows, dashboards, notifications, audit, sessions & chat
  approval_workflows: path.join("system", "approval_workflows.json"),
  approval_requests: path.join("system", "approval_requests.json"),
  dashboard_layouts: path.join("system", "dashboard_layouts.json"),
  user_dashboard_prefs: path.join("system", "user_dashboard_prefs.json"),
  role_assignments: path.join("system", "role_assignments.json"),
  login_history: path.join("system", "login_history.json"),
  notifications: path.join("system", "notifications.json"),
  audit_logs: path.join("system", "audit_logs.json"),
  refresh_tokens: path.join("system", "refresh_tokens.json"),
  chat_messages: path.join("system", "chat_messages.json"),
};

const DATA_DIR = path.join(process.cwd(), "data");
const locks = new Map<string, Promise<unknown>>();
let initialized = false;
let initPromise: Promise<void> | null = null;

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
}

export function getDataDir() {
  return DATA_DIR;
}

export function getTablePath(table: TableName) {
  return path.join(DATA_DIR, TABLE_RELATIVE_PATHS[table]);
}

async function ensureDir(filePath?: string) {
  await fs.mkdir(filePath ? path.dirname(filePath) : DATA_DIR, { recursive: true });
}

async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve();
  const next = previous.then(fn, fn);
  locks.set(key, next);
  try {
    return await next;
  } finally {
    if (locks.get(key) === next) {
      locks.delete(key);
    }
  }
}

export async function writeTableRaw<T>(table: TableName, rows: T[]): Promise<void> {
  const filePath = getTablePath(table);
  await ensureDir(filePath);
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(rows, null, 2), "utf-8");
  await fs.rename(tmpPath, filePath);
}

export async function readTableRaw<T>(table: TableName): Promise<T[]> {
  const filePath = getTablePath(table);
  await ensureDir(filePath);
  try {
    const content = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

export async function ensureSeeded(seedFn: () => Promise<void>) {
  if (initialized) return;
  if (!initPromise) {
    initPromise = (async () => {
      await ensureDir();
      try {
        await fs.access(getTablePath("users"));
      } catch {
        await seedFn();
      }
      initialized = true;
    })().finally(() => {
      initPromise = null;
    });
  }
  await initPromise;
}

export async function readTable<T>(
  table: TableName,
  seedFn: () => Promise<void>
): Promise<T[]> {
  await ensureSeeded(seedFn);
  return withLock(table, () => readTableRaw<T>(table));
}

export async function mutateTable<T, R = T[]>(
  table: TableName,
  seedFn: () => Promise<void>,
  mutator: (rows: T[]) => { rows: T[]; result: R } | Promise<{ rows: T[]; result: R }>
): Promise<R> {
  await ensureSeeded(seedFn);
  return withLock(table, async () => {
    const current = await readTableRaw<T>(table);
    const { rows, result } = await mutator(current);
    await writeTableRaw(table, rows);
    return result;
  });
}
