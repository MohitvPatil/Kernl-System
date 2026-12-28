import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type { LeaveRequestRecord, StaffingRequestRecord } from "@/lib/org-types";

export const staffingRequestsRepo = {
  async list(): Promise<StaffingRequestRecord[]> {
    return readTable<StaffingRequestRecord>("staffing_requests", seedDataStore);
  },

  async findById(id: string): Promise<StaffingRequestRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },

  async create(
    input: Omit<
      StaffingRequestRecord,
      "id" | "status" | "reviewedById" | "reviewNotes" | "fulfilledUserId" | "createdAt" | "updatedAt"
    >
  ): Promise<StaffingRequestRecord> {
    const now = new Date().toISOString();
    const record: StaffingRequestRecord = {
      ...input,
      id: createId("req"),
      status: "PENDING",
      reviewedById: null,
      reviewNotes: null,
      fulfilledUserId: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<StaffingRequestRecord, StaffingRequestRecord>(
      "staffing_requests",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },

  async update(
    id: string,
    patch: Partial<Omit<StaffingRequestRecord, "id" | "createdAt">>
  ): Promise<StaffingRequestRecord | null> {
    return mutateTable<StaffingRequestRecord, StaffingRequestRecord | null>(
      "staffing_requests",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: StaffingRequestRecord = {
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

export const hrLeavesRepo = {
  async list(): Promise<LeaveRequestRecord[]> {
    return readTable<LeaveRequestRecord>("hr_leaves", seedDataStore);
  },
  async findById(id: string): Promise<LeaveRequestRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },
  async create(
    input: Omit<
      LeaveRequestRecord,
      "id" | "status" | "reviewedById" | "reviewNotes" | "createdAt" | "updatedAt"
    >
  ): Promise<LeaveRequestRecord> {
    const now = new Date().toISOString();
    const record: LeaveRequestRecord = {
      ...input,
      id: createId("lve"),
      status: "PENDING",
      reviewedById: null,
      reviewNotes: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<LeaveRequestRecord, LeaveRequestRecord>(
      "hr_leaves",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
  async update(
    id: string,
    patch: Partial<Omit<LeaveRequestRecord, "id" | "createdAt">>
  ): Promise<LeaveRequestRecord | null> {
    return mutateTable<LeaveRequestRecord, LeaveRequestRecord | null>(
      "hr_leaves",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: LeaveRequestRecord = {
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
