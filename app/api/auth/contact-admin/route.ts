import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api";
import {
  adminTicketsRepo,
  auditRepo,
  notificationsRepo,
  usersRepo,
} from "@/lib/db/repositories";

const contactAdminSchema = z.object({
  name: z.string().min(2, "Your name is required").max(120),
  email: z.string().email("Valid email address is required"),
  employeeId: z.string().max(40).optional().default(""),
  issueType: z
    .enum(["FORGOT_PASSWORD", "MISSING_CREDENTIALS", "ACCOUNT_LOCKED", "ACCESS_ISSUE"])
    .default("FORGOT_PASSWORD"),
  message: z.string().min(5, "Please describe the login issue").max(1500),
});

const ISSUE_LABELS: Record<string, string> = {
  FORGOT_PASSWORD: "Forgot / Reset Password",
  MISSING_CREDENTIALS: "Missing Corporate Credentials",
  ACCOUNT_LOCKED: "Account Temporarily Locked (429)",
  ACCESS_ISSUE: "Department / Role Access Issue",
};

export async function POST(req: Request) {
  try {
    const body = contactAdminSchema.parse(await req.json());
    const cleanEmail = body.email.trim().toLowerCase();

    // Prevent spam: limit 5 help requests per email within 15 minutes
    const cutoffIso = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const recentAudits = await auditRepo.list(100);
    const recentFromEmail = recentAudits.filter(
      (a) =>
        a.action === "LOGIN_SUPPORT_REQUESTED" &&
        a.createdAt >= cutoffIso &&
        (a.metadata as { email?: string } | null)?.email === cleanEmail
    );
    if (recentFromEmail.length >= 5) {
      return NextResponse.json(
        { message: "Multiple support requests already submitted. Please wait for System Admin." },
        { status: 429 }
      );
    }

    const [matchedUser, existingTickets, allUsers] = await Promise.all([
      usersRepo.findByEmail(cleanEmail),
      adminTicketsRepo.list(),
      usersRepo.listActive(),
    ]);

    const ticketNumber = `ADM-2026-${String(existingTickets.length + 43).padStart(3, "0")}`;
    const issueLabel = ISSUE_LABELS[body.issueType] ?? body.issueType;
    const priority =
      body.issueType === "ACCOUNT_LOCKED" || body.issueType === "FORGOT_PASSWORD"
        ? "HIGH"
        : "MEDIUM";

    const descriptionParts = [
      `Requester: ${body.name.trim()} (${cleanEmail})`,
      body.employeeId.trim() ? `Employee ID: ${body.employeeId.trim()}` : null,
      `Issue: ${issueLabel}`,
      `Details: ${body.message.trim()}`,
    ].filter(Boolean);

    const createdTicket = await adminTicketsRepo.create({
      ticketNumber,
      title: `Login Support [${issueLabel}]: ${body.name.trim()} (${cleanEmail})`,
      category: "IT_ACCESS",
      priority,
      status: "OPEN",
      requesterId: matchedUser?.id ?? "public-login-help",
      assignedToId: null,
      departmentCode: matchedUser?.departmentCode ?? "ADMIN",
      description: descriptionParts.join(" | "),
      resolutionNotes: null,
      resolvedAt: null,
    });

    // Notify System Admins & Admin CAO in-app (no SMTP required)
    const admins = allUsers.filter(
      (u) => u.systemRole === "ADMIN" || (u.systemRole === "CXO" && u.departmentCode === "ADMIN")
    );
    const now = new Date().toISOString();
    await Promise.all(
      admins.map((adm) =>
        notificationsRepo.create({
          userId: adm.id,
          category: "SYSTEM",
          title: `Login Help Request ${createdTicket.ticketNumber}`,
          message: `${body.name.trim()} (${cleanEmail}) reported: ${issueLabel}.`,
          linkUrl: "/admin-ops",
          read: false,
          createdAt: now,
        })
      )
    );

    await auditRepo.log({
      action: "LOGIN_SUPPORT_REQUESTED",
      entity: "TICKET",
      entityId: createdTicket.id,
      departmentCode: "ADMIN",
      metadata: {
        ticketNumber: createdTicket.ticketNumber,
        email: cleanEmail,
        issueType: body.issueType,
      },
      userId: matchedUser?.id ?? null,
      actorName: body.name.trim(),
      actorRole: matchedUser?.systemRole ?? null,
    });

    return NextResponse.json(
      {
        submitted: true,
        ticketNumber: createdTicket.ticketNumber,
        message: "Your request has been sent to System Admin inside Kernl.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
