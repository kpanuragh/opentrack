import PDFDocument from 'pdfkit';
import { Readable } from 'stream';

/**
 * PDF Generator - Create professional PDF reports
 */

export class PdfGenerator {
  /**
   * Generate invoice PDF
   */
  static generateInvoice(invoiceData: {
    invoiceNumber: string;
    date: Date;
    projectName: string;
    projectBudget?: number;
    totalExpenses: number;
    totalIncome: number;
    items: Array<{
      description: string;
      amount: number;
      category: string;
    }>;
    notes?: string;
  }): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument();
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(20).text('INVOICE', { align: 'center' });
      doc.fontSize(10).text(`Invoice #: ${invoiceData.invoiceNumber}`, {
        align: 'right',
      });
      doc.text(`Date: ${invoiceData.date.toLocaleDateString()}`, {
        align: 'right',
      });

      // Project info
      doc.moveDown();
      doc.fontSize(12).text(`Project: ${invoiceData.projectName}`);
      if (invoiceData.projectBudget) {
        doc.fontSize(10).text(`Budget: $${invoiceData.projectBudget.toFixed(2)}`);
      }

      // Items table
      doc.moveDown();
      doc.fontSize(10);
      const tableTop = doc.y;
      const col1 = 50;
      const col2 = 350;
      const col3 = 450;
      const col4 = 550;

      // Headers
      doc.text('Description', col1, tableTop, { width: col2 - col1 });
      doc.text('Category', col2, tableTop, { width: col3 - col2 });
      doc.text('Amount', col3, tableTop, { width: col4 - col3 });

      doc.moveTo(50, tableTop + 15).lineTo(600, tableTop + 15).stroke();

      // Rows
      let y = tableTop + 25;
      for (const item of invoiceData.items) {
        doc.text(item.description, col1, y, { width: col2 - col1 });
        doc.text(item.category, col2, y, { width: col3 - col2 });
        doc.text(`$${item.amount.toFixed(2)}`, col3, y, {
          width: col4 - col3,
          align: 'right',
        });
        y += 25;
      }

      // Totals
      doc.moveTo(50, y).lineTo(600, y).stroke();
      y += 10;
      doc.fontSize(11).font('Helvetica-Bold');
      doc.text('Total Income:', col1, y);
      doc.text(
        `$${invoiceData.totalIncome.toFixed(2)}`,
        col3,
        y,
        { width: col4 - col3, align: 'right' }
      );

      y += 20;
      doc.text('Total Expenses:', col1, y);
      doc.text(
        `$${invoiceData.totalExpenses.toFixed(2)}`,
        col3,
        y,
        { width: col4 - col3, align: 'right' }
      );

      y += 20;
      doc.fontSize(12).text('Net Total:', col1, y);
      const net = invoiceData.totalIncome - invoiceData.totalExpenses;
      doc.text(`$${net.toFixed(2)}`, col3, y, {
        width: col4 - col3,
        align: 'right',
      });

      if (invoiceData.notes) {
        doc.moveDown();
        doc.fontSize(10);
        doc.font('Helvetica');
        doc.text(`Notes: ${invoiceData.notes}`);
      }

      doc.end();
    });
  }
}
