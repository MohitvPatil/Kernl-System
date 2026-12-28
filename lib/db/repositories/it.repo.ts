import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type {
  CommentRecord,
  ItIncidentRecord,
  ProjectMemberRecord,
  ProjectRecord,
  SystemRole,
  TaskRecord,
} from "@/lib/org-types";
import { usersRepo } from "./org.repo";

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
      id: createId("proj"),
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

export async function assignEmployeeToProjectTeam(params: {
  userId: string;
  projectId: string;
  projectTitle: string;
  role: SystemRole;
  position: string;
}) {
  const { userId, projectId, projectTitle, role, position } = params;
  const now = new Date().toISOString();
  const user = await usersRepo.findById(userId);
  if (!user) return null;

  await projectMembersRepo.upsert(projectId, userId, role, position);

  const history = [...(user.teamHistory ?? [])];
  const openIdx = history.findIndex((h) => h.projectId === projectId && !h.leftAt);
  if (openIdx === -1) {
    history.unshift({
      projectId,
      projectTitle,
      position,
      joinedAt: now,
      leftAt: null,
      removedBy: null,
    });
  } else {
    history[openIdx] = { ...history[openIdx], position };
  }

  return usersRepo.update(userId, {
    teamStatus: "ASSIGNED",
    currentProjectId: projectId,
    currentTeamPosition: position,
    teamHistory: history,
  });
}

export async function removeEmployeeFromProjectTeam(params: {
  userId: string;
  projectId: string;
  removedBy: string;
}) {
  const { userId, projectId, removedBy } = params;
  const now = new Date().toISOString();
  const user = await usersRepo.findById(userId);
  if (!user) return null;

  await projectMembersRepo.remove(projectId, userId);

  const history = (user.teamHistory ?? []).map((h) =>
    h.projectId === projectId && !h.leftAt ? { ...h, leftAt: now, removedBy } : h
  );

  const clearActive = user.currentProjectId === projectId || user.currentProjectId === null;
  return usersRepo.update(userId, {
    ...(clearActive
      ? {
          teamStatus: null,
          currentProjectId: null,
          currentTeamPosition: null,
        }
      : {}),
    teamHistory: history,
  });
}

export const itIncidentsRepo = {
  async list(): Promise<ItIncidentRecord[]> {
    return readTable<ItIncidentRecord>("it_incidents", seedDataStore);
  },
  async findById(id: string): Promise<ItIncidentRecord | null> {
    const rows = await this.list();
    return rows.find((r) => r.id === id) ?? null;
  },
  async create(
    input: Omit<ItIncidentRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<ItIncidentRecord> {
    const now = new Date().toISOString();
    const record: ItIncidentRecord = {
      ...input,
      id: createId("incd"),
      createdAt: now,
      updatedAt: now,
    };
    return mutateTable<ItIncidentRecord, ItIncidentRecord>(
      "it_incidents",
      seedDataStore,
      (rows) => ({ rows: [record, ...rows], result: record })
    );
  },
  async update(
    id: string,
    patch: Partial<Omit<ItIncidentRecord, "id" | "createdAt">>
  ): Promise<ItIncidentRecord | null> {
    return mutateTable<ItIncidentRecord, ItIncidentRecord | null>(
      "it_incidents",
      seedDataStore,
      (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated: ItIncidentRecord = {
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
