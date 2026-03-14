/// <reference types="jest" />

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { ExportService } from '../../src/services/ExportService';
import * as jwt from '../../src/utils/jwt';

jest.mock('../../src/services/ExportService');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;
const projectId = 100;
const repositoryId = 200;

describe('Export API', () => {
  const mockExportService = ExportService as jest.Mocked<typeof ExportService>;

  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock JWT verification to return a valid token
    (jwt.verifyToken as jest.Mock).mockReturnValue({
      userId,
      email: 'test@example.com',
    });
  });

  describe('GET /api/exports/projects/:id/csv', () => {
    it('should export project finances as CSV', async () => {
      const csvData = 'Date,Type,Category,Amount,Description\n2026-03-14,income,Project,500.00,';
      (mockExportService.exportProjectFinances as jest.Mock).mockResolvedValue(
        Buffer.from(csvData)
      );

      const response = await request(app)
        .get(`/api/exports/projects/${projectId}/csv`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain(`project-${projectId}-finances.csv`);
      expect(response.text).toContain('Date');
      expect(response.text).toContain('income');
      expect(mockExportService.exportProjectFinances).toHaveBeenCalledWith(
        userId,
        projectId,
        'csv',
        undefined,
        undefined
      );
    });

    it('should filter by date range', async () => {
      const csvData = 'Date,Type,Category,Amount,Description\n2026-03-14,income,Project,500.00,';
      (mockExportService.exportProjectFinances as jest.Mock).mockResolvedValue(
        Buffer.from(csvData)
      );

      const startDate = '2026-03-01';
      const endDate = '2026-03-31';
      const response = await request(app)
        .get(
          `/api/exports/projects/${projectId}/csv?startDate=${startDate}&endDate=${endDate}`
        )
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(mockExportService.exportProjectFinances).toHaveBeenCalledWith(
        userId,
        projectId,
        'csv',
        startDate,
        endDate
      );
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
      const pdfBuffer = Buffer.from('PDF content');
      (mockExportService.exportProjectFinances as jest.Mock).mockResolvedValue(pdfBuffer);

      const response = await request(app)
        .get(`/api/exports/projects/${projectId}/pdf`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('application/pdf');
      expect(response.headers['content-disposition']).toContain(`project-${projectId}-invoice.pdf`);
      expect(mockExportService.exportProjectFinances).toHaveBeenCalledWith(
        userId,
        projectId,
        'pdf',
        undefined,
        undefined
      );
    });
  });

  describe('GET /api/exports/repositories/:id/commits/csv', () => {
    it('should export commit history as CSV', async () => {
      const csvData = 'Date,Time,Hash,Author,Message,FilesChanged,Additions,Deletions\n2026-03-14,10:30:00,abc123d,Test Author,Initial commit,5,100,10';
      (mockExportService.exportCommitHistory as jest.Mock).mockResolvedValue(
        Buffer.from(csvData)
      );

      const response = await request(app)
        .get(`/api/exports/repositories/${repositoryId}/commits/csv`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain(`commits-${repositoryId}.csv`);
      expect(response.text).toContain('Hash');
      expect(response.text).toContain('abc123d');
      expect(mockExportService.exportCommitHistory).toHaveBeenCalledWith(
        userId,
        repositoryId,
        'csv',
        undefined,
        undefined
      );
    });
  });

  describe('GET /api/exports/repositories/:id/commits/pdf', () => {
    it('should export commits as PDF', async () => {
      const txtData = 'Commit History Export\n\nabc123d - Test Author - Initial commit';
      (mockExportService.exportCommitHistory as jest.Mock).mockResolvedValue(
        Buffer.from(txtData)
      );

      const response = await request(app)
        .get(`/api/exports/repositories/${repositoryId}/commits/pdf`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
      expect(response.headers['content-disposition']).toContain(`commits-${repositoryId}.txt`);
      expect(mockExportService.exportCommitHistory).toHaveBeenCalledWith(
        userId,
        repositoryId,
        'pdf',
        undefined,
        undefined
      );
    });
  });
});
