import fs from "fs/promises";
import path from "path";

export type TableName =
  | "departments"
  | "users"
  | "projects"
  | "project_members"
  | "tasks"
  | "comments"
  | "invites"
  | "refresh_tokens"
  | "audit_logs"
  | "settings";

const DATA_DIR = path.join(process.cwd(), "data");
const locks = new Map<string, Promise<unknown>>();
let initialized = false;
let initPromise: Promise<void> | null = null;

export function getDataDir() {
  return DATA_DIR;
}

export function getTablePath(table: TableName) {
  return path.join(DATA_DIR, `${table}.json`);
}

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve();
  const next = previous.then(fn, fn);
  locks.set(key, next);
  try {
    return await next;
  } finally {
    if (locks.get(key) === next) {
      locks.delete(key);
    }
  }
}

export async function writeTableRaw<T>(table: TableName, rows: T[]): Promise<void> {
  await ensureDir();
  const filePath = getTablePath(table);
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(rows, null, 2), "utf-8");
  await fs.rename(tmpPath, filePath);
}

export async function readTableRaw<T>(table: TableName): Promise<T[]> {
  await ensureDir();
  const filePath = getTablePath(table);
  try {
    const content = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

export async function ensureSeeded(seedFn: () => Promise<void>) {
  if (initialized) return;
  if (!initPromise) {
    initPromise = (async () => {
      await ensureDir();
      try {
        await fs.access(getTablePath("users"));
      } catch {
        await seedFn();
      }
      initialized = true;
    })().finally(() => {
      initPromise = null;
    });
  }
  await initPromise;
}

export async function readTable<T>(
  table: TableName,
  seedFn: () => Promise<void>
): Promise<T[]> {
  await ensureSeeded(seedFn);
  return withLock(table, () => readTableRaw<T>(table));
}

export async function mutateTable<T, R = T[]>(
  table: TableName,
  seedFn: () => Promise<void>,
  mutator: (rows: T[]) => { rows: T[]; result: R } | Promise<{ rows: T[]; result: R }>
): Promise<R> {
  await ensureSeeded(seedFn);
  return withLock(table, async () => {
    const current = await readTableRaw<T>(table);
    const { rows, result } = await mutator(current);
    await writeTableRaw(table, rows);
    return result;
  });
}
