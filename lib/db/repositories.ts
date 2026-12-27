import crypto from "crypto";
import type {
  AuditLogRecord,
  CommentRecord,
  DepartmentRecord,
  InviteRecord,
  OrgSettingsRecord,
  ProjectMemberRecord,
  ProjectRecord,
  RefreshTokenRecord,
  SystemRole,
  TaskRecord,
  UserRecord,
} from "@/lib/org-types";
import { mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
}

export const departmentsRepo = {
  async list(): Promise<DepartmentRecord[]> {
    return readTable<DepartmentRecord>("departments", seedDataStore);
  },

  async findByCode(code: string): Promise<DepartmentRecord | null> {
    const list = await this.list();
    return list.find((d) => d.code.toUpperCase() === code.toUpperCase()) ?? null;
  },

  async create(input: Omit<DepartmentRecord, "createdAt" | "updatedAt">): Promise<DepartmentRecord> {
    const now = new Date().toISOString();
    const record: DepartmentRecord = { ...input, code: input.code.toUpperCase(), createdAt: now, updatedAt: now };
    return mutateTable<DepartmentRecord, DepartmentRecord>("departments", seedDataStore, (rows) => {
      if (rows.some((r) => r.code === record.code)) {
        throw new Error(`Department ${record.code} already exists`);
      }
      return { rows: [...rows, record], result: record };
    });
  },

  async update(
    code: string,
    patch: Partial<Omit<DepartmentRecord, "code" | "createdAt">>
  ): Promise<DepartmentRecord | null> {
    return mutateTable<DepartmentRecord, DepartmentRecord | null>("departments", seedDataStore, (rows) => {
      const idx = rows.findIndex((r) => r.code.toUpperCase() === code.toUpperCase());
      if (idx === -1) return { rows, result: null };
      const updated: DepartmentRecord = {
        ...rows[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      return { rows: copy, result: updated };
    });
  },
};

export const usersRepo = {
  async listActive(): Promise<UserRecord[]> {
    const rows = await readTable<UserRecord>("users", seedDataStore);
    return rows.filter((u) => !u.deletedAt && u.status !== "OFFBOARDED");
  },

  async listAll(): Promise<UserRecord[]> {
    const rows = await readTable<UserRecord>("users", seedDataStore);
    return rows.filter((u) => !u.deletedAt);
  },

  async findById(id: string): Promise<UserRecord | null> {
    const rows = await readTable<UserRecord>("users", seedDataStore);
    return rows.find((u) => u.id === id && !u.deletedAt) ?? null;
  },

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const rows = await readTable<UserRecord>("users", seedDataStore);
    return rows.find((u) => u.email.toLowerCase() === normalized && !u.deletedAt) ?? null;
  },

  async findByEmployeeId(employeeId: string): Promise<UserRecord | null> {
    const normalized = employeeId.trim().toUpperCase();
    const rows = await readTable<UserRecord>("users", seedDataStore);
    return rows.find((u) => u.employeeId.toUpperCase() === normalized && !u.deletedAt) ?? null;
  },

  async create(
    input: Omit<UserRecord, "id" | "createdAt" | "updatedAt" | "deletedAt">
  ): Promise<UserRecord> {
    const now = new Date().toISOString();
    const record: UserRecord = {
      ...input,
      id: createId("usr"),
      email: input.email.trim().toLowerCase(),
      employeeId: input.employeeId.trim().toUpperCase(),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    return mutateTable<UserRecord, UserRecord>("users", seedDataStore, (rows) => {
      if (rows.some((r) => !r.deletedAt && r.email.toLowerCase() === record.email)) {
        throw new Error("A user with this email already exists");
      }
      if (rows.some((r) => !r.deletedAt && r.employeeId.toUpperCase() === record.employeeId)) {
        throw new Error("A user with this Employee ID already exists");
      }
      return { rows: [...rows, record], result: record };
    });
  },

  async update(
    id: string,
    patch: Partial<Omit<UserRecord, "id" | "createdAt">>
  ): Promise<UserRecord | null> {
    return mutateTable<UserRecord, UserRecord | null>("users", seedDataStore, (rows) => {
      const idx = rows.findIndex((r) => r.id === id && !r.deletedAt);
      if (idx === -1) return { rows, result: null };
      const updated: UserRecord = {
        ...rows[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      return { rows: copy, result: updated };
    });
  },

  async softDelete(id: string): Promise<boolean> {
    const now = new Date().toISOString();
    return mutateTable<UserRecord, boolean>("users", seedDataStore, (rows) => {
      const idx = rows.findIndex((r) => r.id === id && !r.deletedAt);
      if (idx === -1) return { rows, result: false };
      const copy = [...rows];
      copy[idx] = {
        ...copy[idx],
        status: "OFFBOARDED",
        deletedAt: now,
        updatedAt: now,
      };
      return { rows: copy, result: true };
    });
  },
};

export const projectMembersRepo = {
  async listAll(): Promise<ProjectMemberRecord[]> {
    return readTable<ProjectMemberRecord>("project_members", seedDataStore);
  },

  async listByProject(projectId: string): Promise<ProjectMemberRecord[]> {
    const rows = await this.listAll();
    return rows.filter((m) => m.projectId === projectId);
  },

  async listByUser(userId: string): Promise<ProjectMemberRecord[]> {
    const rows = await this.listAll();
    return rows.filter((m) => m.userId === userId);
  },

  async upsert(
    projectId: string,
    userId: string,
    role: SystemRole,
    position: string | null
  ): Promise<ProjectMemberRecord> {
    return mutateTable<ProjectMemberRecord, ProjectMemberRecord>(
      "project_members",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((m) => m.projectId === projectId && m.userId === userId);
        if (idx !== -1) {
          const updated: ProjectMemberRecord = { ...rows[idx], role, position };
          const copy = [...rows];
          copy[idx] = updated;
          return { rows: copy, result: updated };
        }
        const record: ProjectMemberRecord = {
          id: createId("pm"),
          projectId,
          userId,
          role,
          position,
          createdAt: new Date().toISOString(),
        };
        return { rows: [...rows, record], result: record };
      }
    );
  },

  async remove(projectId: string, userId: string): Promise<boolean> {
    return mutateTable<ProjectMemberRecord, boolean>("project_members", seedDataStore, (rows) => {
      const next = rows.filter((m) => !(m.projectId === projectId && m.userId === userId));
      return { rows: next, result: next.length !== rows.length };
    });
  },
};

export const projectsRepo = {
  async list(): Promise<ProjectRecord[]> {
    const rows = await readTable<ProjectRecord>("projects", seedDataStore);
    return rows.filter((p) => !p.deletedAt);
  },

  async findById(id: string): Promise<ProjectRecord | null> {
    const rows = await this.list();
    return rows.find((p) => p.id === id) ?? null;
  },

  async create(
    input: Omit<ProjectRecord, "id" | "createdAt" | "updatedAt" | "deletedAt">
  ): Promise<ProjectRecord> {
    const now = new Date().toISOString();
    const record: ProjectRecord = {
      ...input,
      id: createId("project"),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<ProjectRecord, ProjectRecord>("projects", seedDataStore, (rows) => ({
      rows: [record, ...rows],
      result: record,
    }));
  },

  async update(
    id: string,
    patch: Partial<Omit<ProjectRecord, "id" | "createdAt">>
  ): Promise<ProjectRecord | null> {
    return mutateTable<ProjectRecord, ProjectRecord | null>("projects", seedDataStore, (rows) => {
      const idx = rows.findIndex((p) => p.id === id && !p.deletedAt);
      if (idx === -1) return { rows, result: null };
      const updated: ProjectRecord = {
        ...rows[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      return { rows: copy, result: updated };
    });
  },

  async softDelete(id: string): Promise<boolean> {
    const now = new Date().toISOString();
    return mutateTable<ProjectRecord, boolean>("projects", seedDataStore, (rows) => {
      const idx = rows.findIndex((p) => p.id === id && !p.deletedAt);
      if (idx === -1) return { rows, result: false };
      const copy = [...rows];
      copy[idx] = { ...copy[idx], deletedAt: now, updatedAt: now };
      return { rows: copy, result: true };
    });
  },
};

export const tasksRepo = {
  async list(): Promise<TaskRecord[]> {
    const rows = await readTable<TaskRecord>("tasks", seedDataStore);
    return rows.filter((t) => !t.deletedAt);
  },

  async findById(id: string): Promise<TaskRecord | null> {
    const rows = await this.list();
    return rows.find((t) => t.id === id) ?? null;
  },

  async create(
    input: Omit<TaskRecord, "id" | "createdAt" | "updatedAt" | "deletedAt">
  ): Promise<TaskRecord> {
    const now = new Date().toISOString();
    const record: TaskRecord = {
      ...input,
      id: createId("task"),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<TaskRecord, TaskRecord>("tasks", seedDataStore, (rows) => ({
      rows: [record, ...rows],
      result: record,
    }));
  },

  async update(
    id: string,
    patch: Partial<Omit<TaskRecord, "id" | "createdAt">>
  ): Promise<TaskRecord | null> {
    return mutateTable<TaskRecord, TaskRecord | null>("tasks", seedDataStore, (rows) => {
      const idx = rows.findIndex((t) => t.id === id && !t.deletedAt);
      if (idx === -1) return { rows, result: null };
      const updated: TaskRecord = {
        ...rows[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      return { rows: copy, result: updated };
    });
  },

  async softDelete(id: string): Promise<boolean> {
    const now = new Date().toISOString();
    return mutateTable<TaskRecord, boolean>("tasks", seedDataStore, (rows) => {
      const idx = rows.findIndex((t) => t.id === id && !t.deletedAt);
      if (idx === -1) return { rows, result: false };
      const copy = [...rows];
      copy[idx] = { ...copy[idx], deletedAt: now, updatedAt: now };
      return { rows: copy, result: true };
    });
  },
};

export const commentsRepo = {
  async listByTask(taskId: string): Promise<CommentRecord[]> {
    const rows = await readTable<CommentRecord>("comments", seedDataStore);
    return rows.filter((c) => c.taskId === taskId && !c.deletedAt);
  },

  async listAll(): Promise<CommentRecord[]> {
    const rows = await readTable<CommentRecord>("comments", seedDataStore);
    return rows.filter((c) => !c.deletedAt);
  },

  async create(
    input: Omit<CommentRecord, "id" | "createdAt" | "updatedAt" | "deletedAt">
  ): Promise<CommentRecord> {
    const now = new Date().toISOString();
    const record: CommentRecord = {
      ...input,
      id: createId("comment"),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<CommentRecord, CommentRecord>("comments", seedDataStore, (rows) => ({
      rows: [record, ...rows],
      result: record,
    }));
  },
};

export const invitesRepo = {
  async list(): Promise<InviteRecord[]> {
    return readTable<InviteRecord>("invites", seedDataStore);
  },

  async findByToken(token: string): Promise<InviteRecord | null> {
    const rows = await this.list();
    return rows.find((i) => i.token === token) ?? null;
  },

  async createOrRefresh(
    input: Omit<InviteRecord, "id" | "createdAt">
  ): Promise<InviteRecord> {
    return mutateTable<InviteRecord, InviteRecord>("invites", seedDataStore, (rows) => {
      const idx = rows.findIndex(
        (i) =>
          i.email.toLowerCase() === input.email.toLowerCase() &&
          (i.projectId ?? null) === (input.projectId ?? null)
      );
      if (idx !== -1) {
        const updated: InviteRecord = {
          ...rows[idx],
          ...input,
          createdAt: rows[idx].createdAt,
        };
        const copy = [...rows];
        copy[idx] = updated;
        return { rows: copy, result: updated };
      }
      const record: InviteRecord = {
        ...input,
        id: createId("inv"),
        createdAt: new Date().toISOString(),
      };
      return { rows: [record, ...rows], result: record };
    });
  },

  async markAccepted(id: string): Promise<void> {
    await mutateTable<InviteRecord, void>("invites", seedDataStore, (rows) => {
      const idx = rows.findIndex((i) => i.id === id);
      if (idx === -1) return { rows, result: undefined };
      const copy = [...rows];
      copy[idx] = { ...copy[idx], accepted: true };
      return { rows: copy, result: undefined };
    });
  },
};

export const refreshTokensRepo = {
  async create(tokenHash: string, userId: string, expiresAt: string): Promise<RefreshTokenRecord> {
    const record: RefreshTokenRecord = {
      id: createId("rt"),
      tokenHash,
      userId,
      expiresAt,
      revokedAt: null,
      createdAt: new Date().toISOString(),
    };
    return mutateTable<RefreshTokenRecord, RefreshTokenRecord>(
      "refresh_tokens",
      seedDataStore,
      (rows) => ({
        rows: [record, ...rows.slice(0, 500)],
        result: record,
      })
    );
  },

  async findValid(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const rows = await readTable<RefreshTokenRecord>("refresh_tokens", seedDataStore);
    const now = Date.now();
    return (
      rows.find(
        (r) =>
          r.tokenHash === tokenHash &&
          !r.revokedAt &&
          new Date(r.expiresAt).getTime() > now
      ) ?? null
    );
  },

  async revoke(tokenHash: string): Promise<void> {
    await mutateTable<RefreshTokenRecord, void>("refresh_tokens", seedDataStore, (rows) => {
      const now = new Date().toISOString();
      const updated = rows.map((r) =>
        r.tokenHash === tokenHash && !r.revokedAt ? { ...r, revokedAt: now } : r
      );
      return { rows: updated, result: undefined };
    });
  },
};

export const auditRepo = {
  async list(limit = 200): Promise<AuditLogRecord[]> {
    const rows = await readTable<AuditLogRecord>("audit_logs", seedDataStore);
    return rows.slice(0, limit);
  },

  async log(input: Omit<AuditLogRecord, "id" | "createdAt">): Promise<AuditLogRecord> {
    const record: AuditLogRecord = {
      ...input,
      id: createId("audit"),
      createdAt: new Date().toISOString(),
    };
    return mutateTable<AuditLogRecord, AuditLogRecord>("audit_logs", seedDataStore, (rows) => ({
      rows: [record, ...rows.slice(0, 1000)],
      result: record,
    }));
  },
};

export const settingsRepo = {
  async get(): Promise<OrgSettingsRecord> {
    const rows = await readTable<OrgSettingsRecord>("settings", seedDataStore);
    if (rows[0]) return rows[0];
    return {
      id: "org-settings-1",
      companyName: "Kernl Technologies Pvt. Ltd.",
      domain: "kernl.local",
      databaseTarget: "JSON_DATA_STORE",
      enforceDepartmentIsolation: true,
      restrictInternDeletes: true,
      updatedAt: new Date().toISOString(),
      updatedById: null,
    };
  },

  async update(
    patch: Partial<Omit<OrgSettingsRecord, "id">>,
    updatedById: string
  ): Promise<OrgSettingsRecord> {
    return mutateTable<OrgSettingsRecord, OrgSettingsRecord>("settings", seedDataStore, (rows) => {
      const current = rows[0] ?? {
        id: "org-settings-1",
        companyName: "Kernl Technologies Pvt. Ltd.",
        domain: "kernl.local",
        databaseTarget: "JSON_DATA_STORE" as const,
        enforceDepartmentIsolation: true,
        restrictInternDeletes: true,
        updatedAt: new Date().toISOString(),
        updatedById: null,
      };
      const updated: OrgSettingsRecord = {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
        updatedById,
      };
      return { rows: [updated], result: updated };
    });
  },
};
