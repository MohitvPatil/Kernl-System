import { NextResponse } from "next/server";
import { departmentsRepo, settingsRepo, usersRepo } from "@/lib/db/repositories";
import { isOracleConfigured } from "@/lib/db/oracle-adapter";

export const runtime = "nodejs";

export async function GET() {
  const [settings, departments, users] = await Promise.all([
    settingsRepo.get(),
    departmentsRepo.list(),
    usersRepo.listActive(),
  ]);

  return NextResponse.json({
    app: "Kernl System",
    company: settings.companyName,
    status: "ok",
    dataSource: isOracleConfigured() ? "oracle-free-tier" : "/data/*.json",
    oracleMigrationReady: true,
    departmentsCount: departments.length,
    activeEmployeesCount: users.length,
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
}
