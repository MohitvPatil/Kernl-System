import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type {
  DepartmentRecord,
  EmployeeTeamHistoryRow,
  InviteRecord,
  OrgSettingsRecord,
  TeamHistoryEntry,
  TeamRecord,
  UserManagedDepartmentRow,
  UserRecord,
  UserRow,
} from "@/lib/org-types";

function toTeamHistoryEntry(row: EmployeeTeamHistoryRow): TeamHistoryEntry {
  return {
    projectId: row.projectId,
    projectTitle: row.projectTitle,
    position: row.position,
    joinedAt: row.joinedAt,
    leftAt: row.leftAt,
    removedBy: row.removedBy,
  };
}

function splitUserRecord(user: UserRecord): UserRow {
  const { managedDepartments: _m, teamHistory: _t, ...row } = user;
  void _m;
  void _t;
  return row;
}

async function hydrateUsers(rawUsers: UserRow[]): Promise<UserRecord[]> {
  const [managedRows, historyRows] = await Promise.all([
    readTable<UserManagedDepartmentRow>("user_managed_departments", seedDataStore),
    readTable<EmployeeTeamHistoryRow>("employee_team_history", seedDataStore),
  ]);

  const managedByUser = new Map<string, string[]>();
  for (const row of managedRows) {
    const list = managedByUser.get(row.userId) ?? [];
    list.push(row.departmentCode);
    managedByUser.set(row.userId, list);
  }

  const historyByUser = new Map<string, TeamHistoryEntry[]>();
  for (const row of historyRows) {
    const list = historyByUser.get(row.userId) ?? [];
    list.push(toTeamHistoryEntry(row));
    historyByUser.set(row.userId, list);
  }

  return rawUsers.map((row) => ({
    ...row,
    managedDepartments: managedByUser.get(row.id) ?? [],
    teamHistory: historyByUser.get(row.id) ?? [],
  }));
}

async function syncUserManagedDepts(userId: string, managedDepartments: string[]) {
  await mutateTable<UserManagedDepartmentRow, void>(
    "user_managed_departments",
    seedDataStore,
    (rows) => {
      const rest = rows.filter((r) => r.userId !== userId);
      const next: UserManagedDepartmentRow[] = managedDepartments.map((departmentCode) => ({
        userId,
        departmentCode,
      }));
      return { rows: [...rest, ...next], result: undefined };
    }
  );
}

async function syncUserTeamHistory(userId: string, entries: TeamHistoryEntry[]) {
  await mutateTable<EmployeeTeamHistoryRow, void>(
    "employee_team_history",
    seedDataStore,
    (rows) => {
      const rest = rows.filter((r) => r.userId !== userId);
      const next: EmployeeTeamHistoryRow[] = entries.map((e, idx) => ({
        id: createId(`th-${idx}`),
        userId,
        ...e,
      }));
      return { rows: [...next, ...rest], result: undefined };
    }
  );
}

