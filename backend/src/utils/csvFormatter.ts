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
