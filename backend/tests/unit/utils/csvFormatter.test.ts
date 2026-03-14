/// <reference types="jest" />

/**
 * Unit tests for CsvFormatter utility
 */

import { CsvFormatter } from '../../../src/utils/csvFormatter';

describe('CsvFormatter', () => {
  describe('toCSV', () => {
    it('should convert array of objects to CSV string', () => {
      const data = [
        { name: 'John', age: 30, city: 'New York' },
        { name: 'Jane', age: 25, city: 'Los Angeles' },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('name,age,city');
      expect(csv).toContain('John,30,New York');
      expect(csv).toContain('Jane,25,Los Angeles');
    });

    it('should handle custom headers', () => {
      const data = [
        { name: 'John', age: 30, city: 'New York' },
        { name: 'Jane', age: 25, city: 'Los Angeles' },
      ];

      const csv = CsvFormatter.toCSV(data, ['name', 'age']);

      expect(csv).toContain('name,age');
      expect(csv).not.toContain('city');
      expect(csv).toContain('John,30');
      expect(csv).toContain('Jane,25');
    });

    it('should escape fields with commas', () => {
      const data = [
        { description: 'Item, with comma', amount: 100 },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('"Item, with comma"');
    });

    it('should escape fields with quotes', () => {
      const data = [
        { description: 'Item "quoted"', amount: 100 },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('Item ""quoted""');
    });

    it('should escape fields with newlines', () => {
      const data = [
        { description: 'Item\nwith newline', amount: 100 },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('"Item\nwith newline"');
    });

    it('should handle empty array', () => {
      const data: Record<string, any>[] = [];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toBe('');
    });

    it('should handle null and undefined values', () => {
      const data = [
        { name: 'John', description: null },
        { name: 'Jane', description: undefined },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('John,');
      expect(csv).toContain('Jane,');
    });

    it('should handle financial data with proper escaping', () => {
      const data = [
        { Date: '2026-03-14', Type: 'income', Category: 'Project', Amount: '500.00', Description: 'Client payment' },
        { Date: '2026-03-13', Type: 'expense', Category: 'Tools', Amount: '50.00', Description: 'Software license, renewal' },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('Date,Type,Category,Amount,Description');
      expect(csv).toContain('2026-03-14,income,Project,500.00,Client payment');
      expect(csv).toContain('"Software license, renewal"');
    });

    it('should handle commit data', () => {
      const data = [
        { Date: '2026-03-14', Time: '10:30:00', Hash: 'abc123d', Author: 'John Doe', Message: 'Fix: resolve issues' },
      ];

      const csv = CsvFormatter.toCSV(data);

      expect(csv).toContain('Date,Time,Hash,Author,Message');
      expect(csv).toContain('2026-03-14,10:30:00,abc123d,John Doe,Fix: resolve issues');
    });
  });
});
