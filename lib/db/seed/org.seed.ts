import type {
  DepartmentRecord,
  OrgSettingsRecord,
  SystemRole,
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
}

export function buildOrgSeedData(
  defaultPasswordHash: string,
  adminPasswordHash: string
): {
  departments: DepartmentRecord[];
  rawEmployees: Array<UserRow & { managedDepartments: string[] }>;
  managedDepartmentsRows: UserManagedDepartmentRow[];
  settings: OrgSettingsRecord[];
} {
  const departments: DepartmentRecord[] = [
    {
      code: "IT",
      name: "Information Technology (B2B & B2C)",
      description:
        "B2B enterprise SaaS platforms, B2C consumer web/mobile apps, cloud DevOps, QA, and cybersecurity.",
      cxoTitle: "Chief Technology Officer (CTO)",
      headUserId: "usr-cto-003",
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
      headUserId: "usr-chro-004",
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
      headUserId: "usr-clo-005",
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
      headUserId: "usr-cfo-006",
      costCenter: "CC-400",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      code: "ADMIN",
      name: "Corporate Administration & Operations",
      description:
        "Executive office, corporate governance, workplace facilities, vendor procurement, and internal IT operations.",
      cxoTitle: "Chief Administrative Officer (CAO)",
      headUserId: "usr-cao-007",
      costCenter: "CC-500",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  // Email format: firstname@kernl.<department> (Admin: mohit@kernl.admin)
  const roster: RawSeedEmployee[] = [
    // Apex Global Control
    { id: "usr-admin-001", employeeId: "EMP-001", name: "Mohit Patil", email: "mohit@kernl.admin", systemRole: "ADMIN", departmentCode: "ADMIN", managedDepartments: ["*"], position: "Principal System Administrator (Super Admin)", availability: "Available", phone: "+91 98200 10001", address: "Bandra West, Mumbai, Maharashtra", salary: "₹36,00,000", joinedDate: "2021-04-01", reportsToId: null },
    { id: "usr-ceo-002", employeeId: "EMP-002", name: "Vikramaditya Rao", email: "vikramaditya@kernl.admin", systemRole: "CEO", departmentCode: "ADMIN", managedDepartments: ["*"], position: "Chief Executive Officer (B2B & B2C)", availability: "Executive Review", phone: "+91 98200 10002", address: "Malabar Hill, Mumbai, Maharashtra", salary: "₹90,00,000", joinedDate: "2021-04-01", reportsToId: null },

    // CXO Layer (1 per Department)
    { id: "usr-cto-003", employeeId: "EMP-003", name: "Arjun Mehta", email: "arjun@kernl.it", systemRole: "CXO", departmentCode: "IT", managedDepartments: ["IT"], position: "Chief Technology Officer (CTO)", availability: "Available", phone: "+91 98200 10003", address: "Indiranagar, Bangalore, Karnataka", salary: "₹65,00,000", joinedDate: "2021-06-15", reportsToId: "usr-ceo-002" },
    { id: "usr-chro-004", employeeId: "EMP-004", name: "Meera Nair", email: "meera@kernl.hr", systemRole: "CXO", departmentCode: "HR", managedDepartments: ["HR"], position: "Chief Human Resources Officer (CHRO)", availability: "Available", phone: "+91 98200 10004", address: "Koramangala, Bangalore, Karnataka", salary: "₹54,00,000", joinedDate: "2021-07-01", reportsToId: "usr-ceo-002" },
    { id: "usr-clo-005", employeeId: "EMP-005", name: "Nisha Bansal", email: "nisha@kernl.law", systemRole: "CXO", departmentCode: "LAW", managedDepartments: ["LAW"], position: "Chief Legal Officer (CLO)", availability: "Available", phone: "+91 98200 10005", address: "Vasant Vihar, New Delhi", salary: "₹56,00,000", joinedDate: "2021-08-10", reportsToId: "usr-ceo-002" },
    { id: "usr-cfo-006", employeeId: "EMP-006", name: "Priya Deshmukh", email: "priya@kernl.finance", systemRole: "CXO", departmentCode: "FINANCE", managedDepartments: ["FINANCE"], position: "Chief Financial Officer (CFO)", availability: "Board Prep", phone: "+91 98200 10006", address: "Powai, Mumbai, Maharashtra", salary: "₹60,00,000", joinedDate: "2021-09-01", reportsToId: "usr-ceo-002" },
    { id: "usr-cao-007", employeeId: "EMP-007", name: "Kabir Malhotra", email: "kabir@kernl.admin", systemRole: "CXO", departmentCode: "ADMIN", managedDepartments: ["ADMIN"], position: "Chief Administrative Officer (CAO)", availability: "Available", phone: "+91 98200 10007", address: "HSR Layout, Bangalore, Karnataka", salary: "₹52,00,000", joinedDate: "2021-10-05", reportsToId: "usr-ceo-002" },

    // IT Department Pyramid (B2B & B2C)
    { id: "usr-it-dir-008", employeeId: "EMP-008", name: "Neha Kapoor", email: "neha@kernl.it", systemRole: "DIRECTOR", departmentCode: "IT", managedDepartments: [], position: "VP of Engineering (B2B & B2C)", availability: "Focused", phone: "+91 98200 20001", address: "Whitefield, Bangalore, Karnataka", salary: "₹42,00,000", joinedDate: "2022-02-01", reportsToId: "usr-cto-003" },
    { id: "usr-it-mgr-009", employeeId: "EMP-009", name: "Dev Patel", email: "dev@kernl.it", systemRole: "MANAGER", departmentCode: "IT", managedDepartments: [], position: "B2B Cloud & Oracle DBA Manager", availability: "On-call", phone: "+91 98200 20002", address: "SG Highway, Ahmedabad, Gujarat", salary: "₹30,00,000", joinedDate: "2022-04-12", reportsToId: "usr-it-dir-008" },
    { id: "usr-it-mgr-010", employeeId: "EMP-010", name: "Rohan Verma", email: "rohan@kernl.it", systemRole: "MANAGER", departmentCode: "IT", managedDepartments: [], position: "B2C Consumer Apps Manager", availability: "In sprint", phone: "+91 98200 20003", address: "Koramangala, Bangalore, Karnataka", salary: "₹28,50,000", joinedDate: "2022-05-18", reportsToId: "usr-it-dir-008" },
    { id: "usr-it-sr-011", employeeId: "EMP-011", name: "Siddharth Iyer", email: "siddharth@kernl.it", systemRole: "SENIOR", departmentCode: "IT", managedDepartments: [], position: "Senior B2B Platform Architect", availability: "In sprint", phone: "+91 98200 20004", address: "Adyar, Chennai, Tamil Nadu", salary: "₹24,00,000", joinedDate: "2022-09-10", reportsToId: "usr-it-mgr-009" },
    { id: "usr-it-sr-012", employeeId: "EMP-012", name: "Vikram Joshi", email: "vikram@kernl.it", systemRole: "SENIOR", departmentCode: "IT", managedDepartments: [], position: "Senior DevSecOps & B2C Lead", availability: "Focused", phone: "+91 98200 20005", address: "Cyber City, Gurgaon, Haryana", salary: "₹23,50,000", joinedDate: "2022-11-01", reportsToId: "usr-it-mgr-010" },
    { id: "usr-it-mid-013", employeeId: "EMP-013", name: "Aditya Kulkarni", email: "aditya@kernl.it", systemRole: "MID", departmentCode: "IT", managedDepartments: [], position: "Software Engineer (B2B APIs)", availability: "In sprint", phone: "+91 98200 20006", address: "Kothrud, Pune, Maharashtra", salary: "₹15,00,000", joinedDate: "2023-06-05", reportsToId: "usr-it-sr-011" },
    { id: "usr-it-mid-014", employeeId: "EMP-014", name: "Sara Khan", email: "sara@kernl.it", systemRole: "MID", departmentCode: "IT", managedDepartments: [], position: "QA Automation Engineer (B2C)", availability: "Reviewing", phone: "+91 98200 20007", address: "Saket, New Delhi", salary: "₹14,00,000", joinedDate: "2023-08-14", reportsToId: "usr-it-sr-012" },
    { id: "usr-it-jr-015", employeeId: "EMP-015", name: "Ishaan Verma", email: "ishaan@kernl.it", systemRole: "JUNIOR", departmentCode: "IT", managedDepartments: [], position: "Junior Frontend Developer (B2C Web)", availability: "In sprint", phone: "+91 98200 20008", address: "Salt Lake, Kolkata, West Bengal", salary: "₹8,50,000", joinedDate: "2024-07-15", reportsToId: "usr-it-sr-012" },
    { id: "usr-it-int-016", employeeId: "EMP-016", name: "Aarav Singh", email: "aarav@kernl.it", systemRole: "INTERN", departmentCode: "IT", managedDepartments: [], position: "IT Software Engineering Intern", availability: "Onboarding", phone: "+91 98200 20009", address: "Viman Nagar, Pune, Maharashtra", salary: "₹3,60,000", joinedDate: "2026-01-12", reportsToId: "usr-it-sr-011" },

    // HR Department Pyramid
    { id: "usr-hr-dir-017", employeeId: "EMP-017", name: "Shruti Menon", email: "shruti@kernl.hr", systemRole: "DIRECTOR", departmentCode: "HR", managedDepartments: [], position: "Director of People Operations", availability: "Available", phone: "+91 98200 30001", address: "Jayanagar, Bangalore, Karnataka", salary: "₹34,00,000", joinedDate: "2022-03-01", reportsToId: "usr-chro-004" },
    { id: "usr-hr-mgr-018", employeeId: "EMP-018", name: "Raghavendra Rao", email: "raghavendra@kernl.hr", systemRole: "MANAGER", departmentCode: "HR", managedDepartments: [], position: "Tech Talent Acquisition Manager", availability: "Interviewing", phone: "+91 98200 30002", address: "Banjara Hills, Hyderabad, Telangana", salary: "₹22,00,000", joinedDate: "2022-09-12", reportsToId: "usr-hr-dir-017" },
    { id: "usr-hr-sr-019", employeeId: "EMP-019", name: "Ananya Sharma", email: "ananya@kernl.hr", systemRole: "SENIOR", departmentCode: "HR", managedDepartments: [], position: "Senior HR Business Partner", availability: "Available", phone: "+91 98200 30003", address: "Gachibowli, Hyderabad, Telangana", salary: "₹18,50,000", joinedDate: "2023-01-12", reportsToId: "usr-hr-mgr-018" },
    { id: "usr-hr-mid-020", employeeId: "EMP-020", name: "Pooja Iyer", email: "pooja@kernl.hr", systemRole: "MID", departmentCode: "HR", managedDepartments: [], position: "HR Operations & Payroll Specialist", availability: "Available", phone: "+91 98200 30004", address: "Anna Nagar, Chennai, Tamil Nadu", salary: "₹12,00,000", joinedDate: "2023-10-04", reportsToId: "usr-hr-sr-019" },
    { id: "usr-hr-jr-021", employeeId: "EMP-021", name: "Tanvi Gupta", email: "tanvi@kernl.hr", systemRole: "JUNIOR", departmentCode: "HR", managedDepartments: [], position: "Junior HR Coordinator", availability: "Available", phone: "+91 98200 30005", address: "Noida Sector 62, Uttar Pradesh", salary: "₹7,50,000", joinedDate: "2024-06-03", reportsToId: "usr-hr-sr-019" },
    { id: "usr-hr-int-022", employeeId: "EMP-022", name: "Riya Chatterjee", email: "riya@kernl.hr", systemRole: "INTERN", departmentCode: "HR", managedDepartments: [], position: "HR Operations Intern", availability: "Onboarding", phone: "+91 98200 30006", address: "Park Street, Kolkata, West Bengal", salary: "₹3,00,000", joinedDate: "2026-02-02", reportsToId: "usr-hr-sr-019" },

    // Law Department Pyramid
    { id: "usr-law-dir-023", employeeId: "EMP-023", name: "Siddharth Sengupta", email: "siddharth@kernl.law", systemRole: "DIRECTOR", departmentCode: "LAW", managedDepartments: [], position: "Director of Corporate Law & Governance", availability: "Available", phone: "+91 98200 40001", address: "Hauz Khas, New Delhi", salary: "₹36,00,000", joinedDate: "2022-04-04", reportsToId: "usr-clo-005" },
    { id: "usr-law-mgr-024", employeeId: "EMP-024", name: "Madhuri Kulkarni", email: "madhuri@kernl.law", systemRole: "MANAGER", departmentCode: "LAW", managedDepartments: [], position: "B2B Enterprise Contracts Manager", availability: "Contract Review", phone: "+91 98200 40002", address: "Shivajinagar, Pune, Maharashtra", salary: "₹24,00,000", joinedDate: "2022-11-15", reportsToId: "usr-law-dir-023" },
    { id: "usr-law-sr-025", employeeId: "EMP-025", name: "Varun Krishnan", email: "varun@kernl.law", systemRole: "SENIOR", departmentCode: "LAW", managedDepartments: [], position: "Senior B2C Privacy & DPDP Counsel", availability: "Focused", phone: "+91 98200 40003", address: "Mylapore, Chennai, Tamil Nadu", salary: "₹19,50,000", joinedDate: "2023-03-20", reportsToId: "usr-law-mgr-024" },
    { id: "usr-law-mid-026", employeeId: "EMP-026", name: "Aditi Joshi", email: "aditi@kernl.law", systemRole: "MID", departmentCode: "LAW", managedDepartments: [], position: "Corporate Legal & IP Associate", availability: "Available", phone: "+91 98200 40004", address: "Deccan Gymkhana, Pune, Maharashtra", salary: "₹13,50,000", joinedDate: "2024-01-10", reportsToId: "usr-law-sr-025" },
    { id: "usr-law-jr-027", employeeId: "EMP-027", name: "Kunal Shah", email: "kunal@kernl.law", systemRole: "JUNIOR", departmentCode: "LAW", managedDepartments: [], position: "Junior Paralegal", availability: "Available", phone: "+91 98200 40005", address: "Navrangpura, Ahmedabad, Gujarat", salary: "₹7,80,000", joinedDate: "2024-08-19", reportsToId: "usr-law-sr-025" },
    { id: "usr-law-int-028", employeeId: "EMP-028", name: "Sneha Roy", email: "sneha@kernl.law", systemRole: "INTERN", departmentCode: "LAW", managedDepartments: [], position: "Legal & Compliance Intern", availability: "Onboarding", phone: "+91 98200 40006", address: "Salt Lake, Kolkata, West Bengal", salary: "₹3,20,000", joinedDate: "2026-02-09", reportsToId: "usr-law-sr-025" },

    // Finance Department Pyramid
    { id: "usr-fin-dir-029", employeeId: "EMP-029", name: "Rajeshwari Iyer", email: "rajeshwari@kernl.finance", systemRole: "DIRECTOR", departmentCode: "FINANCE", managedDepartments: [], position: "VP of Finance & Corporate Controller", availability: "Available", phone: "+91 98200 50001", address: "Worli, Mumbai, Maharashtra", salary: "₹38,00,000", joinedDate: "2022-03-14", reportsToId: "usr-cfo-006" },
    { id: "usr-fin-mgr-030", employeeId: "EMP-030", name: "Manish Agarwal", email: "manish@kernl.finance", systemRole: "MANAGER", departmentCode: "FINANCE", managedDepartments: [], position: "B2B Revenue & B2C Payments Manager", availability: "Month-End Close", phone: "+91 98200 50002", address: "Malviya Nagar, Jaipur, Rajasthan", salary: "₹25,00,000", joinedDate: "2022-08-08", reportsToId: "usr-fin-dir-029" },
    { id: "usr-fin-sr-031", employeeId: "EMP-031", name: "Kavya Menon", email: "kavya@kernl.finance", systemRole: "SENIOR", departmentCode: "FINANCE", managedDepartments: [], position: "Senior Financial & FP&A Analyst", availability: "Available", phone: "+91 98200 50003", address: "Andheri West, Mumbai, Maharashtra", salary: "₹20,00,000", joinedDate: "2023-04-18", reportsToId: "usr-fin-mgr-030" },
    { id: "usr-fin-mid-032", employeeId: "EMP-032", name: "Nikhil Saxena", email: "nikhil@kernl.finance", systemRole: "MID", departmentCode: "FINANCE", managedDepartments: [], position: "Corporate Tax & GST Accountant", availability: "Available", phone: "+91 98200 50004", address: "Gomti Nagar, Lucknow, Uttar Pradesh", salary: "₹13,00,000", joinedDate: "2023-11-20", reportsToId: "usr-fin-sr-031" },
    { id: "usr-fin-jr-033", employeeId: "EMP-033", name: "Diya Nair", email: "diya@kernl.finance", systemRole: "JUNIOR", departmentCode: "FINANCE", managedDepartments: [], position: "Junior Accountant", availability: "Available", phone: "+91 98200 50005", address: "Edappally, Kochi, Kerala", salary: "₹7,20,000", joinedDate: "2024-09-02", reportsToId: "usr-fin-sr-031" },
    { id: "usr-fin-int-034", employeeId: "EMP-034", name: "Pranav Bhat", email: "pranav@kernl.finance", systemRole: "INTERN", departmentCode: "FINANCE", managedDepartments: [], position: "Finance & Audit Intern", availability: "Onboarding", phone: "+91 98200 50006", address: "Malleshwaram, Bangalore, Karnataka", salary: "₹3,00,000", joinedDate: "2026-01-19", reportsToId: "usr-fin-sr-031" },

    // Admin Department Pyramid
    { id: "usr-adm-dir-035", employeeId: "EMP-035", name: "Sandeep Khurana", email: "sandeep@kernl.admin", systemRole: "DIRECTOR", departmentCode: "ADMIN", managedDepartments: [], position: "Director of Corporate Administration", availability: "Available", phone: "+91 98200 60001", address: "DLF Phase 4, Gurgaon, Haryana", salary: "₹32,00,000", joinedDate: "2022-05-02", reportsToId: "usr-cao-007" },
    { id: "usr-adm-mgr-036", employeeId: "EMP-036", name: "Karan Kapoor", email: "karan@kernl.admin", systemRole: "MANAGER", departmentCode: "ADMIN", managedDepartments: [], position: "Facilities & Vendor Procurement Manager", availability: "Available", phone: "+91 98200 60002", address: "Jubilee Hills, Hyderabad, Telangana", salary: "₹21,00,000", joinedDate: "2023-02-15", reportsToId: "usr-adm-dir-035" },
    { id: "usr-adm-sr-037", employeeId: "EMP-037", name: "Meenakshi Sundaram", email: "meenakshi@kernl.admin", systemRole: "SENIOR", departmentCode: "ADMIN", managedDepartments: [], position: "Senior Workplace & IT Assets Lead", availability: "Available", phone: "+91 98200 60003", address: "Velachery, Chennai, Tamil Nadu", salary: "₹16,50,000", joinedDate: "2023-07-01", reportsToId: "usr-adm-mgr-036" },
    { id: "usr-adm-mid-038", employeeId: "EMP-038", name: "Harish Tiwari", email: "harish@kernl.admin", systemRole: "MID", departmentCode: "ADMIN", managedDepartments: [], position: "Corporate Operations Specialist", availability: "Available", phone: "+91 98200 60004", address: "Thane West, Maharashtra", salary: "₹11,00,000", joinedDate: "2024-02-12", reportsToId: "usr-adm-sr-037" },
    { id: "usr-adm-jr-039", employeeId: "EMP-039", name: "Nandini Rao", email: "nandini@kernl.admin", systemRole: "JUNIOR", departmentCode: "ADMIN", managedDepartments: [], position: "Junior Administration Executive", availability: "Available", phone: "+91 98200 60005", address: "Baner, Pune, Maharashtra", salary: "₹6,80,000", joinedDate: "2025-01-06", reportsToId: "usr-adm-sr-037" },
    { id: "usr-adm-int-040", employeeId: "EMP-040", name: "Yash Malhotra", email: "yash@kernl.admin", systemRole: "INTERN", departmentCode: "ADMIN", managedDepartments: [], position: "Corporate Administration Intern", availability: "Onboarding", phone: "+91 98200 60006", address: "Indiranagar, Bangalore, Karnataka", salary: "₹2,80,000", joinedDate: "2026-02-16", reportsToId: "usr-adm-sr-037" },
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
      passwordHash: r.systemRole === "ADMIN" ? adminPasswordHash : defaultPasswordHash,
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

  return { departments, rawEmployees, managedDepartmentsRows, settings };
}
