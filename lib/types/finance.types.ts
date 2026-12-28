export type IncrementStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface SalaryIncrementRequestRecord {
  id: string;
  targetUserId: string;
  requestedById: string;
  departmentCode: string;
  currentSalary: string;
  currentSalaryNum: number;
  proposedSalary: string;
  proposedSalaryNum: number;
  incrementPercent: number;
  effectiveDate: string;
  reason: string;
  status: IncrementStatus;
  requiresExecutiveApproval: boolean;
  reviewedById: string | null;
  reviewNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE";
export type RevenueStreamType = "B2B_CONTRACT" | "B2C_SUBSCRIPTION";

export interface FinanceInvoiceRecord {
  id: string;
  invoiceNumber: string;
  projectId: string | null;
  departmentCode: string;
  clientName: string;
  revenueStream: RevenueStreamType;
  contractValue: number;
  amount: number;
  status: InvoiceStatus;
  dueDate: string;
  paidAt: string | null;
  notes: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory =
  | "CLOUD_INFRA"
  | "SAAS_LICENSE"
  | "VENDOR_PAYOUT"
  | "REIMBURSEMENT"
  | "MARKETING"
  | "LEGAL_ADMIN";

export type ExpenseStatus = "PENDING" | "APPROVED" | "PAID" | "REJECTED";

export interface FinanceExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  departmentCode: string;
  projectId: string | null;
  vendorName: string;
  amount: number;
  status: ExpenseStatus;
  requiresExecutiveApproval: boolean;
  requestedById: string;
  approvedById: string | null;
  reviewNotes: string | null;
  incurredAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentBudgetRecord {
  departmentCode: string;
  fiscalYear: string;
  annualBudget: number;
  notes: string;
  updatedById: string | null;
  updatedAt: string;
}

export interface PayrollRunEntry {
  userId: string;
  employeeId: string;
  name: string;
  departmentCode: string;
  annualSalaryNum: number;
  monthlyGross: number;
}

/** Normalized row stored in data/finance/payroll_entries.json (mirrors PAYROLL_ENTRIES) */
export interface PayrollEntryRow extends PayrollRunEntry {
  id: string;
  payrollRunId: string;
}

/** Flat header row stored in data/finance/payroll_runs.json (mirrors PAYROLL_RUNS) */
export interface PayrollRunHeaderRow {
  id: string;
  month: string;
  totalAnnualCommitment: number;
  totalMonthlyDisbursement: number;
  employeeCount: number;
  status: "PROCESSED";
  processedById: string;
  createdAt: string;
}

export interface PayrollRunRecord extends PayrollRunHeaderRow {
  entries: PayrollRunEntry[];
}
