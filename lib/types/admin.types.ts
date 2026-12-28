import type { Priority } from "./it.types";

export type AssetCategory = "LAPTOP" | "MOBILE" | "SERVER" | "BADGE" | "SOFTWARE_SEAT";
export type AssetStatus = "IN_STOCK" | "ASSIGNED" | "MAINTENANCE" | "RETIRED";

export interface AdminAssetRecord {
  id: string;
  assetTag: string;
  name: string;
  category: AssetCategory;
  serialNumber: string;
  assignedToId: string | null;
  departmentCode: string;
  status: AssetStatus;
  purchaseCost: number;
  assignedAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ServiceTicketCategory =
  | "IT_ACCESS"
  | "HARDWARE"
  | "FACILITIES"
  | "TRAVEL_PROCUREMENT"
  | "OFFBOARDING";
export type ServiceTicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface AdminTicketRecord {
  id: string;
  ticketNumber: string;
  title: string;
  category: ServiceTicketCategory;
  priority: Priority;
  status: ServiceTicketStatus;
  requesterId: string;
  assignedToId: string | null;
  departmentCode: string;
  description: string;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  departmentCode: string;
  pinned: boolean;
  authorId: string;
  createdAt: string;
}

export type ChatRoomType = "PROJECT" | "DM";

export interface ChatMessageRecord {
  id: string;
  roomType: ChatRoomType;
  roomId: string;
  projectId: string | null;
  senderId: string;
  recipientId: string | null;
  body: string;
  createdAt: string;
}
