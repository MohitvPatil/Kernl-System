import fs from "fs/promises";
import path from "path";
import { seedDataStore } from "@/lib/db/seed";
import { getDataDir, TABLE_RELATIVE_PATHS } from "@/lib/db/json-store";

async function main() {
  const dir = getDataDir();
  await fs.mkdir(dir, { recursive: true });

  // Remove legacy flat .json files in /data root after normalizing into domain subfolders
  const rootEntries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of rootEntries) {
    if (entry.isFile() && entry.name.endsWith(".json")) {
      await fs.unlink(path.join(dir, entry.name));
    }
  }

  await seedDataStore();
  const tables = Object.values(TABLE_RELATIVE_PATHS).map((p) => p.replace(/\\/g, "/"));
  console.log(`Seeded ${tables.length} normalized tables in ${path.relative(process.cwd(), dir)}:`, tables);
}

main().catch((err) => {
  console.error("Failed to seed /data:", err);
  process.exit(1);
});
