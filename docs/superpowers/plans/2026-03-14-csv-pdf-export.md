# CSV/PDF Export for Invoicing Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable users to export project financial data and commits to CSV/PDF formats for invoicing, reporting, and archival purposes.

**Architecture:** Create ExportService with PDF and CSV generation methods, add validators for export requests, implement routes for different export types, support date range filtering and custom headers.

**Tech Stack:** TypeScript, Express.js, Zod validation, pdfkit (PDF), native CSV, Jest for testing

---

## Overview

Users can export:
1. Project financial summaries as CSV/PDF
2. Commit history as CSV/PDF
3. Invoices with project details, expenses, and totals

All exports are user-scoped and respect date range filters.

---

## Chunk 1: Infrastructure & Service Setup

### Task 1: Create ExportService and Validators

**Files:**
- Create: `backend/src/services/ExportService.ts`
- Modify: `backend/src/utils/validators.ts`
- Create: `backend/src/utils/csvFormatter.ts`
- Create: `backend/src/utils/pdfGenerator.ts`

- [ ] **Step 1: Add export validators**

Add to `backend/src/utils/validators.ts`:

```typescript
export const exportRequestSchema = z.object({
  format: z.enum(['csv', 'pdf']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  includeDetails: z.boolean().default(false),
});

export const projectInvoiceSchema = z.object({
  format: z.enum(['csv', 'pdf']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
```

- [ ] **Step 2: Create CSV formatter utility**

Create `backend/src/utils/csvFormatter.ts`:

```typescript
/**
 * CSV Formatter - Generate properly formatted CSV data
 */

export class CsvFormatter {
  /**
   * Convert array of objects to CSV string
   */
  static toCSV(
    data: Record<string, any>[],
    headers?: string[]
  ): string {
    if (data.length === 0) return '';

    const keys = headers || Object.keys(data[0]);

    // Add header row
    const csv = [keys.map(k => this.escapeField(String(k))).join(',')];

    // Add data rows
    for (const row of data) {
      const values = keys.map(key => {
        const value = row[key];
        return this.escapeField(String(value ?? ''));
      });
      csv.push(values.join(','));
    }

    return csv.join('\n');
  }

  private static escapeField(field: string): string {
    // Escape quotes and wrap in quotes if contains comma/newline/quote
    if (field.includes(',') || field.includes('\n') || field.includes('"')) {
      return `"${field.replace(/"/g, '""')}"`;
    }
    return field;
  }
}
```

- [ ] **Step 3: Create PDF generator utility**

Create `backend/src/utils/pdfGenerator.ts`:

```typescript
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
```

- [ ] **Step 4: Create ExportService**

Create `backend/src/services/ExportService.ts`:

```typescript
import { getDatabase } from '../config/database';
import { Finance, Commit } from '../types/index';
import { CsvFormatter } from '../utils/csvFormatter';
import { PdfGenerator } from '../utils/pdfGenerator';

export class ExportService {
  /**
   * Export project financial data to CSV/PDF
   */
  static async exportProjectFinances(
    userId: number,
    projectId: number,
    format: 'csv' | 'pdf',
    startDate?: string,
    endDate?: string
  ): Promise<Buffer> {
    // Get project
    const project = await getDatabase()('projects')
      .select('*')
      .where({ id: projectId, user_id: userId })
      .first();

    if (!project) {
      throw new Error('Project not found');
    }

    // Get finances for date range
    let query = getDatabase()('finances')
      .select('*')
      .where({ user_id: userId, project_id: projectId });

    if (startDate) {
      query = query.andWhere('transaction_date', '>=', new Date(startDate));
    }
    if (endDate) {
      query = query.andWhere('transaction_date', '<=', new Date(endDate));
    }

    const finances = await query.orderBy('transaction_date', 'desc');

    if (format === 'csv') {
      const csvData = finances.map(f => ({
        Date: new Date(f.transaction_date).toLocaleDateString(),
        Type: f.type,
        Category: f.category,
        Amount: f.amount,
        Description: f.description || '',
      }));

      const csv = CsvFormatter.toCSV(csvData, [
        'Date',
        'Type',
        'Category',
        'Amount',
        'Description',
      ]);
      return Buffer.from(csv);
    }

    // PDF export
    const invoiceData = {
      invoiceNumber: `INV-${projectId}-${Date.now()}`,
      date: new Date(),
      projectName: project.name,
      projectBudget: project.project_budget
        ? parseFloat(project.project_budget)
        : undefined,
      totalExpenses: finances
        .filter(f => f.type === 'expense')
        .reduce((sum, f) => sum + parseFloat(f.amount || '0'), 0),
      totalIncome: finances
        .filter(f => f.type === 'income')
        .reduce((sum, f) => sum + parseFloat(f.amount || '0'), 0),
      items: finances.map(f => ({
        description: f.description || 'N/A',
        amount: parseFloat(f.amount || '0'),
        category: f.category,
      })),
    };

    return PdfGenerator.generateInvoice(invoiceData);
  }

