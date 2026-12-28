import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { apiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, usersRepo } from "@/lib/db/repositories";
import {
  canApproveStaffingRequests,
  canManageEmployee,
  controlsDepartment,
  getRoleRank,
  isGlobalController,
} from "@/lib/rbac";

type Ctx = { params: Promise<{ id: string }> };

const RESUMES_DIR = path.join(process.cwd(), "data", "hr", "resumes");
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET(_req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const target = await usersRepo.findById(id);
  if (!target) return apiError("Employee not found", 404);

  const canViewResume =
    actor.id === target.id ||
    isGlobalController(actor) ||
    canApproveStaffingRequests(actor) ||
    controlsDepartment(actor, target.departmentCode) ||
    (getRoleRank(actor.systemRole) >= getRoleRank("MANAGER") &&
      (actor.departmentCode === target.departmentCode || actor.departmentCode === "IT"));

  if (!canViewResume) {
    return apiError("Forbidden: insufficient permissions to view this resume", 403);
  }

  if (!target.resumePath) {
    return apiError("No PDF resume uploaded for this employee yet", 404);
  }

  const fullPath = path.join(process.cwd(), target.resumePath);
  try {
    const fileBuffer = await fs.readFile(fullPath);
    const downloadName = target.resumeFileName || `${target.employeeId}-resume.pdf`;
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${downloadName.replace(/"/g, "")}"`,
      },
    });
  } catch {
    return apiError("Resume PDF file missing on disk", 404);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const target = await usersRepo.findById(id);
  if (!target) return apiError("Employee not found", 404);

  const canUpload =
    actor.id === target.id ||
    canApproveStaffingRequests(actor) ||
    canManageEmployee(actor, target);

  if (!canUpload) {
    return apiError("Forbidden: only the employee, HR, or an authorized manager can upload this resume", 403);
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return apiError("PDF file is required under field 'file'", 400);
  }

  if (file.size === 0 || file.size > MAX_PDF_BYTES) {
    return apiError("Resume PDF must be between 1 byte and 5 MB", 400);
  }

  const isPdfName = file.name.toLowerCase().endsWith(".pdf");
  const isPdfMime = file.type === "application/pdf" || file.type === "";
  if (!isPdfName && !isPdfMime) {
    return apiError("Only PDF (.pdf) files are accepted for resumes", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  // Verify %PDF- magic header
  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return apiError("Invalid PDF file signature", 400);
  }

  await fs.mkdir(RESUMES_DIR, { recursive: true });
  const safeFileName = `${target.employeeId}-${Date.now()}.pdf`;
  const relativePath = path.join("data", "hr", "resumes", safeFileName);
  await fs.writeFile(path.join(process.cwd(), relativePath), buffer);

  const uploadedAt = new Date().toISOString();
  const updated = await usersRepo.update(target.id, {
    resumeFileName: file.name,
    resumePath: relativePath,
    resumeUploadedAt: uploadedAt,
  });

  await auditRepo.log({
    action: "RESUME_UPLOADED",
    entity: "USER",
    entityId: target.id,
    departmentCode: target.departmentCode,
    metadata: { fileName: file.name, size: file.size },
    userId: actor.id,
    actorName: actor.name,
    actorRole: actor.systemRole,
  });

  return NextResponse.json({
    message: "Resume PDF uploaded successfully",
    resumeFileName: updated?.resumeFileName,
    resumeUploadedAt: updated?.resumeUploadedAt,
  });
}
