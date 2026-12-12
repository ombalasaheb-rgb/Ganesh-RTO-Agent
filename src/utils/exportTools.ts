import { jsPDF } from 'jspdf';
import type { AdminApplicationSummary, AdminPayment } from '../types/app.ts';
import type { AutomationRulesConfig } from '../shared/rtoLogic.ts';

export function downloadReceiptPdf(
  app: AdminApplicationSummary,
  payment: AdminPayment,
  settings: AutomationRulesConfig,
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });
  const w = doc.internal.pageSize.getWidth();

  // Shop signboard blue header bar
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, w, 34, 'F');
  // Yellow accent strip
  doc.setFillColor(250, 204, 21);
  doc.rect(0, 34, w, 3, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.shopName.toUpperCase(), 12, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('All RTO Online & Offline Work Done Here', 12, 19.5);
  doc.text(settings.shopAddress, 12, 24.5);
  doc.text(
    `Agent: ${settings.agentName}  |  Call/WhatsApp: ${settings.phonePrimary}, ${settings.phoneSecondary}`,
    12,
    29.5,
  );

  // Receipt title
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('FEE PAYMENT RECEIPT', 12, 47);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Receipt No: ${payment.receiptNo}`, w - 12, 46, { align: 'right' });
  const dateStr = new Date(payment.receivedAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.text(`Date: ${dateStr}`, w - 12, 52, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.line(12, 57, w - 12, 57);

  const rows: Array<[string, string]> = [
    ['Tracking ID', app.trackingId],
    ['Customer Name', app.customerName],
    ['Mobile Number', app.mobile],
    ['Aadhaar (Masked)', app.aadhaarMasked || '—'],
    ['Service', app.serviceNameEn || app.serviceSlug],
    ['Vehicle Type', app.vehicleType],
    ['Payment Mode', payment.mode.toUpperCase()],
    ['Reference No.', payment.referenceNo || '—'],
    ['Remarks', payment.remarks || 'RTO Service Fee'],
  ];

  let y = 66;
  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(`${label}:`, 12, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(String(value).slice(0, 48), 52, y);
    y += 7.5;
  }

  // Amount box
  y += 4;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(12, y, w - 24, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(29, 78, 216);
  doc.text(`Amount Received: Rs. ${payment.amount.toLocaleString('en-IN')}`, 18, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const balance = Math.max(0, app.totalFee - app.paidAmount);
  doc.text(
    `Total Fee: Rs. ${app.totalFee}   |   Total Paid: Rs. ${app.paidAmount}   |   Balance: Rs. ${balance}`,
    18,
    y + 18,
  );

  // Signature + mandatory disclaimer
  y += 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Received By: ${payment.receivedBy}`, 12, y);
  doc.text('Authorized Signature', w - 12, y, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.line(12, 192, w - 12, 192);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Private agent service, not a government office.', w / 2, 198, { align: 'center' });
  doc.text(
    `Track your status online at ${settings.websiteUrl || 'virajonlineservices.in'}`,
    w / 2,
    203,
    { align: 'center' },
  );

  doc.save(`Viraj_Receipt_${payment.receiptNo}.pdf`);
}

function escapeXmlCell(value: string | number): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula injection characters
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return safe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Exports all filtered applications as an Excel SpreadsheetML (.xls) file with UTF-8 Unicode
 * support (Marathi/Hindi/English) and formula-injection protection, zero external dependencies.
 */
export function exportApplicationsToExcel(apps: AdminApplicationSummary[]) {
  const headers = [
    'Tracking ID',
    'Customer Name',
    'Mobile',
    'Service',
    'Vehicle Type',
    'Status',
    'Source',
    'Language',
    'Aadhaar (Last 4)',
    'Total Fee (INR)',
    'Paid (INR)',
    'Balance (INR)',
    'LL Issue Date',
    'Driving Test Date',
    'LMV Licence Date',
    'Licence Expiry',
    'RC Expiry',
    'Fitness Expiry',
    'Insurance Expiry',
    'Address',
    'Notes',
    'Created Date',
  ];

  const rowsXml = apps
    .map((a) => {
      const cells: Array<{ val: string | number; type: 'String' | 'Number' }> = [
        { val: a.trackingId, type: 'String' },
        { val: a.customerName, type: 'String' },
        { val: a.mobile, type: 'String' },
        { val: a.serviceNameEn, type: 'String' },
        { val: a.vehicleType, type: 'String' },
        { val: a.status, type: 'String' },
        { val: a.source, type: 'String' },
        { val: a.language.toUpperCase(), type: 'String' },
        { val: a.aadhaarMasked, type: 'String' },
        { val: a.totalFee, type: 'Number' },
        { val: a.paidAmount, type: 'Number' },
        { val: Math.max(0, a.totalFee - a.paidAmount), type: 'Number' },
        { val: a.llIssueDate || '', type: 'String' },
        { val: a.drivingTestDate || '', type: 'String' },
        { val: a.lmvLicenceDate || '', type: 'String' },
        { val: a.licenceExpiryDate || '', type: 'String' },
        { val: a.rcExpiryDate || '', type: 'String' },
        { val: a.fitnessExpiryDate || '', type: 'String' },
        { val: a.insuranceExpiryDate || '', type: 'String' },
        { val: a.address, type: 'String' },
        { val: a.notes, type: 'String' },
        { val: new Date(a.createdAt).toISOString().slice(0, 10), type: 'String' },
      ];
      const cellTags = cells
        .map(
          (c) =>
            `<Cell><Data ss:Type="${c.type}">${
              c.type === 'Number' ? Number(c.val) || 0 : escapeXmlCell(c.val)
            }</Data></Cell>`,
        )
        .join('');
      return `<Row>${cellTags}</Row>`;
    })
    .join('\n');

  const headerTags = headers
    .map((h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXmlCell(h)}</Data></Cell>`)
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#1D4ED8" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="RTO Customers">
    <Table>
      <Row>${headerTags}</Row>
      ${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `Viraj_Online_Services_${today}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