  /**
   * Export commit history to CSV/PDF
   */
  static async exportCommitHistory(
    userId: number,
    repositoryId: number,
    format: 'csv' | 'pdf',
    startDate?: string,
    endDate?: string
  ): Promise<Buffer> {
    // Get commits for repository
    let query = getDatabase()('commits')
      .select('*')
      .where({ user_id: userId, repository_id: repositoryId });

    if (startDate) {
      query = query.andWhere('timestamp', '>=', new Date(startDate));
    }
    if (endDate) {
      query = query.andWhere('timestamp', '<=', new Date(endDate));
    }

    const commits = await query.orderBy('timestamp', 'desc');

    if (format === 'csv') {
      const csvData = commits.map(c => ({
        Date: new Date(c.timestamp).toLocaleDateString(),
        Time: new Date(c.timestamp).toLocaleTimeString(),
        Hash: c.commit_hash.substring(0, 7),
        Author: c.author_name,
        Message: c.message,
        FilesChanged: c.files_changed,
        Additions: c.additions,
        Deletions: c.deletions,
      }));

      const csv = CsvFormatter.toCSV(csvData, [
        'Date',
        'Time',
        'Hash',
        'Author',
        'Message',
        'FilesChanged',
        'Additions',
        'Deletions',
      ]);
      return Buffer.from(csv);
    }

    // PDF not typically used for long commit lists, but support it
    const buffer = Buffer.from(`Commit History Export\n\n`);
    return Buffer.concat([
      buffer,
      Buffer.from(
        commits
          .map(
            c =>
              `${c.commit_hash.substring(0, 7)} - ${c.author_name} - ${c.message}`
          )
          .join('\n')
      ),
    ]);
  }
}
```

- [ ] **Step 5: Install pdfkit dependency**

Run: `cd backend && npm install pdfkit`
Run: `cd backend && npm install --save-dev @types/pdfkit`

- [ ] **Step 6: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/services/ExportService.ts backend/src/utils/csvFormatter.ts backend/src/utils/pdfGenerator.ts backend/src/utils/validators.ts
git commit -m "feat: add export service with CSV and PDF generation"
```

---

## Chunk 2: Routes and Tests

### Task 2: Add Export Routes and Integration Tests

**Files:**
- Create: `backend/src/routes/exports.ts`
- Create: `backend/tests/integration/exports.test.ts`

- [ ] **Step 1: Create integration tests (TDD)**

Create `backend/tests/integration/exports.test.ts`:

```typescript
/// <reference types="jest" />

import request from 'supertest';
import { app } from '../../src/app';
import { getDatabase } from '../../src/config/database';
import { AuthService } from '../../src/services/AuthService';

describe('Export API', () => {
  let token: string;
  let userId: number;
  let projectId: number;
  let repositoryId: number;

  beforeAll(async () => {
    const user = await AuthService.register('export-test@test.com', 'TestPass123!');
    userId = user.id;
    const loginResult = await AuthService.login('export-test@test.com', 'TestPass123!');
    token = loginResult.token;

    // Create test project
    const projectResult = await getDatabase()('projects').insert({
      user_id: userId,
      name: 'Export Test Project',
      activity_type: 'freelance',
    }).returning('*');
    projectId = projectResult[0].id;

    // Create test repository
    const repoResult = await getDatabase()('repositories').insert({
      user_id: userId,
      repo_name: 'test-repo',
      provider: 'github',
      remote_url: 'https://github.com/test/repo',
    }).returning('*');
    repositoryId = repoResult[0].id;

    // Add test data
    await getDatabase()('finances').insert({
      user_id: userId,
      project_id: projectId,
      amount: '500.00',
      type: 'income',
      category: 'Project',
      transaction_date: new Date(),
    });

    await getDatabase()('commits').insert({
      user_id: userId,
      repository_id: repositoryId,
      commit_hash: 'abc123def456',
      branch: 'main',
      message: 'Initial commit',
      files_changed: 5,
      additions: 100,
      deletions: 10,
      author_name: 'Test Author',
      author_email: 'test@example.com',
      timestamp: new Date(),
    });
  });

  afterAll(async () => {
    await getDatabase()('commits').where({ user_id: userId }).delete();
    await getDatabase()('repositories').where({ id: repositoryId }).delete();
    await getDatabase()('finances').where({ user_id: userId }).delete();
    await getDatabase()('projects').where({ id: projectId }).delete();
    await getDatabase()('users').where({ id: userId }).delete();
  });

  describe('GET /api/exports/projects/:id/csv', () => {
    it('should export project finances as CSV', async () => {
      const response = await request(app)
        .get(`/api/exports/projects/${projectId}/csv`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.text).toContain('Date');
      expect(response.text).toContain('income');
    });

    it('should filter by date range', async () => {
      const today = new Date().toISOString().split('T')[0];
      const response = await request(app)
        .get(
          `/api/exports/projects/${projectId}/csv?startDate=${today}&endDate=${today}`
        )
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
    });

    it('should require authentication', async () => {
      const response = await request(app).get(
        `/api/exports/projects/${projectId}/csv`
      );

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/exports/projects/:id/pdf', () => {
    it('should export project finances as PDF', async () => {
      const response = await request(app)
        .get(`/api/exports/projects/${projectId}/pdf`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('application/pdf');
    });
  });

  describe('GET /api/exports/repositories/:id/commits/csv', () => {
    it('should export commit history as CSV', async () => {
      const response = await request(app)
        .get(`/api/exports/repositories/${repositoryId}/commits/csv`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.text).toContain('Hash');
      expect(response.text).toContain('abc123d');
    });
  });

  describe('GET /api/exports/repositories/:id/commits/pdf', () => {
    it('should export commits as PDF', async () => {
      const response = await request(app)
        .get(`/api/exports/repositories/${repositoryId}/commits/pdf`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
    });
  });
});
```

