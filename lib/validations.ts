import { z } from "zod";

export const SYSTEM_ROLE_VALUES = [
  "ADMIN",
  "CEO",
  "CXO",
  "AUDITOR",
  "DIRECTOR",
  "SENIOR_MANAGER",
  "MANAGER",
  "TEAM_LEAD",
  "SENIOR",
  "MID",
  "JUNIOR",
  "INTERN",
] as const;

export const EMPLOYEE_STATUS_VALUES = [
  "ACTIVE",
  "INVITED",
  "SUSPENDED",
  "OFFBOARDED",
] as const;

export const registerSchema = z.object({
  name: z.string().optional().default(""),
  email: z.string().email(),
  employeeId: z.string().min(3, "Employee ID is required (e.g. EMP-001)"),
  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  mfaCode: z.string().optional(),
});

export const employeeCreateSchema = z.object({
  employeeId: z.string().min(3).max(32),
  name: z.string().min(2).max(160),
  email: z.string().email(),
  password: z.string().min(8).optional(),
  systemRole: z.enum(SYSTEM_ROLE_VALUES),
  departmentCode: z.string().min(2).max(32),
  managedDepartments: z.array(z.string()).optional().default([]),
  position: z.string().min(2).max(160),
  availability: z.string().max(64).optional().default("Available"),
  phone: z.string().max(40).optional().default("+91 00000 00000"),
  address: z.string().max(500).optional().default("Corporate HQ"),
  salary: z.string().max(64).optional().default("₹0"),
  joinedDate: z.string().optional(),
  reportsToId: z.string().nullable().optional().default(null),
  status: z.enum(EMPLOYEE_STATUS_VALUES).optional().default("ACTIVE"),
});

export const employeeUpdateSchema = z.object({
  systemRole: z.enum(SYSTEM_ROLE_VALUES).optional(),
  departmentCode: z.string().min(2).max(32).optional(),
  managedDepartments: z.array(z.string()).optional(),
  position: z.string().min(2).max(160).optional(),
  availability: z.string().max(64).optional(),
  phone: z.string().max(40).optional(),
  address: z.string().max(500).optional(),
  salary: z.string().max(64).optional(),
  reportsToId: z.string().nullable().optional(),
  status: z.enum(EMPLOYEE_STATUS_VALUES).optional(),
});

export const departmentCreateSchema = z.object({
  code: z.string().min(2).max(32),
  name: z.string().min(2).max(160),
  description: z.string().max(1000).optional().default(""),
  cxoTitle: z.string().max(120).optional().default("Department CXO"),
  headUserId: z.string().nullable().optional().default(null),
  costCenter: z.string().min(2).max(32),
});

export const departmentUpdateSchema = departmentCreateSchema
  .omit({ code: true })
  .extend({ active: z.boolean().optional() })
  .partial();

export const projectSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().max(2000).optional().nullable(),
  departmentCode: z.string().min(2).max(32).optional(),
  assignedAt: z.string().optional(),
  deadline: z.string().optional().nullable(),
  state: z.enum(["PLANNING", "ONGOING", "ON_HOLD", "COMPLETED"]).optional().default("PLANNING"),
  health: z.enum(["On Track", "At Risk", "Completed"]).optional().default("On Track"),
  progress: z.number().int().min(0).max(100).optional(),
});

export const projectUpdateSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  description: z.string().max(2000).optional().nullable(),
  departmentCode: z.string().min(2).max(32).optional(),
  assignedAt: z.string().optional(),
  deadline: z.string().optional().nullable(),
  state: z.enum(["PLANNING", "ONGOING", "ON_HOLD", "COMPLETED"]).optional(),
  health: z.enum(["On Track", "At Risk", "Completed"]).optional(),
  progress: z.number().int().min(0).max(100).optional(),
});

export const taskSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(4000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "COMPLETED"]).default("TODO"),
  dueDate: z.string().optional().nullable(),
  projectId: z.string().min(1),
  assignedToId: z.string().min(1).optional().nullable(),
});

export const taskUpdateSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  description: z.string().max(4000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "COMPLETED"]).optional(),
  dueDate: z.string().optional().nullable(),
  projectId: z.string().min(1).optional(),
  assignedToId: z.string().min(1).optional().nullable(),
  order: z.number().int().min(0).optional(),
});

export const commentSchema = z.object({
  body: z.string().min(1).max(4000),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  availability: z.string().max(64).optional(),
  phone: z.string().max(40).optional(),
  address: z.string().max(500).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});

export const orgSettingsUpdateSchema = z.object({
  companyName: z.string().min(2).max(160).optional(),
  domain: z.string().min(2).max(120).optional(),
  databaseTarget: z.enum(["JSON_DATA_STORE", "ORACLE_FREE_TIER"]).optional(),
  enforceDepartmentIsolation: z.boolean().optional(),
  restrictInternDeletes: z.boolean().optional(),
  workingHoursStart: z.string().max(10).optional(),
  workingHoursEnd: z.string().max(10).optional(),
  requireMfaForExecutives: z.boolean().optional(),
});

export const positionCreateSchema = z.object({
  code: z.string().min(2).max(40),
  title: z.string().min(2).max(160),
  departmentCode: z.string().min(2).max(32),
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  defaultSystemRole: z.enum(SYSTEM_ROLE_VALUES),
  description: z.string().max(500).optional().default(""),
  active: z.boolean().optional().default(true),
});

export const positionUpdateSchema = positionCreateSchema.omit({ code: true }).partial();

export const branchCreateSchema = z.object({
  code: z.string().min(2).max(24),
  name: z.string().min(2).max(160),
  city: z.string().min(2).max(80),
  country: z.string().min(2).max(80).default("India"),
  timezone: z.string().min(2).max(60).default("Asia/Kolkata"),
  address: z.string().min(2).max(400),
  isHeadquarters: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});
