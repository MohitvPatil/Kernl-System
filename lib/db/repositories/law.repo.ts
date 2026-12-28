import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type { ComplianceItemRecord, LegalContractRecord } from "@/lib/org-types";

export const legalContractsRepo = {
  async list(): Promise<LegalContractRecord[]> {
    return readTable<LegalContractRecord>("legal_contracts", seedDataStore);
  },
  async findById(id: string): Promise<LegalContractRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },
  async create(
    input: Omit<LegalContractRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<LegalContractRecord> {
    const now = new Date().toISOString();
    const record: LegalContractRecord = {
      ...input,
      id: createId("con"),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<LegalContractRecord, LegalContractRecord>(
      "legal_contracts",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
  async update(
    id: string,
    patch: Partial<Omit<LegalContractRecord, "id" | "createdAt">>
  ): Promise<LegalContractRecord | null> {
    return mutateTable<LegalContractRecord, LegalContractRecord | null>(
      "legal_contracts",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: LegalContractRecord = {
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

export const complianceRepo = {
  async list(): Promise<ComplianceItemRecord[]> {
    return readTable<ComplianceItemRecord>("compliance_items", seedDataStore);
  },
  async findById(id: string): Promise<ComplianceItemRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },
  async create(
    input: Omit<ComplianceItemRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<ComplianceItemRecord> {
    const now = new Date().toISOString();
    const record: ComplianceItemRecord = {
      ...input,
      id: createId("cmp"),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<ComplianceItemRecord, ComplianceItemRecord>(
      "compliance_items",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
  async update(
    id: string,
    patch: Partial<Omit<ComplianceItemRecord, "id" | "createdAt">>
  ): Promise<ComplianceItemRecord | null> {
    return mutateTable<ComplianceItemRecord, ComplianceItemRecord | null>(
      "compliance_items",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: ComplianceItemRecord = {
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
