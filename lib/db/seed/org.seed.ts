import type {
  DepartmentRecord,
  OrgSettingsRecord,
  SystemRole,
  TeamRecord,
  UserManagedDepartmentRow,
  UserRow,
} from "@/lib/org-types";
import { NOW_ISO } from "./shared";

interface RawSeedEmployee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  systemRole: SystemRole;
  departmentCode: string;
  managedDepartments: string[];
  position: string;
  availability: string;
  phone: string;
  address: string;
  salary: string;
  joinedDate: string;
  reportsToId: string | null;
  usesAdminPassword?: boolean;
}

export function buildOrgSeedData(
  defaultPasswordHash: string,
  adminPasswordHash: string
): {
  departments: DepartmentRecord[];
  teams: TeamRecord[];
  rawEmployees: Array<UserRow & { managedDepartments: string[] }>;
  managedDepartmentsRows: UserManagedDepartmentRow[];
  settings: OrgSettingsRecord[];
} {
  const departments: DepartmentRecord[] = [
    {
      code: "EXEC",
      name: "Executive Management",
      description:
        "Chairman, CEO, and C-Suite strategic oversight, enterprise risk, and company-wide approvals.",
      cxoTitle: "Chairman & Chief Executive Officer (CEO)",
      headUserId: "usr-ceo-002",
      costCenter: "CC-000",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "IT",
      name: "Information Technology (B2B & B2C)",
      description:
        "B2B enterprise SaaS platforms, B2C consumer web/mobile apps, cloud DevOps, QA, and cybersecurity.",
      cxoTitle: "Chief Technology Officer (CTO)",
      headUserId: "usr-mohit-it-041",
      costCenter: "CC-100",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "HR",
      name: "Human Resources",
      description:
        "Talent acquisition for B2B/B2C tech teams, people operations, onboarding, compensation, and culture.",
      cxoTitle: "Chief Human Resources Officer (CHRO)",
      headUserId: "usr-mohit-hr-042",
      costCenter: "CC-200",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "LAW",
      name: "Law & Compliance",
      description:
        "B2B enterprise MSA/SLA contracts, B2C consumer privacy (DPDP/GDPR), IP protection, and regulatory audits.",
      cxoTitle: "Chief Legal Officer (CLO)",
      headUserId: "usr-mohit-law-043",
      costCenter: "CC-300",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "FINANCE",
      name: "Finance & Accounting",
      description:
        "B2B enterprise invoicing & ARR, B2C payment gateway reconciliation, payroll, FP&A, and cloud FinOps.",
      cxoTitle: "Chief Financial Officer (CFO)",
      headUserId: "usr-mohit-fin-044",
      costCenter: "CC-400",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "ADMIN",
      name: "Corporate Administration & Facilities",
      description:
        "Executive office, corporate governance, workplace facilities, visitor desk, and internal MDM assets.",
      cxoTitle: "Chief Administrative Officer (CAO)",
      headUserId: "usr-admin-001",
      costCenter: "CC-500",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "OPERATIONS",
      name: "Operations & Project Management",
      description:
        "PMO governance, sprint velocity, timesheets, resource allocation, milestones, and client deliverables.",
      cxoTitle: "Chief Operating Officer (COO)",
      headUserId: "usr-coo-102",
      costCenter: "CC-600",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "SALES",
      name: "Sales & Marketing",
      description:
        "B2B CRM, qualified leads, proposals & quotes, client retention, and revenue growth campaigns.",
      cxoTitle: "Chief Marketing Officer (CMO)",
      headUserId: "usr-cmo-104",
      costCenter: "CC-700",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "PROCUREMENT",
      name: "Procurement & Vendor Management",
      description:
        "Vendor onboarding, quotation comparison, purchase requests, purchase orders, and goods receipt.",
      cxoTitle: "Head of Procurement",
      headUserId: "usr-proc-head-105",
      costCenter: "CC-800",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "QA",
      name: "Quality Assurance",
      description:
        "Test cases, regression automation, defect management, release readiness, and SLA quality gating.",
      cxoTitle: "Head of Quality Assurance",
      headUserId: "usr-qa-head-106",
      costCenter: "CC-900",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "SECURITY",
      name: "Information Security",
      description:
        "SOC monitoring, security incidents, CVE remediation, quarterly access reviews, and DLP governance.",
      cxoTitle: "Chief Information Security Officer (CISO)",
      headUserId: "usr-ciso-103",
      costCenter: "CC-950",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "SUPPORT",
      name: "Customer Support",
      description:
        "B2B & B2C customer ticket resolution, SLA tracking, escalation management, and CSAT analytics.",
      cxoTitle: "Head of Customer Support",
      headUserId: "usr-sup-head-107",
      costCenter: "CC-990",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  // Core 44 named employees (including Mohit Patil across all 5 department credentials)
  const coreRoster: RawSeedEmployee[] = [
    // Apex & Mohit Admin
    { id: "usr-admin-001", employeeId: "EMP-001", name: "Mohit Patil", email: "mohit@kernl.admin", systemRole: "ADMIN", departmentCode: "ADMIN", managedDepartments: ["*"], position: "Principal System Administrator (Super Admin)", availability: "Available", phone: "+91 98200 10001", address: "Bandra West, Mumbai, Maharashtra", salary: "₹36,00,000", joinedDate: "2021-04-01", reportsToId: null, usesAdminPassword: true },
    { id: "usr-ceo-002", employeeId: "EMP-002", name: "Vikramaditya Rao", email: "vikramaditya@kernl.admin", systemRole: "CEO", departmentCode: "ADMIN", managedDepartments: ["*"], position: "Chief Executive Officer (B2B & B2C)", availability: "Executive Review", phone: "+91 98200 10002", address: "Malabar Hill, Mumbai, Maharashtra", salary: "₹90,00,000", joinedDate: "2021-04-01", reportsToId: null },

    // Department CXOs
    { id: "usr-cto-003", employeeId: "EMP-003", name: "Arjun Mehta", email: "arjun@kernl.it", systemRole: "CXO", departmentCode: "IT", managedDepartments: ["IT"], position: "Chief Technology Officer (CTO)", availability: "Available", phone: "+91 98200 10003", address: "Indiranagar, Bangalore, Karnataka", salary: "₹65,00,000", joinedDate: "2021-06-15", reportsToId: "usr-ceo-002" },
    { id: "usr-chro-004", employeeId: "EMP-004", name: "Meera Nair", email: "meera@kernl.hr", systemRole: "CXO", departmentCode: "HR", managedDepartments: ["HR"], position: "Chief Human Resources Officer (CHRO)", availability: "Available", phone: "+91 98200 10004", address: "Koramangala, Bangalore, Karnataka", salary: "₹54,00,000", joinedDate: "2021-07-01", reportsToId: "usr-ceo-002" },
    { id: "usr-clo-005", employeeId: "EMP-005", name: "Nisha Bansal", email: "nisha@kernl.law", systemRole: "CXO", departmentCode: "LAW", managedDepartments: ["LAW"], position: "Chief Legal Officer (CLO)", availability: "Available", phone: "+91 98200 10005", address: "Vasant Vihar, New Delhi", salary: "₹56,00,000", joinedDate: "2021-08-10", reportsToId: "usr-ceo-002" },
    { id: "usr-cfo-006", employeeId: "EMP-006", name: "Priya Deshmukh", email: "priya@kernl.finance", systemRole: "CXO", departmentCode: "FINANCE", managedDepartments: ["FINANCE"], position: "Chief Financial Officer (CFO)", availability: "Board Prep", phone: "+91 98200 10006", address: "Powai, Mumbai, Maharashtra", salary: "₹60,00,000", joinedDate: "2021-09-01", reportsToId: "usr-ceo-002" },
    { id: "usr-cao-007", employeeId: "EMP-007", name: "Kabir Malhotra", email: "kabir@kernl.admin", systemRole: "CXO", departmentCode: "ADMIN", managedDepartments: ["ADMIN"], position: "Chief Administrative Officer (CAO)", availability: "Available", phone: "+91 98200 10007", address: "HSR Layout, Bangalore, Karnataka", salary: "₹52,00,000", joinedDate: "2021-10-05", reportsToId: "usr-ceo-002" },

    // IT Leads & Pyramid (CEO -> CXO -> Senior Manager -> Manager -> SDE-1/2/3 / MERN / Software Dev / QA / Intern)
    { id: "usr-it-dir-008", employeeId: "EMP-008", name: "Neha Kapoor", email: "neha@kernl.it", systemRole: "SENIOR_MANAGER", departmentCode: "IT", managedDepartments: [], position: "Senior Engineering Manager (B2B & B2C)", availability: "Focused", phone: "+91 98200 20001", address: "Whitefield, Bangalore, Karnataka", salary: "₹42,00,000", joinedDate: "2022-02-01", reportsToId: "usr-cto-003" },
    { id: "usr-it-mgr-009", employeeId: "EMP-009", name: "Dev Patel", email: "dev@kernl.it", systemRole: "MANAGER", departmentCode: "IT", managedDepartments: [], position: "Engineering Manager (B2B Cloud & Oracle DBA)", availability: "On-call", phone: "+91 98200 20002", address: "SG Highway, Ahmedabad, Gujarat", salary: "₹30,00,000", joinedDate: "2022-04-12", reportsToId: "usr-it-dir-008" },
    { id: "usr-it-mgr-010", employeeId: "EMP-010", name: "Rohan Verma", email: "rohan@kernl.it", systemRole: "MANAGER", departmentCode: "IT", managedDepartments: [], position: "Engineering Manager (B2C Consumer Apps)", availability: "In sprint", phone: "+91 98200 20003", address: "Koramangala, Bangalore, Karnataka", salary: "₹28,50,000", joinedDate: "2022-05-18", reportsToId: "usr-it-dir-008" },
    { id: "usr-it-sr-011", employeeId: "EMP-011", name: "Siddharth Iyer", email: "siddharth@kernl.it", systemRole: "SENIOR", departmentCode: "IT", managedDepartments: [], position: "SDE-3 (B2B Platform Architect)", availability: "In sprint", phone: "+91 98200 20004", address: "Adyar, Chennai, Tamil Nadu", salary: "₹24,00,000", joinedDate: "2022-09-10", reportsToId: "usr-it-mgr-009" },
    { id: "usr-it-sr-012", employeeId: "EMP-012", name: "Vikram Joshi", email: "vikram@kernl.it", systemRole: "SENIOR", departmentCode: "IT", managedDepartments: [], position: "SDE-3 (DevSecOps & B2C Lead)", availability: "Focused", phone: "+91 98200 20005", address: "Cyber City, Gurgaon, Haryana", salary: "₹23,50,000", joinedDate: "2022-11-01", reportsToId: "usr-it-mgr-010" },
    { id: "usr-it-mid-013", employeeId: "EMP-013", name: "Aditya Kulkarni", email: "aditya@kernl.it", systemRole: "MID", departmentCode: "IT", managedDepartments: [], position: "SDE-2 (MERN Stack Developer)", availability: "In sprint", phone: "+91 98200 20006", address: "Kothrud, Pune, Maharashtra", salary: "₹15,00,000", joinedDate: "2023-06-05", reportsToId: "usr-it-sr-011" },
    { id: "usr-it-mid-014", employeeId: "EMP-014", name: "Sara Khan", email: "sara@kernl.it", systemRole: "MID", departmentCode: "IT", managedDepartments: [], position: "QA Engineer (Automation & B2C)", availability: "Reviewing", phone: "+91 98200 20007", address: "Saket, New Delhi", salary: "₹14,00,000", joinedDate: "2023-08-14", reportsToId: "usr-it-sr-012" },
    { id: "usr-it-jr-015", employeeId: "EMP-015", name: "Ishaan Verma", email: "ishaan@kernl.it", systemRole: "JUNIOR", departmentCode: "IT", managedDepartments: [], position: "SDE-1 (Software Developer)", availability: "In sprint", phone: "+91 98200 20008", address: "Salt Lake, Kolkata, West Bengal", salary: "₹8,50,000", joinedDate: "2024-07-15", reportsToId: "usr-it-sr-012" },
    { id: "usr-it-int-016", employeeId: "EMP-016", name: "Aarav Singh", email: "aarav@kernl.it", systemRole: "INTERN", departmentCode: "IT", managedDepartments: [], position: "SDE Intern (Full-Stack)", availability: "Onboarding", phone: "+91 98200 20009", address: "Viman Nagar, Pune, Maharashtra", salary: "₹3,60,000", joinedDate: "2026-01-12", reportsToId: "usr-it-sr-011" },

    // HR Pyramid
    { id: "usr-hr-dir-017", employeeId: "EMP-017", name: "Shruti Menon", email: "shruti@kernl.hr", systemRole: "DIRECTOR", departmentCode: "HR", managedDepartments: [], position: "Director of People Operations", availability: "Available", phone: "+91 98200 30001", address: "Jayanagar, Bangalore, Karnataka", salary: "₹34,00,000", joinedDate: "2022-03-01", reportsToId: "usr-chro-004" },
    { id: "usr-hr-mgr-018", employeeId: "EMP-018", name: "Raghavendra Rao", email: "raghavendra@kernl.hr", systemRole: "MANAGER", departmentCode: "HR", managedDepartments: [], position: "Tech Talent Acquisition Manager", availability: "Interviewing", phone: "+91 98200 30002", address: "Banjara Hills, Hyderabad, Telangana", salary: "₹22,00,000", joinedDate: "2022-09-12", reportsToId: "usr-hr-dir-017" },
    { id: "usr-hr-sr-019", employeeId: "EMP-019", name: "Ananya Sharma", email: "ananya@kernl.hr", systemRole: "SENIOR", departmentCode: "HR", managedDepartments: [], position: "Senior HR Business Partner", availability: "Available", phone: "+91 98200 30003", address: "Gachibowli, Hyderabad, Telangana", salary: "₹18,50,000", joinedDate: "2023-01-12", reportsToId: "usr-hr-mgr-018" },
    { id: "usr-hr-mid-020", employeeId: "EMP-020", name: "Pooja Iyer", email: "pooja@kernl.hr", systemRole: "MID", departmentCode: "HR", managedDepartments: [], position: "HR Operations & Payroll Specialist", availability: "Available", phone: "+91 98200 30004", address: "Anna Nagar, Chennai, Tamil Nadu", salary: "₹12,00,000", joinedDate: "2023-10-04", reportsToId: "usr-hr-sr-019" },
    { id: "usr-hr-jr-021", employeeId: "EMP-021", name: "Tanvi Gupta", email: "tanvi@kernl.hr", systemRole: "JUNIOR", departmentCode: "HR", managedDepartments: [], position: "Junior HR Coordinator", availability: "Available", phone: "+91 98200 30005", address: "Noida Sector 62, Uttar Pradesh", salary: "₹7,50,000", joinedDate: "2024-06-03", reportsToId: "usr-hr-sr-019" },
    { id: "usr-hr-int-022", employeeId: "EMP-022", name: "Riya Chatterjee", email: "riya@kernl.hr", systemRole: "INTERN", departmentCode: "HR", managedDepartments: [], position: "HR Operations Intern", availability: "Onboarding", phone: "+91 98200 30006", address: "Park Street, Kolkata, West Bengal", salary: "₹3,00,000", joinedDate: "2026-02-02", reportsToId: "usr-hr-sr-019" },

    // Law Pyramid
    { id: "usr-law-dir-023", employeeId: "EMP-023", name: "Siddharth Sengupta", email: "siddharth@kernl.law", systemRole: "DIRECTOR", departmentCode: "LAW", managedDepartments: [], position: "Director of Corporate Law & Governance", availability: "Available", phone: "+91 98200 40001", address: "Hauz Khas, New Delhi", salary: "₹36,00,000", joinedDate: "2022-04-04", reportsToId: "usr-clo-005" },
    { id: "usr-law-mgr-024", employeeId: "EMP-024", name: "Madhuri Kulkarni", email: "madhuri@kernl.law", systemRole: "MANAGER", departmentCode: "LAW", managedDepartments: [], position: "B2B Enterprise Contracts Manager", availability: "Contract Review", phone: "+91 98200 40002", address: "Shivajinagar, Pune, Maharashtra", salary: "₹24,00,000", joinedDate: "2022-11-15", reportsToId: "usr-law-dir-023" },
    { id: "usr-law-sr-025", employeeId: "EMP-025", name: "Varun Krishnan", email: "varun@kernl.law", systemRole: "SENIOR", departmentCode: "LAW", managedDepartments: [], position: "Senior B2C Privacy & DPDP Counsel", availability: "Focused", phone: "+91 98200 40003", address: "Mylapore, Chennai, Tamil Nadu", salary: "₹19,50,000", joinedDate: "2023-03-20", reportsToId: "usr-law-mgr-024" },
    { id: "usr-law-mid-026", employeeId: "EMP-026", name: "Aditi Joshi", email: "aditi@kernl.law", systemRole: "MID", departmentCode: "LAW", managedDepartments: [], position: "Corporate Legal & IP Associate", availability: "Available", phone: "+91 98200 40004", address: "Deccan Gymkhana, Pune, Maharashtra", salary: "₹13,50,000", joinedDate: "2024-01-10", reportsToId: "usr-law-sr-025" },
    { id: "usr-law-jr-027", employeeId: "EMP-027", name: "Kunal Shah", email: "kunal@kernl.law", systemRole: "JUNIOR", departmentCode: "LAW", managedDepartments: [], position: "Junior Paralegal", availability: "Available", phone: "+91 98200 40005", address: "Navrangpura, Ahmedabad, Gujarat", salary: "₹7,80,000", joinedDate: "2024-08-19", reportsToId: "usr-law-sr-025" },
    { id: "usr-law-int-028", employeeId: "EMP-028", name: "Sneha Roy", email: "sneha@kernl.law", systemRole: "INTERN", departmentCode: "LAW", managedDepartments: [], position: "Legal & Compliance Intern", availability: "Onboarding", phone: "+91 98200 40006", address: "Salt Lake, Kolkata, West Bengal", salary: "₹3,20,000", joinedDate: "2026-02-09", reportsToId: "usr-law-sr-025" },

    // Finance Pyramid
    { id: "usr-fin-dir-029", employeeId: "EMP-029", name: "Rajeshwari Iyer", email: "rajeshwari@kernl.finance", systemRole: "DIRECTOR", departmentCode: "FINANCE", managedDepartments: [], position: "VP of Finance & Corporate Controller", availability: "Available", phone: "+91 98200 50001", address: "Worli, Mumbai, Maharashtra", salary: "₹38,00,000", joinedDate: "2022-03-14", reportsToId: "usr-cfo-006" },
    { id: "usr-fin-mgr-030", employeeId: "EMP-030", name: "Manish Agarwal", email: "manish@kernl.finance", systemRole: "MANAGER", departmentCode: "FINANCE", managedDepartments: [], position: "B2B Revenue & B2C Payments Manager", availability: "Month-End Close", phone: "+91 98200 50002", address: "Malviya Nagar, Jaipur, Rajasthan", salary: "₹25,00,000", joinedDate: "2022-08-08", reportsToId: "usr-fin-dir-029" },
    { id: "usr-fin-sr-031", employeeId: "EMP-031", name: "Kavya Menon", email: "kavya@kernl.finance", systemRole: "SENIOR", departmentCode: "FINANCE", managedDepartments: [], position: "Senior Financial & FP&A Analyst", availability: "Available", phone: "+91 98200 50003", address: "Andheri West, Mumbai, Maharashtra", salary: "₹20,00,000", joinedDate: "2023-04-18", reportsToId: "usr-fin-mgr-030" },
    { id: "usr-fin-mid-032", employeeId: "EMP-032", name: "Nikhil Saxena", email: "nikhil@kernl.finance", systemRole: "MID", departmentCode: "FINANCE", managedDepartments: [], position: "Corporate Tax & GST Accountant", availability: "Available", phone: "+91 98200 50004", address: "Gomti Nagar, Lucknow, Uttar Pradesh", salary: "₹13,00,000", joinedDate: "2023-11-20", reportsToId: "usr-fin-sr-031" },
    { id: "usr-fin-jr-033", employeeId: "EMP-033", name: "Diya Nair", email: "diya@kernl.finance", systemRole: "JUNIOR", departmentCode: "FINANCE", managedDepartments: [], position: "Junior Accountant", availability: "Available", phone: "+91 98200 50005", address: "Edappally, Kochi, Kerala", salary: "₹7,20,000", joinedDate: "2024-09-02", reportsToId: "usr-fin-sr-031" },
    { id: "usr-fin-int-034", employeeId: "EMP-034", name: "Pranav Bhat", email: "pranav@kernl.finance", systemRole: "INTERN", departmentCode: "FINANCE", managedDepartments: [], position: "Finance & Audit Intern", availability: "Onboarding", phone: "+91 98200 50006", address: "Malleshwaram, Bangalore, Karnataka", salary: "₹3,00,000", joinedDate: "2026-01-19", reportsToId: "usr-fin-sr-031" },

    // Admin Pyramid
    { id: "usr-adm-dir-035", employeeId: "EMP-035", name: "Sandeep Khurana", email: "sandeep@kernl.admin", systemRole: "DIRECTOR", departmentCode: "ADMIN", managedDepartments: [], position: "Director of Corporate Administration", availability: "Available", phone: "+91 98200 60001", address: "DLF Phase 4, Gurgaon, Haryana", salary: "₹32,00,000", joinedDate: "2022-05-02", reportsToId: "usr-cao-007" },
    { id: "usr-adm-mgr-036", employeeId: "EMP-036", name: "Karan Kapoor", email: "karan@kernl.admin", systemRole: "MANAGER", departmentCode: "ADMIN", managedDepartments: [], position: "Facilities & Vendor Procurement Manager", availability: "Available", phone: "+91 98200 60002", address: "Jubilee Hills, Hyderabad, Telangana", salary: "₹21,00,000", joinedDate: "2023-02-15", reportsToId: "usr-adm-dir-035" },
    { id: "usr-adm-sr-037", employeeId: "EMP-037", name: "Meenakshi Sundaram", email: "meenakshi@kernl.admin", systemRole: "SENIOR", departmentCode: "ADMIN", managedDepartments: [], position: "Senior Workplace & IT Assets Lead", availability: "Available", phone: "+91 98200 60003", address: "Velachery, Chennai, Tamil Nadu", salary: "₹16,50,000", joinedDate: "2023-07-01", reportsToId: "usr-adm-mgr-036" },
    { id: "usr-adm-mid-038", employeeId: "EMP-038", name: "Harish Tiwari", email: "harish@kernl.admin", systemRole: "MID", departmentCode: "ADMIN", managedDepartments: [], position: "Corporate Operations Specialist", availability: "Available", phone: "+91 98200 60004", address: "Thane West, Maharashtra", salary: "₹11,00,000", joinedDate: "2024-02-12", reportsToId: "usr-adm-sr-037" },
    { id: "usr-adm-jr-039", employeeId: "EMP-039", name: "Nandini Rao", email: "nandini@kernl.admin", systemRole: "JUNIOR", departmentCode: "ADMIN", managedDepartments: [], position: "Junior Administration Executive", availability: "Available", phone: "+91 98200 60005", address: "Baner, Pune, Maharashtra", salary: "₹6,80,000", joinedDate: "2025-01-06", reportsToId: "usr-adm-sr-037" },
    { id: "usr-adm-int-040", employeeId: "EMP-040", name: "Yash Malhotra", email: "yash@kernl.admin", systemRole: "INTERN", departmentCode: "ADMIN", managedDepartments: [], position: "Corporate Administration Intern", availability: "Onboarding", phone: "+91 98200 60006", address: "Indiranagar, Bangalore, Karnataka", salary: "₹2,80,000", joinedDate: "2026-02-16", reportsToId: "usr-adm-sr-037" },

    // Mohit's Per-Department CXO Credentials (same password Mohit@2808, full department access)
    { id: "usr-mohit-it-041", employeeId: "EMP-041", name: "Mohit Patil (IT)", email: "mohit@kernl.it", systemRole: "CXO", departmentCode: "IT", managedDepartments: ["IT"], position: "Executive Technology Head (Mohit)", availability: "Available", phone: "+91 98200 10041", address: "Indiranagar, Bangalore, Karnataka", salary: "₹68,00,000", joinedDate: "2021-04-01", reportsToId: "usr-ceo-002", usesAdminPassword: true },
    { id: "usr-mohit-hr-042", employeeId: "EMP-042", name: "Mohit Patil (HR)", email: "mohit@kernl.hr", systemRole: "CXO", departmentCode: "HR", managedDepartments: ["HR"], position: "Executive People & HR Head (Mohit)", availability: "Available", phone: "+91 98200 10042", address: "Koramangala, Bangalore, Karnataka", salary: "₹58,00,000", joinedDate: "2021-04-01", reportsToId: "usr-ceo-002", usesAdminPassword: true },
    { id: "usr-mohit-law-043", employeeId: "EMP-043", name: "Mohit Patil (Law)", email: "mohit@kernl.law", systemRole: "CXO", departmentCode: "LAW", managedDepartments: ["LAW"], position: "Executive Legal & Compliance Head (Mohit)", availability: "Available", phone: "+91 98200 10043", address: "Vasant Vihar, New Delhi", salary: "₹60,00,000", joinedDate: "2021-04-01", reportsToId: "usr-ceo-002", usesAdminPassword: true },
    { id: "usr-mohit-fin-044", employeeId: "EMP-044", name: "Mohit Patil (Finance)", email: "mohit@kernl.finance", systemRole: "CXO", departmentCode: "FINANCE", managedDepartments: ["FINANCE"], position: "Executive Finance & Treasury Head (Mohit)", availability: "Available", phone: "+91 98200 10044", address: "Powai, Mumbai, Maharashtra", salary: "₹64,00,000", joinedDate: "2021-04-01", reportsToId: "usr-ceo-002", usesAdminPassword: true },
  ];

  // Additional 56 realistic employees (EMP-045 .. EMP-100) bringing total org size to 100
  const extraSpecs: Array<{
    name: string;
    departmentCode: string;
    systemRole: SystemRole;
    position: string;
    salary: string;
    reportsToId: string;
    city: string;
  }> = [
    // +44 IT employees (55 IT total — explicitly covering Senior Manager, Manager, SDE-1/2/3, Software Dev, MERN Stack Dev, QA & specialized tracks)
    { name: "Prateek Sharma", departmentCode: "IT", systemRole: "SENIOR_MANAGER", position: "Senior Manager (Cloud & Oracle Infrastructure)", salary: "₹38,00,000", reportsToId: "usr-mohit-it-041", city: "Mumbai, Maharashtra" },
    { name: "Ritika Deshpande", departmentCode: "IT", systemRole: "SENIOR_MANAGER", position: "Senior Manager (Data, AI & B2C Release)", salary: "₹37,00,000", reportsToId: "usr-mohit-it-041", city: "Bangalore, Karnataka" },
    { name: "Harsh Vardhan", departmentCode: "IT", systemRole: "MANAGER", position: "QA & Release Engineering Manager", salary: "₹28,00,000", reportsToId: "usr-it-dir-008", city: "Hyderabad, Telangana" },
    { name: "Tushar Bansal", departmentCode: "IT", systemRole: "MANAGER", position: "Data & ML Engineering Manager", salary: "₹29,50,000", reportsToId: "usr-it-dir-008", city: "Bangalore, Karnataka" },
    { name: "Nikhita Menon", departmentCode: "IT", systemRole: "SENIOR", position: "SDE-3 (Oracle Autonomous DB Lead)", salary: "₹25,00,000", reportsToId: "usr-it-mgr-009", city: "Chennai, Tamil Nadu" },
    { name: "Mayank Tiwari", departmentCode: "IT", systemRole: "SENIOR", position: "SDE-3 (Kubernetes & SRE Lead)", salary: "₹24,50,000", reportsToId: "usr-it-mgr-009", city: "Pune, Maharashtra" },
    { name: "Shreya Kulkarni", departmentCode: "IT", systemRole: "SENIOR", position: "Senior MERN Stack Developer (B2B SaaS)", salary: "₹23,00,000", reportsToId: "usr-it-mgr-009", city: "Pune, Maharashtra" },
    { name: "Rahul Choudhary", departmentCode: "IT", systemRole: "SENIOR", position: "SDE-3 (B2C Mobile Architect)", salary: "₹24,00,000", reportsToId: "usr-it-mgr-010", city: "Gurgaon, Haryana" },
    { name: "Chirag Aggarwal", departmentCode: "IT", systemRole: "SENIOR", position: "Senior Software Developer (UPI & Payments)", salary: "₹22,50,000", reportsToId: "usr-it-mgr-010", city: "Noida, Uttar Pradesh" },
    { name: "Pallavi Joshi", departmentCode: "IT", systemRole: "SENIOR", position: "Senior QA & AppSec Engineer", salary: "₹23,00,000", reportsToId: "usr-it-sr-012", city: "Bangalore, Karnataka" },
    { name: "Abhishek Nair", departmentCode: "IT", systemRole: "SENIOR", position: "SDE-3 (ML & Recommendations)", salary: "₹25,50,000", reportsToId: "usr-it-dir-008", city: "Bangalore, Karnataka" },
    { name: "Divya Krishnan", departmentCode: "IT", systemRole: "SENIOR", position: "Principal UI/UX & Product Designer", salary: "₹22,00,000", reportsToId: "usr-it-dir-008", city: "Chennai, Tamil Nadu" },
    { name: "Saurabh Mishra", departmentCode: "IT", systemRole: "MID", position: "SDE-2 (B2B SSO & RBAC)", salary: "₹15,50,000", reportsToId: "usr-it-sr-011", city: "Lucknow, Uttar Pradesh" },
    { name: "Kriti Malhotra", departmentCode: "IT", systemRole: "MID", position: "MERN Stack Developer (B2B Billing)", salary: "₹15,00,000", reportsToId: "usr-it-sr-011", city: "New Delhi" },
    { name: "Ankit Chauhan", departmentCode: "IT", systemRole: "MID", position: "Software Developer (B2B Webhooks)", salary: "₹14,80,000", reportsToId: "usr-it-sr-011", city: "Jaipur, Rajasthan" },
    { name: "Vaishali Rao", departmentCode: "IT", systemRole: "MID", position: "SDE-2 (B2C iOS Mobile)", salary: "₹16,00,000", reportsToId: "usr-it-mgr-010", city: "Hyderabad, Telangana" },
    { name: "Gaurav Shetty", departmentCode: "IT", systemRole: "MID", position: "SDE-2 (B2C Android Mobile)", salary: "₹16,00,000", reportsToId: "usr-it-mgr-010", city: "Bangalore, Karnataka" },
    { name: "Meghna Das", departmentCode: "IT", systemRole: "MID", position: "MERN Stack Developer (B2C Storefront)", salary: "₹14,50,000", reportsToId: "usr-it-mgr-010", city: "Kolkata, West Bengal" },
    { name: "Karthik Subramanian", departmentCode: "IT", systemRole: "MID", position: "Cloud & Terraform DevOps Engineer", salary: "₹16,20,000", reportsToId: "usr-it-mgr-009", city: "Coimbatore, Tamil Nadu" },
    { name: "Radhika Bhat", departmentCode: "IT", systemRole: "MID", position: "Oracle Database Administrator", salary: "₹15,80,000", reportsToId: "usr-it-mgr-009", city: "Bangalore, Karnataka" },
    { name: "Vivek Pandey", departmentCode: "IT", systemRole: "MID", position: "Site Reliability Engineer (SRE)", salary: "₹15,50,000", reportsToId: "usr-it-mgr-009", city: "Pune, Maharashtra" },
    { name: "Sameer Qureshi", departmentCode: "IT", systemRole: "MID", position: "QA & AppSec Engineer", salary: "₹15,20,000", reportsToId: "usr-it-sr-012", city: "Mumbai, Maharashtra" },
    { name: "Tarun Gill", departmentCode: "IT", systemRole: "MID", position: "QA Performance & Load Test Engineer", salary: "₹14,00,000", reportsToId: "usr-it-sr-012", city: "Chandigarh" },
    { name: "Ashwini Hegde", departmentCode: "IT", systemRole: "MID", position: "Software Developer (Data Platform)", salary: "₹16,00,000", reportsToId: "usr-it-dir-008", city: "Bangalore, Karnataka" },
    { name: "Keshav Soni", departmentCode: "IT", systemRole: "MID", position: "SDE-2 (Applied ML Engineer)", salary: "₹16,50,000", reportsToId: "usr-it-dir-008", city: "Indore, Madhya Pradesh" },
    { name: "Sakshi Jain", departmentCode: "IT", systemRole: "MID", position: "UI/UX & Design Systems Developer", salary: "₹14,20,000", reportsToId: "usr-it-dir-008", city: "Pune, Maharashtra" },
    { name: "Pranay Kulkarni", departmentCode: "IT", systemRole: "MID", position: "MERN Stack Developer (GraphQL APIs)", salary: "₹15,00,000", reportsToId: "usr-it-sr-011", city: "Nagpur, Maharashtra" },
    { name: "Akanksha Srivastava", departmentCode: "IT", systemRole: "MID", position: "Software Developer (B2C Analytics)", salary: "₹14,60,000", reportsToId: "usr-it-mgr-010", city: "Noida, Uttar Pradesh" },
    { name: "Deepak Rawat", departmentCode: "IT", systemRole: "JUNIOR", position: "SDE-1 (Backend Developer)", salary: "₹8,80,000", reportsToId: "usr-it-sr-011", city: "Dehradun, Uttarakhand" },
    { name: "Pallav Sen", departmentCode: "IT", systemRole: "JUNIOR", position: "SDE-1 (MERN Stack Developer)", salary: "₹8,50,000", reportsToId: "usr-it-sr-011", city: "Kolkata, West Bengal" },
    { name: "Niharika Reddy", departmentCode: "IT", systemRole: "JUNIOR", position: "SDE-1 (B2C Mobile Developer)", salary: "₹9,00,000", reportsToId: "usr-it-mgr-010", city: "Hyderabad, Telangana" },
    { name: "Rishabh Kapoor", departmentCode: "IT", systemRole: "JUNIOR", position: "Associate Cloud / NOC Engineer", salary: "₹8,20,000", reportsToId: "usr-it-mgr-009", city: "Delhi NCR" },
    { name: "Shubham Saxena", departmentCode: "IT", systemRole: "JUNIOR", position: "Software Developer (Oracle SQL)", salary: "₹8,40,000", reportsToId: "usr-it-mgr-009", city: "Bhopal, Madhya Pradesh" },
    { name: "Richa Dubey", departmentCode: "IT", systemRole: "JUNIOR", position: "Associate QA Engineer", salary: "₹7,90,000", reportsToId: "usr-it-sr-012", city: "Varanasi, Uttar Pradesh" },
    { name: "Suraj Pawar", departmentCode: "IT", systemRole: "JUNIOR", position: "Junior Security & QA Analyst", salary: "₹8,60,000", reportsToId: "usr-it-sr-012", city: "Pune, Maharashtra" },
    { name: "Kavita Pillai", departmentCode: "IT", systemRole: "JUNIOR", position: "Junior Data Developer", salary: "₹8,10,000", reportsToId: "usr-it-dir-008", city: "Trivandrum, Kerala" },
    { name: "Mohanraj S", departmentCode: "IT", systemRole: "JUNIOR", position: "Junior UI/UX Developer", salary: "₹8,00,000", reportsToId: "usr-it-dir-008", city: "Chennai, Tamil Nadu" },
    { name: "Sonali Bhardwaj", departmentCode: "IT", systemRole: "JUNIOR", position: "SDE-1 (DevOps & CI/CD)", salary: "₹8,70,000", reportsToId: "usr-it-mgr-009", city: "Gurgaon, Haryana" },
    { name: "Sumit Thakur", departmentCode: "IT", systemRole: "INTERN", position: "SDE Intern (B2B APIs)", salary: "₹3,60,000", reportsToId: "usr-it-sr-011", city: "Shimla, Himachal Pradesh" },
    { name: "Payal Agrawal", departmentCode: "IT", systemRole: "INTERN", position: "MERN Stack Intern (B2C)", salary: "₹3,60,000", reportsToId: "usr-it-mgr-010", city: "Surat, Gujarat" },
    { name: "Omkar Deshmukh", departmentCode: "IT", systemRole: "INTERN", position: "Cloud & SRE Intern", salary: "₹3,60,000", reportsToId: "usr-it-mgr-009", city: "Pune, Maharashtra" },
    { name: "Jhanvi Patel", departmentCode: "IT", systemRole: "INTERN", position: "QA Engineering Intern", salary: "₹3,40,000", reportsToId: "usr-it-sr-012", city: "Vadodara, Gujarat" },
    { name: "Yuvraj Rathore", departmentCode: "IT", systemRole: "INTERN", position: "Data & ML Intern", salary: "₹3,60,000", reportsToId: "usr-it-dir-008", city: "Udaipur, Rajasthan" },
    { name: "Devika Nair", departmentCode: "IT", systemRole: "INTERN", position: "UI/UX Developer Intern", salary: "₹3,40,000", reportsToId: "usr-it-dir-008", city: "Kochi, Kerala" },

    // +3 HR employees (11 HR total)
    { name: "Bhavna Trivedi", departmentCode: "HR", systemRole: "SENIOR", position: "Senior Technical Recruiter", salary: "₹18,00,000", reportsToId: "usr-hr-mgr-018", city: "Ahmedabad, Gujarat" },
    { name: "Rohit Bedi", departmentCode: "HR", systemRole: "MID", position: "Compensation & HRIS Analyst", salary: "₹12,50,000", reportsToId: "usr-hr-dir-017", city: "Gurgaon, Haryana" },
    { name: "Kavish Nambiar", departmentCode: "HR", systemRole: "MID", position: "L&D & Campus Onboarding Lead", salary: "₹12,00,000", reportsToId: "usr-hr-dir-017", city: "Bangalore, Karnataka" },

    // +1 LAW employee (9 LAW total)
    { name: "Pranita Gokhale", departmentCode: "LAW", systemRole: "MID", position: "Regulatory & DPDP Privacy Counsel", salary: "₹14,00,000", reportsToId: "usr-law-sr-025", city: "Pune, Maharashtra" },

    // +3 FINANCE employees (11 FINANCE total)
    { name: "Aakash Goyal", departmentCode: "FINANCE", systemRole: "MANAGER", position: "Cloud FinOps & FP&A Manager", salary: "₹24,50,000", reportsToId: "usr-fin-dir-029", city: "Mumbai, Maharashtra" },
    { name: "Swati Chatterjee", departmentCode: "FINANCE", systemRole: "SENIOR", position: "Senior Payroll & Compliance Lead", salary: "₹19,50,000", reportsToId: "usr-fin-mgr-030", city: "Kolkata, West Bengal" },
    { name: "Hemant Parekh", departmentCode: "FINANCE", systemRole: "MID", position: "B2C Payments Reconciliation Analyst", salary: "₹13,50,000", reportsToId: "usr-fin-mgr-030", city: "Mumbai, Maharashtra" },

    // +5 ADMIN employees (14 ADMIN total)
    { name: "Shankar Narayanan", departmentCode: "ADMIN", systemRole: "MANAGER", position: "Internal IT Helpdesk & MDM Manager", salary: "₹22,00,000", reportsToId: "usr-adm-dir-035", city: "Bangalore, Karnataka" },
    { name: "Rekha Menon", departmentCode: "ADMIN", systemRole: "SENIOR", position: "Senior Facilities & EHS Lead", salary: "₹16,80,000", reportsToId: "usr-adm-dir-035", city: "Mumbai, Maharashtra" },
    { name: "Alok Srivastava", departmentCode: "ADMIN", systemRole: "MID", position: "IT Support Engineer (L2)", salary: "₹11,50,000", reportsToId: "usr-adm-sr-037", city: "Noida, Uttar Pradesh" },
    { name: "Preeti Kulkarni", departmentCode: "ADMIN", systemRole: "MID", position: "SaaS Procurement Specialist", salary: "₹11,20,000", reportsToId: "usr-adm-mgr-036", city: "Pune, Maharashtra" },
    { name: "Nitesh Verma", departmentCode: "ADMIN", systemRole: "JUNIOR", position: "IT Helpdesk Technician (L1)", salary: "₹7,00,000", reportsToId: "usr-adm-sr-037", city: "Hyderabad, Telangana" },
  ];

  const extraRoster: RawSeedEmployee[] = extraSpecs.map((spec, idx) => {
    const num = 45 + idx;
    const padded = String(num).padStart(3, "0");
    const first = spec.name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "");
    const deptSuffix = spec.departmentCode.toLowerCase();
    return {
      id: `usr-${deptSuffix}-${padded}`,
      employeeId: `EMP-${padded}`,
      name: spec.name,
      email: `${first}@kernl.${deptSuffix}`,
      systemRole: spec.systemRole,
      departmentCode: spec.departmentCode,
      managedDepartments: [],
      position: spec.position,
      availability: spec.systemRole === "INTERN" ? "Onboarding" : "Available",
      phone: `+91 98200 ${70000 + num}`,
      address: spec.city,
      salary: spec.salary,
      joinedDate: spec.systemRole === "INTERN" ? "2026-02-01" : "2024-04-15",
      reportsToId: spec.reportsToId,
    };
  });

  const emsExtraEmployees: RawSeedEmployee[] = [
    { id: "usr-chair-101", employeeId: "EMP-101", name: "Rajeshwar Singhania", email: "chairman@kernl.exec", systemRole: "CEO", departmentCode: "EXEC", managedDepartments: ["*"], position: "Chairman / Owner", availability: "In Office", phone: "+91 98200 80101", address: "Bangalore, Karnataka", salary: "₹85,00,000", joinedDate: "2019-04-01", reportsToId: null },
    { id: "usr-coo-102", employeeId: "EMP-102", name: "Siddharth Menon", email: "coo@kernl.operations", systemRole: "CXO", departmentCode: "OPERATIONS", managedDepartments: ["OPERATIONS"], position: "Chief Operating Officer (COO)", availability: "Available", phone: "+91 98200 80102", address: "Bangalore, Karnataka", salary: "₹62,00,000", joinedDate: "2020-02-01", reportsToId: "usr-ceo-002" },
    { id: "usr-ciso-103", employeeId: "EMP-103", name: "Raghavendra Rao", email: "ciso@kernl.security", systemRole: "CXO", departmentCode: "SECURITY", managedDepartments: ["SECURITY"], position: "Chief Information Security Officer (CISO)", availability: "Available", phone: "+91 98200 80103", address: "Hyderabad, Telangana", salary: "₹58,00,000", joinedDate: "2020-06-15", reportsToId: "usr-ceo-002" },
    { id: "usr-cmo-104", employeeId: "EMP-104", name: "Nandini Kapur", email: "cmo@kernl.sales", systemRole: "CXO", departmentCode: "SALES", managedDepartments: ["SALES"], position: "Chief Marketing Officer (CMO)", availability: "Available", phone: "+91 98200 80104", address: "Mumbai, Maharashtra", salary: "₹56,00,000", joinedDate: "2021-01-10", reportsToId: "usr-ceo-002" },
    { id: "usr-proc-head-105", employeeId: "EMP-105", name: "Harishankaran V", email: "procurement.head@kernl.procurement", systemRole: "DIRECTOR", departmentCode: "PROCUREMENT", managedDepartments: [], position: "Head of Procurement", availability: "Available", phone: "+91 98200 80105", address: "Bangalore, Karnataka", salary: "₹36,00,000", joinedDate: "2021-05-01", reportsToId: "usr-coo-102" },
    { id: "usr-qa-head-106", employeeId: "EMP-106", name: "Shruti Kulkarni", email: "qa.head@kernl.qa", systemRole: "DIRECTOR", departmentCode: "QA", managedDepartments: [], position: "Head of Quality Assurance", availability: "Available", phone: "+91 98200 80106", address: "Hyderabad, Telangana", salary: "₹35,00,000", joinedDate: "2021-07-01", reportsToId: "usr-mohit-it-041" },
    { id: "usr-sup-head-107", employeeId: "EMP-107", name: "Tarun Bhatia", email: "support.head@kernl.support", systemRole: "DIRECTOR", departmentCode: "SUPPORT", managedDepartments: [], position: "Head of Customer Support", availability: "Available", phone: "+91 98200 80107", address: "Hyderabad, Telangana", salary: "₹32,00,000", joinedDate: "2021-09-12", reportsToId: "usr-coo-102" },
    { id: "usr-auditor-108", employeeId: "EMP-108", name: "Gaurav Chhabra", email: "auditor@kernl.admin", systemRole: "AUDITOR", departmentCode: "FINANCE", managedDepartments: [], position: "Internal Auditor", availability: "Available", phone: "+91 98200 80108", address: "Mumbai, Maharashtra", salary: "₹28,00,000", joinedDate: "2022-01-15", reportsToId: "usr-chair-101" },
    { id: "usr-it-tl-109", employeeId: "EMP-109", name: "Karthik Subramanian", email: "techlead@kernl.it", systemRole: "TEAM_LEAD", departmentCode: "IT", managedDepartments: [], position: "Technical Lead", availability: "Available", phone: "+91 98200 80109", address: "Bangalore, Karnataka", salary: "₹25,00,000", joinedDate: "2022-04-01", reportsToId: "usr-it-sr-008" },
    { id: "usr-ops-tl-110", employeeId: "EMP-110", name: "Deepika Chawla", email: "projlead@kernl.operations", systemRole: "TEAM_LEAD", departmentCode: "OPERATIONS", managedDepartments: [], position: "Project Lead", availability: "Available", phone: "+91 98200 80110", address: "Bangalore, Karnataka", salary: "₹21,00,000", joinedDate: "2022-07-01", reportsToId: "usr-coo-102" },
    { id: "usr-qa-tl-111", employeeId: "EMP-111", name: "Pankaj Joshi", email: "qalead@kernl.qa", systemRole: "TEAM_LEAD", departmentCode: "QA", managedDepartments: [], position: "QA Lead", availability: "Available", phone: "+91 98200 80111", address: "Hyderabad, Telangana", salary: "₹20,50,000", joinedDate: "2022-08-15", reportsToId: "usr-qa-head-106" },
    { id: "usr-sec-tl-112", employeeId: "EMP-112", name: "Raghavendra Nair", email: "seclead@kernl.security", systemRole: "TEAM_LEAD", departmentCode: "SECURITY", managedDepartments: [], position: "Security Team Lead", availability: "Available", phone: "+91 98200 80112", address: "Hyderabad, Telangana", salary: "₹22,50,000", joinedDate: "2022-09-01", reportsToId: "usr-ciso-103" },
    { id: "usr-sup-tl-113", employeeId: "EMP-113", name: "Madhuri Sen", email: "suplead@kernl.support", systemRole: "TEAM_LEAD", departmentCode: "SUPPORT", managedDepartments: [], position: "Support Team Lead", availability: "Available", phone: "+91 98200 80113", address: "Hyderabad, Telangana", salary: "₹18,00,000", joinedDate: "2022-11-01", reportsToId: "usr-sup-head-107" },
    { id: "usr-sales-mgr-114", employeeId: "EMP-114", name: "Vikrant Bedi", email: "sales.mgr@kernl.sales", systemRole: "MANAGER", departmentCode: "SALES", managedDepartments: [], position: "Sales Manager", availability: "Available", phone: "+91 98200 80114", address: "Mumbai, Maharashtra", salary: "₹26,00,000", joinedDate: "2023-01-10", reportsToId: "usr-cmo-104" },
    { id: "usr-proc-mgr-115", employeeId: "EMP-115", name: "Snehalata Patil", email: "proc.mgr@kernl.procurement", systemRole: "MANAGER", departmentCode: "PROCUREMENT", managedDepartments: [], position: "Procurement Manager", availability: "Available", phone: "+91 98200 80115", address: "Bangalore, Karnataka", salary: "₹22,00,000", joinedDate: "2023-03-01", reportsToId: "usr-proc-head-105" },
    { id: "usr-qa-sr-116", employeeId: "EMP-116", name: "Aishwarya Menon", email: "qa.senior@kernl.qa", systemRole: "SENIOR", departmentCode: "QA", managedDepartments: [], position: "Senior QA Engineer", availability: "Available", phone: "+91 98200 80116", address: "Hyderabad, Telangana", salary: "₹17,50,000", joinedDate: "2023-06-01", reportsToId: "usr-qa-tl-111" },
    { id: "usr-sec-sr-117", employeeId: "EMP-117", name: "Yashwant Kulkarni", email: "sec.senior@kernl.security", systemRole: "SENIOR", departmentCode: "SECURITY", managedDepartments: [], position: "Senior Security Analyst", availability: "Available", phone: "+91 98200 80117", address: "Bangalore, Karnataka", salary: "₹19,50,000", joinedDate: "2023-08-01", reportsToId: "usr-sec-tl-112" },
    { id: "usr-sales-mid-118", employeeId: "EMP-118", name: "Rohan Sinha", email: "sales.exec@kernl.sales", systemRole: "MID", departmentCode: "SALES", managedDepartments: [], position: "Sales Executive", availability: "Available", phone: "+91 98200 80118", address: "Mumbai, Maharashtra", salary: "₹12,50,000", joinedDate: "2024-02-01", reportsToId: "usr-sales-mgr-114" },
    { id: "usr-sup-mid-119", employeeId: "EMP-119", name: "Pooja Krishnan", email: "support.exec@kernl.support", systemRole: "MID", departmentCode: "SUPPORT", managedDepartments: [], position: "Support Engineer", availability: "Available", phone: "+91 98200 80119", address: "Hyderabad, Telangana", salary: "₹11,00,000", joinedDate: "2024-05-01", reportsToId: "usr-sup-tl-113" },
    { id: "usr-proc-jr-120", employeeId: "EMP-120", name: "Kunal Bansal", email: "purchase.exec@kernl.procurement", systemRole: "JUNIOR", departmentCode: "PROCUREMENT", managedDepartments: [], position: "Purchase Executive", availability: "Available", phone: "+91 98200 80120", address: "Bangalore, Karnataka", salary: "₹8,20,000", joinedDate: "2025-01-15", reportsToId: "usr-proc-mgr-115" },
  ];

  const roster = [...coreRoster, ...extraRoster, ...emsExtraEmployees];

  const teams: TeamRecord[] = [
    {
      id: "team-it-b2b",
      code: "TEAM-IT-B2B",
      name: "B2B Enterprise SaaS & Oracle Pod",
      departmentCode: "IT",
      projectId: "project-1",
      leadUserId: "usr-mohit-it-041",
      sprintCadence: "2-Week Agile",
      slaTier: "99.95% Enterprise P1",
      locationHub: "Bangalore HQ",
      focusAreas: ["Next.js", "Oracle 23ai", "Multi-Tenant RBAC", "B2B APIs"],
      capacity: 16,
      status: "ACTIVE",
      description: "Core enterprise multi-tenant SaaS delivery, SSO/RBAC, and Oracle Free Tier cutover.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-it-b2c",
      code: "TEAM-IT-B2C",
      name: "B2C Consumer App & Checkout Squad",
      departmentCode: "IT",
      projectId: "project-2",
      leadUserId: "usr-it-mgr-010",
      sprintCadence: "2-Week Agile",
      slaTier: "99.9% Consumer SLA",
      locationHub: "Bangalore HQ",
      focusAreas: ["iOS/Android", "UPI Webhooks", "Checkout Funnel", "Push"],
      capacity: 14,
      status: "SCALING",
      description: "Consumer mobile/web storefront, payment callbacks, and growth experimentation.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-it-cloud",
      code: "TEAM-IT-CLOUD",
      name: "Cloud Infra, Kubernetes & Oracle DBA Pod",
      departmentCode: "IT",
      projectId: "project-8",
      leadUserId: "usr-it-mgr-009",
      sprintCadence: "Weekly SRE Rotation",
      slaTier: "99.99% Infra SLA",
      locationHub: "Mumbai Cloud Hub",
      focusAreas: ["OCI", "Kubernetes", "Terraform", "Oracle RAC"],
      capacity: 12,
      status: "ACTIVE",
      description: "Multi-region cloud infrastructure, Oracle HA clusters, CI/CD, and disaster recovery.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-it-qa",
      code: "TEAM-IT-QA",
      name: "QA Automation & AppSec Team",
      departmentCode: "IT",
      projectId: "project-9",
      leadUserId: "usr-it-sr-012",
      sprintCadence: "Continuous CI/CD",
      slaTier: "Zero Critical CVE",
      locationHub: "Hyderabad Hub",
      focusAreas: ["Playwright", "OWASP", "AppSec", "Load Testing"],
      capacity: 10,
      status: "ACTIVE",
      description: "Automated E2E regression suites, penetration testing, and SOC2 release gating.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-it-data",
      code: "TEAM-IT-DATA",
      name: "Data Analytics, AI/ML & Product Pod",
      departmentCode: "IT",
      projectId: "project-10",
      leadUserId: "usr-it-dir-008",
      sprintCadence: "2-Week Agile",
      slaTier: "Daily ETL SLA",
      locationHub: "Bangalore HQ",
      focusAreas: ["Python", "ML Ranking", "Design Systems", "BI Pipelines"],
      capacity: 10,
      status: "ACTIVE",
      description: "B2B telemetry insights, B2C personalization ML models, and design system.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-hr-ta",
      code: "TEAM-HR-TA",
      name: "Talent Acquisition & People Ops Team",
      departmentCode: "HR",
      projectId: "project-3",
      leadUserId: "usr-mohit-hr-042",
      sprintCadence: "Weekly Hiring Sync",
      slaTier: "48h Staffing SLA",
      locationHub: "Hyderabad Hub",
      focusAreas: ["Tech Recruiting", "Staffing Desk", "Leaves & WFH", "Resumes"],
      capacity: 11,
      status: "ACTIVE",
      description: "Hiring pipeline, bench assignments, cross-team transfers, and appraisal cycles.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-law-gov",
      code: "TEAM-LAW-GOV",
      name: "B2B Contracts, DPDP & Regulatory Desk",
      departmentCode: "LAW",
      projectId: "project-4",
      leadUserId: "usr-mohit-law-043",
      sprintCadence: "48h Legal Review",
      slaTier: "100% Audit Readiness",
      locationHub: "New Delhi Office",
      focusAreas: ["B2B MSA", "DPA", "DPDP/GDPR", "SOC2/ISO27001"],
      capacity: 9,
      status: "ACTIVE",
      description: "Enterprise contract sign-offs, privacy compliance controls, and security audits.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-fin-ops",
      code: "TEAM-FIN-OPS",
      name: "B2B ARR Billing, Tax & FinOps Team",
      departmentCode: "FINANCE",
      projectId: "project-5",
      leadUserId: "usr-mohit-fin-044",
      sprintCadence: "Monthly Close Cycle",
      slaTier: "T+1 Reconciliation",
      locationHub: "Mumbai HQ",
      focusAreas: ["B2B Invoices", "Payroll Runs", "Increment Approvals", "FinOps"],
      capacity: 11,
      status: "ACTIVE",
      description: "Revenue recognition, client billing, tiered expense/increment governance, and payroll.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "team-adm-ops",
      code: "TEAM-ADM-OPS",
      name: "Workplace IT, MDM & Governance Team",
      departmentCode: "ADMIN",
      projectId: "project-6",
      leadUserId: "usr-admin-001",
      sprintCadence: "Same-Day Desk SLA",
      slaTier: "100% MDM Coverage",
      locationHub: "Mumbai & Bangalore HQ",
      focusAreas: ["MDM Laptops", "Access Control", "Offboarding", "Procurement"],
      capacity: 14,
      status: "ACTIVE",
      description: "Platform administration, laptop/badge MDM inventory, helpdesk tickets, and facilities.",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const managedDepartmentsRows: UserManagedDepartmentRow[] = [];
  const rawEmployees: Array<UserRow & { managedDepartments: string[] }> = roster.map((r) => {
    for (const departmentCode of r.managedDepartments) {
      managedDepartmentsRows.push({ userId: r.id, departmentCode });
    }
    return {
      id: r.id,
      employeeId: r.employeeId,
      name: r.name,
      email: r.email,
      passwordHash: r.usesAdminPassword ? adminPasswordHash : defaultPasswordHash,
      imageUrl: null,
      systemRole: r.systemRole,
      departmentCode: r.departmentCode,
      managedDepartments: r.managedDepartments,
      position: r.position,
      availability: r.availability,
      teamStatus: null,
      currentProjectId: null,
      currentTeamPosition: null,
      resumeFileName: null,
      resumePath: null,
      resumeUploadedAt: null,
      phone: r.phone,
      address: r.address,
      salary: r.salary,
      joinedDate: r.joinedDate,
      reportsToId: r.reportsToId,
      status: "ACTIVE",
      emailVerifiedAt: NOW_ISO,
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    };
  });

  const settings: OrgSettingsRecord[] = [
    {
      id: "org-settings-1",
      companyName: "Kernl IT Solutions Pvt. Ltd. (B2B & B2C)",
      domain: "kernl.admin",
      databaseTarget: "JSON_DATA_STORE",
      enforceDepartmentIsolation: true,
      restrictInternDeletes: true,
      updatedAt: NOW_ISO,
      updatedById: "usr-admin-001",
    },
  ];

  return { departments, teams, rawEmployees, managedDepartmentsRows, settings };
}
