/// <reference types="jest" />

/**
 * Unit tests for PdfGenerator utility
 */

import { PdfGenerator } from '../../../src/utils/pdfGenerator';

describe('PdfGenerator', () => {
  describe('generateInvoice', () => {
    it('should generate a PDF buffer', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-001',
        date: new Date('2026-03-14'),
        projectName: 'Website Redesign',
        projectBudget: 5000,
        totalExpenses: 1200,
        totalIncome: 4500,
        items: [
          {
            description: 'Design work',
            amount: 2000,
            category: 'Design',
          },
          {
            description: 'Development',
            amount: 2500,
            category: 'Development',
          },
        ],
        notes: 'Thank you for your business',
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle invoice without budget', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-002',
        date: new Date('2026-03-14'),
        projectName: 'Consulting',
        totalExpenses: 500,
        totalIncome: 2000,
        items: [
          {
            description: 'Consultation hours',
            amount: 2000,
            category: 'Service',
          },
        ],
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle invoice without notes', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-003',
        date: new Date('2026-03-14'),
        projectName: 'Project',
        totalExpenses: 100,
        totalIncome: 1000,
        items: [
          {
            description: 'Work',
            amount: 1000,
            category: 'Work',
          },
        ],
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle empty items array', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-004',
        date: new Date('2026-03-14'),
        projectName: 'Empty Project',
        totalExpenses: 0,
        totalIncome: 0,
        items: [],
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle large amounts with proper formatting', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-005',
        date: new Date('2026-03-14'),
        projectName: 'Large Project',
        projectBudget: 50000.99,
        totalExpenses: 12345.67,
        totalIncome: 45000.50,
        items: [
          {
            description: 'Item 1',
            amount: 15000.25,
            category: 'Category 1',
          },
          {
            description: 'Item 2',
            amount: 30000.25,
            category: 'Category 2',
          },
        ],
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle special characters in project name and descriptions', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-006',
        date: new Date('2026-03-14'),
        projectName: 'Project & "Quotes" Test',
        totalExpenses: 100,
        totalIncome: 1000,
        items: [
          {
            description: 'Work on "Special" Tasks',
            amount: 1000,
            category: 'Work & Development',
          },
        ],
        notes: 'Notes with "quotes" & special chars',
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle very long descriptions', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-007',
        date: new Date('2026-03-14'),
        projectName: 'Project with Long Descriptions',
        totalExpenses: 100,
        totalIncome: 1000,
        items: [
          {
            description: 'This is a very long description that should be handled properly by the PDF generator without breaking the layout or causing issues. It contains multiple sentences and should wrap correctly in the PDF document.',
            amount: 1000,
            category: 'Development',
          },
        ],
      };

      const buffer = await PdfGenerator.generateInvoice(invoiceData);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });
  });
});