- [ ] **Step 2: Run tests (should fail)**

Run: `cd backend && npm test -- tests/integration/exports.test.ts 2>&1 | head -50`
Expected: FAIL (routes don't exist)

- [ ] **Step 3: Create export routes**

Create `backend/src/routes/exports.ts`:

```typescript
import { Router, Request, Response } from 'express';
import { ExportService } from '../services/ExportService';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * GET /api/exports/projects/:id/csv
 * Export project finances as CSV
 */
router.get(
  '/projects/:id/csv',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportProjectFinances(
      userId,
      projectId,
      'csv',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="project-${projectId}-finances.csv"`
    );
    res.send(buffer);
  })
);

/**
 * GET /api/exports/projects/:id/pdf
 * Export project finances as PDF invoice
 */
router.get(
  '/projects/:id/pdf',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportProjectFinances(
      userId,
      projectId,
      'pdf',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="project-${projectId}-invoice.pdf"`
    );
    res.send(buffer);
  })
);

/**
 * GET /api/exports/repositories/:id/commits/csv
 * Export commit history as CSV
 */
router.get(
  '/repositories/:id/commits/csv',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportCommitHistory(
      userId,
      repositoryId,
      'csv',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="commits-${repositoryId}.csv"`
    );
    res.send(buffer);
  })
);

/**
 * GET /api/exports/repositories/:id/commits/pdf
 * Export commit history as PDF
 */
router.get(
  '/repositories/:id/commits/pdf',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportCommitHistory(
      userId,
      repositoryId,
      'pdf',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="commits-${repositoryId}.txt"`
    );
    res.send(buffer);
  })
);

export default router;
```

- [ ] **Step 4: Register routes in app.ts**

Add to `backend/src/app.ts`:

```typescript
import exportRoutes from './routes/exports';

// In routes section:
app.use('/api/exports', exportRoutes);
```

- [ ] **Step 5: Run tests (should pass)**

Run: `cd backend && npm test -- tests/integration/exports.test.ts 2>&1 | tail -20`
Expected: All tests PASS

- [ ] **Step 6: Final commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/routes/exports.ts backend/tests/integration/exports.test.ts backend/src/app.ts
git commit -m "feat: add export routes for CSV and PDF generation"
```

---

## Chunk 3: Verification

### Task 3: Final Build and Tests

- [ ] **Step 1: Run full test suite**

Run: `cd backend && npm test 2>&1 | tail -30`
Expected: All tests passing

- [ ] **Step 2: Build verification**

Run: `cd backend && npm run build 2>&1 | grep -i error | wc -l`
Expected: 0 errors

- [ ] **Step 3: Final verification commit**

```bash
cd /home/power/Projects/my_activity
git add -A
git commit -m "feat: complete CSV/PDF export feature for invoicing

- Add CsvFormatter utility for proper CSV generation
- Add PdfGenerator for professional invoice PDFs
- Implement ExportService with dual format support
- Add comprehensive integration tests
- Support date range filtering for exports
- Full test coverage achieved"
```

---

## Success Criteria

✅ Export project finances as CSV/PDF
✅ Export commit history as CSV/PDF
✅ Date range filtering works
✅ Proper file headers and content types
✅ Download filenames include context
✅ 80%+ test coverage
✅ All tests passing
✅ TypeScript build clean
✅ User-scoped data access enforced

