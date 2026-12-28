export const BASE_SEED_DATE = new Date("2026-05-14T09:00:00.000Z");
export const NOW_ISO = BASE_SEED_DATE.toISOString();

export function addSeedDays(days: number): string {
  return new Date(BASE_SEED_DATE.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}
