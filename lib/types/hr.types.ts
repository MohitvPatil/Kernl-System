import type { SystemRole } from "./org.types";

export type StaffingRequestType = "NEW_HIRE" | "TRANSFER";
export type StaffingRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export interface StaffingRequestRecord {
  id: string;
  type: StaffingRequestType;
  status: StaffingRequestStatus;
  requestedById: string;
  targetProjectId: string;
  departmentCode: string;
  targetUserId: string | null;
  requestedRole: SystemRole;
  requestedPosition: string;
  skills: string;
  notes: string;
  reviewedById: string | null;
  reviewNotes: string | null;
  fulfilledUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type LeaveType = "ANNUAL" | "SICK" | "CASUAL" | "PARENTAL" | "WFH";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface LeaveRequestRecord {
  id: string;
  employeeId: string;
  userId: string;
  departmentCode: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  reviewedById: string | null;
  reviewNotes: string | null;
  createdAt: string;
  updatedAt: string;
}
