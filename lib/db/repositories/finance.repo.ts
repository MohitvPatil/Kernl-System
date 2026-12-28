import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type {
  DepartmentBudgetRecord,
  FinanceExpenseRecord,
  FinanceInvoiceRecord,
  PayrollEntryRow,
  PayrollRunEntry,
  PayrollRunHeaderRow,
  PayrollRunRecord,
  SalaryIncrementRequestRecord,
} from "@/lib/org-types";

export function parseInrAmount(raw: string | number | null | undefined): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (!raw) return 0;
  const digits = String(raw).replace(/[^0-9.]/g, "");
  const num = Number.parseFloat(digits);
  return Number.isFinite(num) ? num : 0;
}

export function formatInrAmount(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export const salaryIncrementsRepo = {
  async list(): Promise<SalaryIncrementRequestRecord[]> {
    return readTable<SalaryIncrementRequestRecord>("salary_increments", seedDataStore);
  },

  async findById(id: string): Promise<SalaryIncrementRequestRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },

  async create(
    input: Omit<
      SalaryIncrementRequestRecord,
      "id" | "status" | "reviewedById" | "reviewNotes" | "reviewedAt" | "createdAt" | "updatedAt"
    >
  ): Promise<SalaryIncrementRequestRecord> {
    const now = new Date().toISOString();
    const record: SalaryIncrementRequestRecord = {
      ...input,
      id: createId("inc"),
      status: "PENDING",
      reviewedById: null,
      reviewNotes: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<SalaryIncrementRequestRecord, SalaryIncrementRequestRecord>(
      "salary_increments",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },

  async update(
    id: string,
    patch: Partial<Omit<SalaryIncrementRequestRecord, "id" | "createdAt">>
  ): Promise<SalaryIncrementRequestRecord | null> {
    return mutateTable<SalaryIncrementRequestRecord, SalaryIncrementRequestRecord | null>(
      "salary_increments",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: SalaryIncrementRequestRecord = {
          ...rows[idx],
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const copy = [...rows];
        copy[idx] = updated;
        return { rows: copy, result: updated };
      }
    );
  },
};

export const financeInvoicesRepo = {
  async list(): Promise<FinanceInvoiceRecord[]> {
    return readTable<FinanceInvoiceRecord>("finance_invoices", seedDataStore);
  },

  async findById(id: string): Promise<FinanceInvoiceRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },

  async create(
    input: Omit<FinanceInvoiceRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<FinanceInvoiceRecord> {
    const now = new Date().toISOString();
    const record: FinanceInvoiceRecord = {
      ...input,
      id: createId("invf"),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<FinanceInvoiceRecord, FinanceInvoiceRecord>(
      "finance_invoices",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },

  async update(
    id: string,
    patch: Partial<Omit<FinanceInvoiceRecord, "id" | "createdAt">>
  ): Promise<FinanceInvoiceRecord | null> {
    return mutateTable<FinanceInvoiceRecord, FinanceInvoiceRecord | null>(
      "finance_invoices",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: FinanceInvoiceRecord = {
          ...rows[idx],
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const copy = [...rows];
        copy[idx] = updated;
        return { rows: copy, result: updated };
      }
    );
  },
};

export const financeExpensesRepo = {
  async list(): Promise<FinanceExpenseRecord[]> {
    return readTable<FinanceExpenseRecord>("finance_expenses", seedDataStore);
  },

  async findById(id: string): Promise<FinanceExpenseRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },

  async create(
    input: Omit<
      FinanceExpenseRecord,
      "id" | "status" | "approvedById" | "reviewNotes" | "createdAt" | "updatedAt"
    >
  ): Promise<FinanceExpenseRecord> {
    const now = new Date().toISOString();
    const record: FinanceExpenseRecord = {
      ...input,
      id: createId("exp"),
      status: "PENDING",
      approvedById: null,
      reviewNotes: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<FinanceExpenseRecord, FinanceExpenseRecord>(
      "finance_expenses",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },

  async update(
    id: string,
    patch: Partial<Omit<FinanceExpenseRecord, "id" | "createdAt">>
  ): Promise<FinanceExpenseRecord | null> {
    return mutateTable<FinanceExpenseRecord, FinanceExpenseRecord | null>(
      "finance_expenses",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: FinanceExpenseRecord = {
          ...rows[idx],
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const copy = [...rows];
        copy[idx] = updated;
        return { rows: copy, result: updated };
      }
    );
  },
};

export const departmentBudgetsRepo = {
  async list(): Promise<DepartmentBudgetRecord[]> {
    return readTable<DepartmentBudgetRecord>("department_budgets", seedDataStore);
  },

  async upsert(
    departmentCode: string,
    annualBudget: number,
    notes: string,
    updatedById: string
  ): Promise<DepartmentBudgetRecord> {
    const code = departmentCode.toUpperCase();
    return mutateTable<DepartmentBudgetRecord, DepartmentBudgetRecord>(
      "department_budgets",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((b) => b.departmentCode === code);
        const record: DepartmentBudgetRecord = {
          departmentCode: code,
          fiscalYear: "FY2026-27",
          annualBudget,
          notes,
          updatedById,
          updatedAt: new Date().toISOString(),
        };
        if (idx === -1) {
          return { rows: [...rows, record], result: record };
        }
        const copy = [...rows];
        copy[idx] = record;
        return { rows: copy, result: record };
      }
    );
  },
};

export const payrollRunsRepo = {
  async list(): Promise<PayrollRunRecord[]> {
    const [headers, entryRows] = await Promise.all([
      readTable<PayrollRunHeaderRow>("payroll_runs", seedDataStore),
      readTable<PayrollEntryRow>("payroll_entries", seedDataStore),
    ]);
    const entriesByRun = new Map<string, PayrollRunEntry[]>();
    for (const row of entryRows) {
      const list = entriesByRun.get(row.payrollRunId) ?? [];
      list.push({
        userId: row.userId,
        employeeId: row.employeeId,
        name: row.name,
        departmentCode: row.departmentCode,
        annualSalaryNum: row.annualSalaryNum,
        monthlyGross: row.monthlyGross,
      });
      entriesByRun.set(row.payrollRunId, list);
    }
    return headers.map((h) => ({
      ...h,
      entries: entriesByRun.get(h.id) ?? [],
    }));
  },

  async create(input: Omit<PayrollRunRecord, "id" | "createdAt">): Promise<PayrollRunRecord> {
    const id = createId("pay");
    const createdAt = new Date().toISOString();
    const { entries, ...headerRest } = input;
    const header: PayrollRunHeaderRow = {
      ...headerRest,
      id,
      createdAt,
    };

    await mutateTable<PayrollRunHeaderRow, PayrollRunHeaderRow>(
      "payroll_runs",
      seedDataStore,
      (rows) => ({ rows: [header, ...rows], result: header })
    );

    const normalizedEntries: PayrollEntryRow[] = entries.map((e, idx) => ({
      id: createId(`pe-${idx}`),
      payrollRunId: id,
      ...e,
    }));

    await mutateTable<PayrollEntryRow, void>("payroll_entries", seedDataStore, (rows) => ({
      rows: [...normalizedEntries, ...rows],
      result: undefined,
    }));

    return { ...header, entries };
  },
};
