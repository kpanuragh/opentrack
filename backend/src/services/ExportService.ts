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
