function xmlEscape(val: string | number): string {
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pdfEscape(text: string): string {
  // Type1 Helvetica expects WinAnsi / ASCII-safe strings
  const ascii = text.replace(/₹/g, "INR ").replace(/[^\x20-\x7E]/g, " ");
  return ascii.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export interface ReportExportInput {
  generatedAt: string;
  scope: string;
  executive: {
    totalHeadcount: number;
    departmentsCovered: number;
    activeProjects: number;
    completedProjects: number;
    pendingApprovals: number;
    departmentBreakdown: Array<{
      code: string;
      name: string;
      headcount: number;
      projectCount: number;
      annualBudgetInr: number | null;
    }>;
  };
  hr: {
    attendanceLogs: number;
    openJobs: number;
    pendingLeaves: number;
    benchHeadcount: number;
  };
  finance: {
    totalInvoicedInr: number;
    paidRevenueInr: number;
    approvedExpenseInr: number;
    latestMonthlyPayrollInr: number;
    receivablesInr: number;
    netOperatingSurplusInr: number;
  } | null;
  operationsAndIt: {
    openTasks: number;
    inReviewTasks: number;
    completedTasks: number;
    activeSprints: number;
    openItIncidents: number;
  };
  legal: {
    totalContracts: number;
    signedContracts: number;
    complianceControls: number;
    atRiskCompliance: number;
  } | null;
  qualitySecuritySupport: {
    testPassRatePct: number;
    openDefects: number;
    openSecurityIncidents: number;
    openVulnerabilities: number;
    openSupportTickets: number;
    slaBreaches: number;
  };
}

export function buildExcelWorkbookXml(data: ReportExportInput): string {
  const summaryRows: Array<[string, string | number]> = [
    ["Report Scope", data.scope],
    ["Generated At", data.generatedAt],
    ["Total Headcount", data.executive.totalHeadcount],
    ["Departments Covered", data.executive.departmentsCovered],
    ["Active Projects", data.executive.activeProjects],
    ["Completed Projects", data.executive.completedProjects],
    ["Pending Approvals", data.executive.pendingApprovals],
    ["Open HR Requisitions", data.hr.openJobs],
    ["Pending Leaves", data.hr.pendingLeaves],
    ["Available Bench Staff", data.hr.benchHeadcount],
    ["Open Tasks", data.operationsAndIt.openTasks],
    ["QA Pass Rate (%)", data.qualitySecuritySupport.testPassRatePct],
    ["Open Security CVEs", data.qualitySecuritySupport.openVulnerabilities],
    ["Open Support Tickets", data.qualitySecuritySupport.openSupportTickets],
  ];

  if (data.finance) {
    summaryRows.push(
      ["Total Invoiced (INR)", data.finance.totalInvoicedInr],
      ["Paid Revenue (INR)", data.finance.paidRevenueInr],
      ["Receivables Outstanding (INR)", data.finance.receivablesInr],
      ["Approved Expenses (INR)", data.finance.approvedExpenseInr],
      ["Monthly Payroll Run (INR)", data.finance.latestMonthlyPayrollInr],
      ["Net Operating Surplus (INR)", data.finance.netOperatingSurplusInr]
    );
  }

  const renderRow = (cells: Array<string | number>) =>
    `<Row>${cells
      .map((c) => {
        const isNum = typeof c === "number" && Number.isFinite(c);
        return `<Cell><Data ss:Type="${isNum ? "Number" : "String"}">${xmlEscape(c)}</Data></Cell>`;
      })
      .join("")}</Row>`;

  const deptRows = data.executive.departmentBreakdown.map((d) =>
    renderRow([d.code, d.name, d.headcount, d.projectCount, d.annualBudgetInr ?? "RESTRICTED"])
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Executive Summary">
  <Table>
   ${renderRow(["Metric", "Value"])}
   ${summaryRows.map((r) => renderRow(r)).join("\n   ")}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Department Breakdown">
  <Table>
   ${renderRow(["Code", "Department", "Headcount", "Projects", "Annual Budget (INR)"])}
   ${deptRows.join("\n   ")}
  </Table>
 </Worksheet>
</Workbook>`;
}

export function buildReportPdfBuffer(data: ReportExportInput): Buffer {
  const lines: Array<{ text: string; bold?: boolean }> = [
    { text: `Kernl EMS — Enterprise Analytics Report (${data.scope})`, bold: true },
    { text: `Generated: ${data.generatedAt}` },
    { text: "--------------------------------------------------------------------------------" },
    { text: "EXECUTIVE SUMMARY", bold: true },
    { text: `  Headcount: ${data.executive.totalHeadcount}   Departments: ${data.executive.departmentsCovered}   Pending Approvals: ${data.executive.pendingApprovals}` },
    { text: `  Active Projects: ${data.executive.activeProjects}   Completed Projects: ${data.executive.completedProjects}` },
    { text: "HR & OPERATIONS", bold: true },
    { text: `  Open Jobs: ${data.hr.openJobs}   Pending Leaves: ${data.hr.pendingLeaves}   Bench Staff: ${data.hr.benchHeadcount}` },
    { text: `  Tasks Open/Review/Done: ${data.operationsAndIt.openTasks}/${data.operationsAndIt.inReviewTasks}/${data.operationsAndIt.completedTasks}   IT Incidents: ${data.operationsAndIt.openItIncidents}` },
  ];

  if (data.finance) {
    lines.push(
      { text: "FINANCE P&L SNAPSHOT", bold: true },
      { text: `  Total Invoiced: INR ${data.finance.totalInvoicedInr.toLocaleString("en-US")}   Collected: INR ${data.finance.paidRevenueInr.toLocaleString("en-US")}` },
      { text: `  Receivables: INR ${data.finance.receivablesInr.toLocaleString("en-US")}   Expenses: INR ${data.finance.approvedExpenseInr.toLocaleString("en-US")}` },
      { text: `  Payroll Run: INR ${data.finance.latestMonthlyPayrollInr.toLocaleString("en-US")}   Net Surplus: INR ${data.finance.netOperatingSurplusInr.toLocaleString("en-US")}` }
    );
  }

  lines.push({ text: "DEPARTMENT BREAKDOWN", bold: true });
  for (const d of data.executive.departmentBreakdown) {
    const budgetText =
      d.annualBudgetInr === null
        ? "RESTRICTED"
        : `INR ${d.annualBudgetInr.toLocaleString("en-US")}`;
    lines.push({
      text: `  ${d.code.padEnd(12)} ${d.name.slice(0, 26).padEnd(28)} Staff:${String(d.headcount).padEnd(4)} Proj:${String(d.projectCount).padEnd(4)} Budget:${budgetText}`,
    });
  }

  const streamOps: string[] = [];
  let y = 760;
  for (const line of lines.slice(0, 44)) {
    streamOps.push(
      `BT /${line.bold ? "F2" : "F1"} ${line.bold ? 11 : 9} Tf 40 ${y} Td (${pdfEscape(line.text)}) Tj ET`
    );
    y -= line.bold ? 18 : 14;
  }
  const streamContent = streamOps.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
