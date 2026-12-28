import type {
  AdminAssetRecord,
  AdminTicketRecord,
  AnnouncementRecord,
  AuditLogRecord,
  ChatMessageRecord,
} from "@/lib/org-types";
import { NOW_ISO, addSeedDays } from "./shared";

export function buildAdminAndSystemSeedData(deptCodes: string[], employeeCount: number): {
  adminAssets: AdminAssetRecord[];
  adminTickets: AdminTicketRecord[];
  announcements: AnnouncementRecord[];
  auditLogs: AuditLogRecord[];
  chatMessages: ChatMessageRecord[];
} {
  const adminAssets: AdminAssetRecord[] = [
    {
      id: "ast-1",
      assetTag: "KERNL-LAP-001",
      name: "MacBook Pro 16\" M3 Pro (36GB / 1TB)",
      category: "LAPTOP",
      serialNumber: "C02ZN123MD6R",
      assignedToId: "usr-it-sr-011",
      departmentCode: "IT",
      status: "ASSIGNED",
      purchaseCost: 245000,
      assignedAt: addSeedDays(-90),
      notes: "Enrolled in corporate MDM with FileVault & CrowdStrike.",
      createdAt: addSeedDays(-100),
      updatedAt: addSeedDays(-90),
    },
    {
      id: "ast-2",
      assetTag: "KERNL-LAP-002",
      name: "MacBook Air 15\" M3 (16GB / 512GB)",
      category: "LAPTOP",
      serialNumber: "C02ZN456MD6R",
      assignedToId: null,
      departmentCode: "ADMIN",
      status: "IN_STOCK",
      purchaseCost: 135000,
      assignedAt: null,
      notes: "Ready at Bangalore HQ IT store for incoming new hires.",
      createdAt: addSeedDays(-20),
      updatedAt: addSeedDays(-5),
    },
    {
      id: "ast-3",
      assetTag: "KERNL-KEY-019",
      name: "YubiKey 5C NFC Hardware Security Key",
      category: "BADGE",
      serialNumber: "YK5C-8849201",
      assignedToId: "usr-cfo-006",
      departmentCode: "FINANCE",
      status: "ASSIGNED",
      purchaseCost: 6500,
      assignedAt: addSeedDays(-60),
      notes: "Required for Oracle Cloud & corporate banking MFA.",
      createdAt: addSeedDays(-65),
      updatedAt: addSeedDays(-60),
    },
  ];

  const adminTickets: AdminTicketRecord[] = [
    {
      id: "tkt-1",
      ticketNumber: "ADM-2026-041",
      title: "Provision GitHub Enterprise & OCI VPN Access for IT Intern",
      category: "IT_ACCESS",
      priority: "HIGH",
      status: "OPEN",
      requesterId: "usr-it-sr-011",
      assignedToId: "usr-adm-sr-037",
      departmentCode: "IT",
      description: "Aarav Singh (EMP-016) needs read-only staging VPN access for smoke tests.",
      resolutionNotes: null,
      resolvedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "tkt-2",
      ticketNumber: "ADM-2026-042",
      title: "Book Mumbai–Bangalore Travel for B2B Client QBR",
      category: "TRAVEL_PROCUREMENT",
      priority: "MEDIUM",
      status: "IN_PROGRESS",
      requesterId: "usr-cto-003",
      assignedToId: "usr-adm-mgr-036",
      departmentCode: "IT",
      description: "Round-trip flights + hotel near Indiranagar for 2-day Apex FinTech QBR.",
      resolutionNotes: null,
      resolvedAt: null,
      createdAt: addSeedDays(-1),
      updatedAt: NOW_ISO,
    },
  ];

  const announcements: AnnouncementRecord[] = [
    {
      id: "ann-1",
      title: "Q2 Townhall & B2B/B2C Product Roadmap Review",
      body: "All 5 departments (IT, HR, Law, Finance, Admin) will join Friday 4:00 PM IST for Q2 ARR milestones, B2C v3 launch readiness, and Oracle Autonomous DB migration updates.",
      departmentCode: "ALL",
      pinned: true,
      authorId: "usr-ceo-002",
      createdAt: NOW_ISO,
    },
    {
      id: "ann-2",
      title: "DPDP & SOC2 Security Hygiene Reminder",
      body: "Please upload updated PDF resumes to your profile and ensure all hardware security keys and vendor contracts are logged in Admin Ops and Law portals.",
      departmentCode: "LAW",
      pinned: false,
      authorId: "usr-clo-005",
      createdAt: addSeedDays(-2),
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: "audit-1",
      action: "ORG_PYRAMID_SEEDED",
      entity: "SYSTEM",
      entityId: "kernl-b2b-b2c",
      departmentCode: "ADMIN",
      metadata: {
        departments: deptCodes,
        employees: employeeCount,
        cxos: 5,
      },
      userId: "usr-admin-001",
      actorName: "Mohit Patil",
      actorRole: "ADMIN",
      createdAt: NOW_ISO,
    },
    {
      id: "audit-2",
      action: "CXO_DEPARTMENTS_ASSIGNED",
      entity: "ORG",
      entityId: "cxo-layer",
      departmentCode: "ADMIN",
      metadata: {
        IT: "CTO (Arjun Mehta)",
        HR: "CHRO (Meera Nair)",
        LAW: "CLO (Nisha Bansal)",
        FINANCE: "CFO (Priya Deshmukh)",
        ADMIN: "CAO (Kabir Malhotra)",
      },
      userId: "usr-ceo-002",
      actorName: "Vikramaditya Rao",
      actorRole: "CEO",
      createdAt: NOW_ISO,
    },
  ];

  const chatMessages: ChatMessageRecord[] = [
    {
      id: "msg-1",
      roomType: "PROJECT",
      roomId: "project:project-1",
      projectId: "project-1",
      senderId: "usr-it-mgr-009",
      recipientId: null,
      body: "Team sync: Oracle schema DDL is validated. Siddharth, please update once tenant middleware is in review.",
      createdAt: NOW_ISO,
    },
    {
      id: "msg-2",
      roomType: "PROJECT",
      roomId: "project:project-1",
      projectId: "project-1",
      senderId: "usr-it-sr-011",
      recipientId: null,
      body: "On it — middleware tests are running locally and Aarav is writing the smoke tests.",
      createdAt: NOW_ISO,
    },
    {
      id: "msg-3",
      roomType: "DM",
      roomId: "dm:usr-hr-sr-019:usr-it-mgr-009",
      projectId: null,
      senderId: "usr-it-mgr-009",
      recipientId: "usr-hr-sr-019",
      body: "Hi Ananya, I submitted a New Hire request (req-1) for a Senior Oracle Cloud Engineer on project-1. Can HR prioritize?",
      createdAt: NOW_ISO,
    },
    {
      id: "msg-4",
      roomType: "DM",
      roomId: "dm:usr-hr-sr-019:usr-it-mgr-009",
      projectId: null,
      senderId: "usr-hr-sr-019",
      recipientId: "usr-it-mgr-009",
      body: "Received Dev! Reviewing req-1 in the HR Portal now — we also have 2 bench IT engineers with teamStatus=null if you need immediate coverage.",
      createdAt: NOW_ISO,
    },
  ];

  return { adminAssets, adminTickets, announcements, auditLogs, chatMessages };
}
