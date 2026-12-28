import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  chatRepo,
  getDmRoomId,
  getProjectRoomId,
  projectMembersRepo,
  projectsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { canViewProject } from "@/lib/rbac";

const sendMessageSchema = z.object({
  roomType: z.enum(["PROJECT", "DM"]),
  projectId: z.string().optional().nullable(),
  recipientId: z.string().optional().nullable(),
  body: z.string().trim().min(1).max(4000),
});

export async function GET(req: Request) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");
  const roomType = searchParams.get("roomType");
  const projectId = searchParams.get("projectId");
  const peerId = searchParams.get("peerId");

  const [projects, members, users] = await Promise.all([
    projectsRepo.list(),
    projectMembersRepo.listAll(),
    usersRepo.listActive(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));

  if (mode === "threads") {
    const accessibleProjects = projects
      .filter((p) => {
        const memberIds = members.filter((m) => m.projectId === p.id).map((m) => m.userId);
        return canViewProject(actor, p, memberIds);
      })
      .map((p) => ({
        id: p.id,
        roomId: getProjectRoomId(p.id),
        title: p.title,
        departmentCode: p.departmentCode,
      }));

    const dmMessages = await chatRepo.listDmMessagesForUser(actor.id);
    const peerIds = new Set<string>();
    for (const m of dmMessages) {
      if (m.senderId !== actor.id) peerIds.add(m.senderId);
      if (m.recipientId && m.recipientId !== actor.id) peerIds.add(m.recipientId);
    }

    const dmPeers = users
      .filter((u) => u.id !== actor.id)
      .map((u) => ({
        id: u.id,
        employeeId: u.employeeId,
        name: u.name,
        position: u.position,
        departmentCode: u.departmentCode,
        systemRole: u.systemRole,
        hasHistory: peerIds.has(u.id),
      }));

    return NextResponse.json({
      projects: accessibleProjects,
      peers: dmPeers,
    });
  }

  let roomId = "";
  if (roomType === "PROJECT" && projectId) {
    const project = projects.find((p) => p.id === projectId);
    if (!project) return apiError("Project not found", 404);
    const memberIds = members.filter((m) => m.projectId === project.id).map((m) => m.userId);
    if (!canViewProject(actor, project, memberIds)) {
      return apiError("Forbidden: you do not have access to this project chat", 403);
    }
    roomId = getProjectRoomId(project.id);
  } else if (roomType === "DM" && peerId) {
    const peer = userMap.get(peerId);
    if (!peer) return apiError("Recipient employee not found", 404);
    roomId = getDmRoomId(actor.id, peer.id);
  } else {
    return apiError("Specify roomType=PROJECT&projectId=... or roomType=DM&peerId=...", 400);
  }

  const messages = await chatRepo.listByRoom(roomId);
  const enriched = messages.map((m) => {
    const sender = userMap.get(m.senderId);
    return {
      ...m,
      sender: sender
        ? {
            id: sender.id,
            name: sender.name,
            position: sender.position,
            departmentCode: sender.departmentCode,
            systemRole: sender.systemRole,
          }
        : {
            id: m.senderId,
            name: "Employee",
            position: "",
            departmentCode: "",
            systemRole: "MID",
          },
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = sendMessageSchema.parse(await req.json());

    let roomId = "";
    let projectId: string | null = null;
    let recipientId: string | null = null;

    if (body.roomType === "PROJECT") {
      if (!body.projectId) return apiError("projectId is required for PROJECT chat", 400);
      const project = await projectsRepo.findById(body.projectId);
      if (!project) return apiError("Project not found", 404);
      const members = await projectMembersRepo.listByProject(project.id);
      if (!canViewProject(actor, project, members.map((m) => m.userId))) {
        return apiError("Forbidden: you cannot message in this project room", 403);
      }
      roomId = getProjectRoomId(project.id);
      projectId = project.id;
    } else {
      if (!body.recipientId) return apiError("recipientId is required for DM chat", 400);
      if (body.recipientId === actor.id) return apiError("Cannot DM yourself", 400);
      const peer = await usersRepo.findById(body.recipientId);
      if (!peer) return apiError("Recipient employee not found", 404);
      roomId = getDmRoomId(actor.id, peer.id);
      recipientId = peer.id;
    }

    const msg = await chatRepo.create({
      roomType: body.roomType,
      roomId,
      projectId,
      senderId: actor.id,
      recipientId,
      body: body.body,
    });

    return NextResponse.json(
      {
        ...msg,
        sender: {
          id: actor.id,
          name: actor.name,
          position: actor.position,
          departmentCode: actor.departmentCode,
          systemRole: actor.systemRole,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
