import fs from "fs/promises";
import path from "path";
import { seedDataStore } from "@/lib/db/seed";
import { getDataDir } from "@/lib/db/json-store";

async function main() {
  const dir = getDataDir();
  await fs.mkdir(dir, { recursive: true });
  await seedDataStore();
  const files = await fs.readdir(dir);
  console.log(`Seeded ${files.length} tables in ${path.relative(process.cwd(), dir)}:`, files);
}

main().catch((err) => {
  console.error("Failed to seed /data:", err);
  process.exit(1);
});
