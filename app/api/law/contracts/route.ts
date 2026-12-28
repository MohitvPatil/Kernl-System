import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  legalContractsRepo,
  projectsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canManageLegalAndCompliance,
  canViewFullFinanceLedger,
  controlsDepartment,
  getRoleRank,
  isGlobalController,
} from "@/lib/rbac";

const createContractSchema = z.object({
  contractNumber: z.string().min(3).max(64),
  title: z.string().min(3).max(240),
  contractType: z.enum(["B2B_MSA", "DPA", "NDA", "VENDOR_AGREEMENT", "PARTNERSHIP"]),
  counterparty: z.string().min(2).max(200),
  projectId: z.string().optional().nullable(),
  departmentCode: z.string().min(2).max(32).default("LAW"),
  contractValue: z.number().min(0).default(0),
  effectiveDate: z.string().min(4),
  expiryDate: z.string().min(4),
  notes: z.string().max(2000).optional().default(""),
});

const patchContractSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["DRAFT", "IN_REVIEW", "SIGNED", "EXPIRING_SOON", "EXPIRED"]),
  assignedCounselId: z.string().optional().nullable(),
  notes: z.string().max(2000).optional(),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isLaw = canManageLegalAndCompliance(actor);
  const isFin = canViewFullFinanceLedger(actor);
  const isLead = getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");

  if (!isLaw && !isFin && !isLead) {
    return apiError("Forbidden: contracts are restricted to Law, Finance, and Management", 403);
  }

  const [contracts, users, projects] = await Promise.all([
    legalContractsRepo.list(),
    usersRepo.listAll(),
    projectsRepo.list(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const visible = contracts.filter((c) => {
    if (isGlobalController(actor) || isLaw || isFin) return true;
    return (
      controlsDepartment(actor, c.departmentCode) ||
      c.departmentCode === actor.departmentCode ||
      c.submittedById === actor.id
    );
  });

  return NextResponse.json(
    visible.map((c) => ({
      ...c,
      projectTitle: c.projectId ? projectMap.get(c.projectId)?.title ?? c.projectId : null,
      submittedBy: userMap.get(c.submittedById)?.name ?? "Staff",
      assignedCounsel: c.assignedCounselId ? userMap.get(c.assignedCounselId)?.name ?? null : null,
      signedBy: c.signedById ? userMap.get(c.signedById)?.name ?? null : null,
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (
      !canManageLegalAndCompliance(actor) &&
      getRoleRank(actor.systemRole) < getRoleRank("MANAGER") &&
      !(actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))
    ) {
      return apiError("Forbidden: only Management, HR Senior+, or Law can submit contracts", 403);
    }

    const body = createContractSchema.parse(await req.json());
    const created = await legalContractsRepo.create({
      contractNumber: body.contractNumber.toUpperCase(),
      title: body.title,
      contractType: body.contractType,
      counterparty: body.counterparty,
      projectId: body.projectId ?? null,
      departmentCode: body.departmentCode.toUpperCase(),
      contractValue: body.contractValue,
      effectiveDate: body.effectiveDate,
      expiryDate: body.expiryDate,
      status: "IN_REVIEW",
      submittedById: actor.id,
      assignedCounselId: null,
      signedById: null,
      notes: body.notes,
    });

    await auditRepo.log({
      action: "LEGAL_CONTRACT_SUBMITTED",
      entity: "CONTRACT",
      entityId: created.id,
      departmentCode: "LAW",
      metadata: { contractNumber: created.contractNumber, type: created.contractType },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageLegalAndCompliance(actor)) {
      return apiError("Forbidden: only Law Senior+, CLO, CEO, or System Admin can approve/sign contracts", 403);
    }

    const body = patchContractSchema.parse(await req.json());
    const existing = await legalContractsRepo.findById(body.id);
    if (!existing) return apiError("Contract not found", 404);

    const updated = await legalContractsRepo.update(body.id, {
      status: body.status,
      ...(body.assignedCounselId !== undefined ? { assignedCounselId: body.assignedCounselId } : {}),
      ...(body.status === "SIGNED" ? { signedById: actor.id } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    });

    await auditRepo.log({
      action: `LEGAL_CONTRACT_${body.status}`,
      entity: "CONTRACT",
      entityId: body.id,
      departmentCode: "LAW",
      metadata: { contractNumber: existing.contractNumber, status: body.status },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
