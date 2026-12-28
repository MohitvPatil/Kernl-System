export type ContractType = "B2B_MSA" | "DPA" | "NDA" | "VENDOR_AGREEMENT" | "PARTNERSHIP";
export type ContractStatus = "DRAFT" | "IN_REVIEW" | "SIGNED" | "EXPIRING_SOON" | "EXPIRED";

export interface LegalContractRecord {
  id: string;
  contractNumber: string;
  title: string;
  contractType: ContractType;
  counterparty: string;
  projectId: string | null;
  departmentCode: string;
  contractValue: number;
  effectiveDate: string;
  expiryDate: string;
  status: ContractStatus;
  submittedById: string;
  assignedCounselId: string | null;
  signedById: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ComplianceFramework = "DPDP" | "GDPR" | "SOC2" | "ISO27001" | "IP_TRADEMARK";
export type ComplianceStatus = "COMPLIANT" | "IN_PROGRESS" | "AT_RISK" | "NON_COMPLIANT";

export interface ComplianceItemRecord {
  id: string;
  framework: ComplianceFramework;
  title: string;
  departmentCode: string;
  ownerId: string;
  status: ComplianceStatus;
  dueDate: string;
  lastAuditedAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
