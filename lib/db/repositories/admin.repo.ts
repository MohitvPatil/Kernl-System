import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type {
  AdminAssetRecord,
  AdminTicketRecord,
  AnnouncementRecord,
} from "@/lib/org-types";

export const adminAssetsRepo = {
  async list(): Promise<AdminAssetRecord[]> {
    return readTable<AdminAssetRecord>("admin_assets", seedDataStore);
  },
  async findById(id: string): Promise<AdminAssetRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },
  async create(
    input: Omit<AdminAssetRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<AdminAssetRecord> {
    const now = new Date().toISOString();
    const record: AdminAssetRecord = {
      ...input,
      id: createId("ast"),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<AdminAssetRecord, AdminAssetRecord>(
      "admin_assets",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
  async update(
    id: string,
    patch: Partial<Omit<AdminAssetRecord, "id" | "createdAt">>
  ): Promise<AdminAssetRecord | null> {
    return mutateTable<AdminAssetRecord, AdminAssetRecord | null>(
      "admin_assets",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: AdminAssetRecord = {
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

export const adminTicketsRepo = {
  async list(): Promise<AdminTicketRecord[]> {
    return readTable<AdminTicketRecord>("admin_tickets", seedDataStore);
  },
  async findById(id: string): Promise<AdminTicketRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },
  async create(
    input: Omit<AdminTicketRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<AdminTicketRecord> {
    const now = new Date().toISOString();
    const record: AdminTicketRecord = {
      ...input,
      id: createId("tkt"),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<AdminTicketRecord, AdminTicketRecord>(
      "admin_tickets",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
  async update(
    id: string,
    patch: Partial<Omit<AdminTicketRecord, "id" | "createdAt">>
  ): Promise<AdminTicketRecord | null> {
    return mutateTable<AdminTicketRecord, AdminTicketRecord | null>(
      "admin_tickets",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: AdminTicketRecord = {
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

export const announcementsRepo = {
  async list(): Promise<AnnouncementRecord[]> {
    return readTable<AnnouncementRecord>("announcements", seedDataStore);
  },
  async create(
    input: Omit<AnnouncementRecord, "id" | "createdAt">
  ): Promise<AnnouncementRecord> {
    const record: AnnouncementRecord = {
      ...input,
      id: createId("ann"),
      createdAt: new Date().toISOString(),
    };
    return mutateTable<AnnouncementRecord, AnnouncementRecord>(
      "announcements",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
};
