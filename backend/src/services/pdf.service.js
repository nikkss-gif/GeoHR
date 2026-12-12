import PDFDocument from 'pdfkit';

function formatMoney(amount, currency = 'INR') {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export function generatePayslipPdf(payroll, company) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const emp = payroll.employee;
    const currency = payroll.breakdown?.currency || emp?.salaryStructure?.currency || company?.currency || 'USD';
    const monthName = new Date(Date.UTC(payroll.year, payroll.month - 1, 1)).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });

    // Header bar
    doc.rect(48, 44, 499, 76).fill('#1E1B4B');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18).text(company?.companyName || 'GeoPlanet Solution Pvt. Ltd.', 66, 62);
    doc.font('Helvetica').fontSize(9.5).fillColor('#CBD5E1').text(
      company?.address || '408-410, 4th Floor, JTM Mall, Jagatpura, Jaipur, Rajasthan – 302017, India',
      66,
      86
    );

    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(13).text('SALARY SLIP', 380, 62, {
      align: 'right',
      width: 148,
    });
    doc.font('Helvetica').fontSize(10).fillColor('#93C5FD').text(monthName, 380, 82, {
      align: 'right',
      width: 148,
    });

    // Employee Info Box
    const infoTop = 140;
    doc.roundedRect(48, infoTop, 499, 96, 6).strokeColor('#E2E8F0').lineWidth(1).stroke();

    doc.fillColor('#64748B').font('Helvetica').fontSize(8.5);
    doc.text('EMPLOYEE NAME', 64, infoTop + 14);
    doc.text('EMPLOYEE ID', 235, infoTop + 14);
    doc.text('DEPARTMENT', 395, infoTop + 14);

    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10.5);
    doc.text(`${emp.firstName} ${emp.lastName}`, 64, infoTop + 27);
    doc.text(emp.employeeCode, 235, infoTop + 27);
    doc.text(emp.department?.name || 'General', 395, infoTop + 27);

    doc.fillColor('#64748B').font('Helvetica').fontSize(8.5);
    doc.text('DESIGNATION', 64, infoTop + 54);
    doc.text('WORKING / PRESENT DAYS', 235, infoTop + 54);
    doc.text('PAYMENT STATUS', 395, infoTop + 54);

    doc.fillColor('#0F172A').font('Helvetica').fontSize(10);
    doc.text(emp.designation, 64, infoTop + 67);
    doc.text(`${payroll.presentDays} / ${payroll.workingDays} days`, 235, infoTop + 67);
    doc.font('Helvetica-Bold').fillColor(payroll.status === 'PAID' ? '#059669' : '#2563EB');
    doc.text(payroll.status, 395, infoTop + 67);

    // Earnings & Deductions Table
    const tableTop = 260;
    const colWidth = 242;
    const leftX = 48;
    const rightX = 305;

    // Headers
    doc.rect(leftX, tableTop, colWidth, 26).fill('#F1F5F9');
    doc.rect(rightX, tableTop, colWidth, 26).fill('#F1F5F9');

    doc.fillColor('#1E293B').font('Helvetica-Bold').fontSize(9.5);
    doc.text('EARNINGS', leftX + 12, tableTop + 8);
    doc.text('AMOUNT', leftX + 140, tableTop + 8, { width: 90, align: 'right' });

    doc.text('DEDUCTIONS', rightX + 12, tableTop + 8);
    doc.text('AMOUNT', rightX + 140, tableTop + 8, { width: 90, align: 'right' });

    const earnings = payroll.breakdown?.earnings || {
      basicSalary: payroll.basicSalary,
      allowances: payroll.totalAllowances,
    };
    const deductions = payroll.breakdown?.deductions || {
      totalDeductions: payroll.totalDeductions,
    };

    const earningRows = [
      ['Basic Salary', earnings.basicSalary ?? payroll.basicSalary],
      ['House Rent Allowance (HRA)', earnings.hra ?? 0],
      ['Transport Allowance', earnings.transportAllowance ?? 0],
      ['Medical Allowance', earnings.medicalAllowance ?? 0],
      ['Special Allowance', earnings.specialAllowance ?? 0],
      ['Performance Bonus', earnings.bonus ?? 0],
    ];

    const deductionRows = [
      ['Provident Fund (PF)', deductions.pfDeduction ?? 0],
      ['Income Tax (TDS)', deductions.taxDeduction ?? 0],
      ['Professional Tax', deductions.professionalTax ?? 0],
      ['Unpaid Leave Deduction', deductions.unpaidLeaveDeduction ?? 0],
      ['Other Deductions', deductions.otherDeductions ?? 0],
    ];

    let y = tableTop + 36;
    doc.font('Helvetica').fontSize(9.5);
    const maxRows = Math.max(earningRows.length, deductionRows.length);

    for (let i = 0; i < maxRows; i++) {
      if (earningRows[i]) {
        doc.fillColor('#334155').text(earningRows[i][0], leftX + 12, y);
        doc.fillColor('#0F172A').text(formatMoney(earningRows[i][1], currency), leftX + 140, y, {
          width: 90,
          align: 'right',
        });
      }
      if (deductionRows[i]) {
        doc.fillColor('#334155').text(deductionRows[i][0], rightX + 12, y);
        doc.fillColor('#0F172A').text(formatMoney(deductionRows[i][1], currency), rightX + 140, y, {
          width: 90,
          align: 'right',
        });
      }
      y += 24;
    }

    // Totals Row
    const totalsY = y + 8;
    doc.rect(leftX, totalsY, colWidth, 28).fill('#F8FAFC').strokeColor('#E2E8F0').stroke();
    doc.rect(rightX, totalsY, colWidth, 28).fill('#F8FAFC').strokeColor('#E2E8F0').stroke();

    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0F172A');
    doc.text('Gross Earnings', leftX + 12, totalsY + 9);
    doc.text(formatMoney(payroll.grossSalary, currency), leftX + 140, totalsY + 9, {
      width: 90,
      align: 'right',
    });

    doc.text('Total Deductions', rightX + 12, totalsY + 9);
    doc.text(formatMoney(payroll.totalDeductions, currency), rightX + 140, totalsY + 9, {
      width: 90,
      align: 'right',
    });

    // Net Salary Banner
    const netY = totalsY + 48;
    doc.roundedRect(48, netY, 499, 64, 6).fill('#EEF2FF').strokeColor('#C7D2FE').stroke();
    doc.fillColor('#312E81').font('Helvetica-Bold').fontSize(11).text('NET PAYABLE SALARY', 68, netY + 14);
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text(
      payroll.paymentRef
        ? `Payment Ref: ${payroll.paymentRef}  •  Bank: ${emp?.salaryStructure?.bankName || 'Direct Deposit'}`
        : `Bank: ${emp?.salaryStructure?.bankName || 'Direct Deposit'}`,
      68,
      netY + 34
    );

    doc.fillColor('#1E1B4B').font('Helvetica-Bold').fontSize(20).text(
      formatMoney(payroll.netSalary, currency),
      330,
      netY + 19,
      { width: 196, align: 'right' }
    );

    // Footer
    doc.fillColor('#94A3B8').font('Helvetica').fontSize(8.5).text(
      'This is a system-generated payslip from VeloceHR and does not require a physical signature.',
      48,
      745,
      { align: 'center', width: 499 }
    );

    doc.end();
  });
}
