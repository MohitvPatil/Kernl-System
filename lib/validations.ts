import { z } from "zod";

export const SYSTEM_ROLE_VALUES = [
  "ADMIN",
  "CEO",
  "CXO",
  "DIRECTOR",
  "MANAGER",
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

export const departmentUpdateSchema = departmentCreateSchema.omit({ code: true }).partial();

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

export const projectUpdateSchema = projectSchema.partial();

export const taskSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(4000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "COMPLETED"]).default("TODO"),
  dueDate: z.string().optional().nullable(),
  projectId: z.string().min(1),
  assignedToId: z.string().min(1).optional().nullable(),
});

export const taskUpdateSchema = taskSchema.partial().extend({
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
});
