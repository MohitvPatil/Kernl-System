import { createId, mutateTable, readTable } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type {
  AuditLogRecord,
  ChatMessageRecord,
  RefreshTokenRecord,
} from "@/lib/org-types";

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

  async revokeAllForUser(userId: string): Promise<void> {
    await mutateTable<RefreshTokenRecord, void>("refresh_tokens", seedDataStore, (rows) => {
      const now = new Date().toISOString();
      const updated = rows.map((r) =>
        r.userId === userId && !r.revokedAt ? { ...r, revokedAt: now } : r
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

export function getDmRoomId(userA: string, userB: string): string {
  return `dm:${[userA, userB].sort().join(":")}`;
}

export function getProjectRoomId(projectId: string): string {
  return `project:${projectId}`;
}

export const chatRepo = {
  async listByRoom(roomId: string, limit = 150): Promise<ChatMessageRecord[]> {
    const rows = await readTable<ChatMessageRecord>("chat_messages", seedDataStore);
    return rows
      .filter((m) => m.roomId === roomId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(-limit);
  },

  async listDmMessagesForUser(userId: string): Promise<ChatMessageRecord[]> {
    const rows = await readTable<ChatMessageRecord>("chat_messages", seedDataStore);
    return rows.filter(
      (m) => m.roomType === "DM" && (m.senderId === userId || m.recipientId === userId)
    );
  },

  async create(input: Omit<ChatMessageRecord, "id" | "createdAt">): Promise<ChatMessageRecord> {
    const record: ChatMessageRecord = {
      ...input,
      id: createId("msg"),
      createdAt: new Date().toISOString(),
    };
    return mutateTable<ChatMessageRecord, ChatMessageRecord>(
      "chat_messages",
      seedDataStore,
      (rows) => ({ rows: [...rows, record], result: record })
    );
  },
};
