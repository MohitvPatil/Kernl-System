import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  adminTicketsRepo,
  approvalRequestsRepo,
  attendanceRepo,
  auditRepo,
  grievancesRepo,
  holidaysRepo,
  hrLeavesRepo,
  payrollRunsRepo,
  policiesRepo,
  travelRequestsRepo,
  usersRepo,
} from "@/lib/db/repositories";

const portalActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CHECK_IN"),
    status: z.enum(["PRESENT", "WFH"]).default("PRESENT"),
    notes: z.string().max(300).optional().default(""),
  }),
  z.object({
    action: z.literal("CHECK_OUT"),
  }),
  z.object({
    action: z.literal("SUBMIT_GRIEVANCE"),
    category: z.enum(["WORKPLACE", "HARASSMENT", "PAYROLL", "POLICY", "OTHER"]).default("WORKPLACE"),
    subject: z.string().min(3).max(200),
    description: z.string().min(5).max(2000),
  }),
  z.object({
    action: z.literal("SUBMIT_TRAVEL"),
    destination: z.string().min(2).max(160),
    purpose: z.string().min(3).max(500),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    estimatedCostInr: z.number().nonnegative(),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [
    allUsers,
    attendance,
    leaves,
    holidays,
    policies,
    tickets,
    grievances,
    travels,
    approvals,
    payrollRuns,
  ] = await Promise.all([
    usersRepo.listAll(),
    attendanceRepo.list(),
    hrLeavesRepo.list(),
    holidaysRepo.list(),
    policiesRepo.list(),
    adminTicketsRepo.list(),
    grievancesRepo.list(),
    travelRequestsRepo.list(),
    approvalRequestsRepo.list(),
    payrollRunsRepo.list(),
  ]);

  const fullActor = allUsers.find((u) => u.id === actor.id);
  const manager = fullActor?.reportsToId
    ? allUsers.find((u) => u.id === fullActor.reportsToId) ?? null
    : null;

  // Strictly personal records only
  const myAttendance = attendance.filter((a) => a.userId === actor.id);
  const myLeaves = leaves.filter((l) => l.userId === actor.id);
  const myTickets = tickets.filter((t) => t.requesterId === actor.id);
  const myGrievances = grievances.filter((g) => g.userId === actor.id);
  const myTravels = travels.filter((t) => t.userId === actor.id);
  const myApprovals = approvals.filter((a) => a.requestedById === actor.id);

  const payslips = payrollRuns.flatMap((run) =>
    run.entries
      .filter((e) => e.userId === actor.id)
      .map((e) => ({
        runId: run.id,
        month: run.month,
        status: run.status,
        annualSalaryNum: e.annualSalaryNum,
        monthlyGross: e.monthlyGross,
        estimatedTaxTds: Math.round(e.monthlyGross * 0.1),
        netPayable: e.monthlyGross - Math.round(e.monthlyGross * 0.1),
      }))
  );

  return NextResponse.json({
    profile: {
      id: actor.id,
      employeeId: actor.employeeId,
      name: actor.name,
      email: actor.email,
      departmentCode: actor.departmentCode,
      position: actor.position,
      systemRole: actor.systemRole,
      joinedDate: fullActor?.joinedDate ?? "",
      availability: actor.availability,
      teamStatus: fullActor?.teamStatus ?? null,
      currentTeamPosition: fullActor?.currentTeamPosition ?? null,
      salary: fullActor?.salary ?? "₹0",
      reportsTo: manager ? { name: manager.name, email: manager.email, position: manager.position } : null,
    },
    attendance: myAttendance,
    leaves: myLeaves,
    holidays,
    policies: policies.filter((p) => p.published),
    tickets: myTickets,
    grievances: myGrievances,
    travels: myTravels,
    approvals: myApprovals,
    payslips,
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = portalActionSchema.parse(await req.json());
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const timeStr = now.slice(11, 16);

    if (body.action === "CHECK_IN") {
      const existing = (await attendanceRepo.list()).find(
        (a) => a.userId === actor.id && a.date === today
      );
      if (existing) {
        return apiError("Attendance already checked in today", 409);
      }
      const created = await attendanceRepo.create({
        userId: actor.id,
        departmentCode: actor.departmentCode,
        date: today,
        checkInTime: timeStr,
        checkOutTime: null,
        status: body.status,
        notes: body.notes,
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "CHECK_OUT") {
      const existing = (await attendanceRepo.list()).find(
        (a) => a.userId === actor.id && a.date === today
      );
      if (!existing) {
        return apiError("No active check-in found for today", 404);
      }
      const updated = await attendanceRepo.update(existing.id, {
        checkOutTime: timeStr,
        updatedAt: now,
      });
      return NextResponse.json(updated);
    }

    if (body.action === "SUBMIT_GRIEVANCE") {
      const existing = await grievancesRepo.list();
      const created = await grievancesRepo.create({
        ticketNumber: `GRV-2026-${String(existing.length + 12).padStart(3, "0")}`,
        userId: actor.id,
        departmentCode: actor.departmentCode,
        category: body.category,
        subject: body.subject,
        description: body.description,
        status: "OPEN",
        assignedHrId: null,
        resolutionNotes: null,
        createdAt: now,
        updatedAt: now,
      });
      await auditRepo.log({
        action: "GRIEVANCE_SUBMITTED",
        entity: "GRIEVANCE",
        entityId: created.id,
        departmentCode: "HR",
        metadata: { ticketNumber: created.ticketNumber, category: created.category },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });
      return NextResponse.json(created, { status: 201 });
    }

    const createdTravel = await travelRequestsRepo.create({
      userId: actor.id,
      departmentCode: actor.departmentCode,
      destination: body.destination,
      purpose: body.purpose,
      startDate: body.startDate,
      endDate: body.endDate,
      estimatedCostInr: body.estimatedCostInr,
      status: "PENDING",
      approvedById: null,
      createdAt: now,
      updatedAt: now,
    });
    return NextResponse.json(createdTravel, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