export const teamsRepo = {
  async list(): Promise<TeamRecord[]> {
    return readTable<TeamRecord>("teams", seedDataStore);
  },

  async findById(id: string): Promise<TeamRecord | null> {
    const list = await this.list();
    return list.find((t) => t.id === id) ?? null;
  },

  async create(input: Omit<TeamRecord, "id" | "createdAt" | "updatedAt">): Promise<TeamRecord> {
    const now = new Date().toISOString();
    const record: TeamRecord = {
      ...input,
      id: createId("team"),
      code: input.code.toUpperCase(),
      departmentCode: input.departmentCode.toUpperCase(),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<TeamRecord, TeamRecord>("teams", seedDataStore, (rows) => {
      if (rows.some((r) => r.code === record.code)) {
        throw new Error(`Team code ${record.code} already exists`);
      }
      return { rows: [...rows, record], result: record };
    });
  },

  async update(
    id: string,
    patch: Partial<Omit<TeamRecord, "id" | "createdAt">>
  ): Promise<TeamRecord | null> {
    return mutateTable<TeamRecord, TeamRecord | null>("teams", seedDataStore, (rows) => {
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) return { rows, result: null };
      const updated: TeamRecord = {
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
    const record: DepartmentRecord = {
      ...input,
      code: input.code.toUpperCase(),
      createdAt: now,
      updatedAt: now,
    };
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
    return mutateTable<DepartmentRecord, DepartmentRecord | null>(
      "departments",
      seedDataStore,
      (rows) => {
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
      }
    );
  },
};

export const usersRepo = {
  async listActive(): Promise<UserRecord[]> {
    const rows = await readTable<UserRow>("users", seedDataStore);
    return hydrateUsers(rows.filter((u) => !u.deletedAt && u.status !== "OFFBOARDED"));
  },

  async listAll(): Promise<UserRecord[]> {
    const rows = await readTable<UserRow>("users", seedDataStore);
    return hydrateUsers(rows.filter((u) => !u.deletedAt));
  },

  async findById(id: string): Promise<UserRecord | null> {
    const rows = await readTable<UserRow>("users", seedDataStore);
    const match = rows.find((u) => u.id === id && !u.deletedAt);
    if (!match) return null;
    const [hydrated] = await hydrateUsers([match]);
    return hydrated ?? null;
  },

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const rows = await readTable<UserRow>("users", seedDataStore);
    const match = rows.find((u) => u.email.toLowerCase() === normalized && !u.deletedAt);
    if (!match) return null;
    const [hydrated] = await hydrateUsers([match]);
    return hydrated ?? null;
  },

  async findByEmployeeId(employeeId: string): Promise<UserRecord | null> {
    const normalized = employeeId.trim().toUpperCase();
    const rows = await readTable<UserRow>("users", seedDataStore);
    const match = rows.find(
      (u) => u.employeeId.toUpperCase() === normalized && !u.deletedAt
    );
    if (!match) return null;
    const [hydrated] = await hydrateUsers([match]);
    return hydrated ?? null;
  },

  async create(
    input: Omit<
      UserRecord,
      | "id"
      | "createdAt"
      | "updatedAt"
      | "deletedAt"
      | "teamStatus"
      | "currentProjectId"
      | "currentTeamPosition"
      | "teamHistory"
      | "resumeFileName"
      | "resumePath"
      | "resumeUploadedAt"
    > &
      Partial<
        Pick<
          UserRecord,
          | "teamStatus"
          | "currentProjectId"
          | "currentTeamPosition"
          | "teamHistory"
          | "resumeFileName"
          | "resumePath"
          | "resumeUploadedAt"
        >
      >
  ): Promise<UserRecord> {
    const now = new Date().toISOString();
    const fullRecord: UserRecord = {
      teamStatus: null,
      currentProjectId: null,
      currentTeamPosition: null,
      teamHistory: [],
      resumeFileName: null,
      resumePath: null,
      resumeUploadedAt: null,
      ...input,
      id: createId("usr"),
      email: input.email.trim().toLowerCase(),
      employeeId: input.employeeId.trim().toUpperCase(),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    const userRow = splitUserRecord(fullRecord);
    await mutateTable<UserRow, UserRow>("users", seedDataStore, (rows) => {
      if (rows.some((r) => !r.deletedAt && r.email.toLowerCase() === userRow.email)) {
        throw new Error("A user with this email already exists");
      }
      if (rows.some((r) => !r.deletedAt && r.employeeId.toUpperCase() === userRow.employeeId)) {
        throw new Error("A user with this Employee ID already exists");
      }
      return { rows: [...rows, userRow], result: userRow };
    });

    if (fullRecord.managedDepartments.length) {
      await syncUserManagedDepts(fullRecord.id, fullRecord.managedDepartments);
    }
    if (fullRecord.teamHistory.length) {
      await syncUserTeamHistory(fullRecord.id, fullRecord.teamHistory);
    }

    return fullRecord;
  },

  async update(
    id: string,
    patch: Partial<Omit<UserRecord, "id" | "createdAt">>
  ): Promise<UserRecord | null> {
    const { managedDepartments, teamHistory, ...rowPatch } = patch;
    const updatedRow = await mutateTable<UserRow, UserRow | null>("users", seedDataStore, (rows) => {
      const idx = rows.findIndex((r) => r.id === id && !r.deletedAt);
      if (idx === -1) return { rows, result: null };
      const updated: UserRow = {
        ...rows[idx],
        ...rowPatch,
        updatedAt: new Date().toISOString(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      return { rows: copy, result: updated };
    });

    if (!updatedRow) return null;
    if (managedDepartments !== undefined) {
      await syncUserManagedDepts(id, managedDepartments);
    }
    if (teamHistory !== undefined) {
      await syncUserTeamHistory(id, teamHistory);
    }
    const [hydrated] = await hydrateUsers([updatedRow]);
    return hydrated ?? null;
  },

  async softDelete(id: string): Promise<boolean> {
    const now = new Date().toISOString();
    return mutateTable<UserRow, boolean>("users", seedDataStore, (rows) => {
      const idx = rows.findIndex((r) => r.id === id && !r.deletedAt);
      if (idx === -1) return { rows, result: false };
      const copy = [...rows];
      copy[idx] = {
        ...copy[idx],
        status: "OFFBOARDED",
        teamStatus: null,
        currentProjectId: null,
        currentTeamPosition: null,
        deletedAt: now,
        updatedAt: now,
      };
      return { rows: copy, result: true };
    });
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

  async createOrRefresh(input: Omit<InviteRecord, "id" | "createdAt">): Promise<InviteRecord> {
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
