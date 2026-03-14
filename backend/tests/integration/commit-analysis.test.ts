/// <reference types="jest" />

/**
 * Integration tests for Commit Analysis API endpoints
 * Tests analysis, statistics, and batch processing
 */

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { CommitAnalysisService } from '../../src/services/CommitAnalysisService';
import { CommitModel } from '../../src/models/Commit';
import * as jwt from '../../src/utils/jwt';

// Mock CommitAnalysisService and CommitModel
jest.mock('../../src/services/CommitAnalysisService');
jest.mock('../../src/models/Commit');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

describe('Commit Analysis API Endpoints', () => {
  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (jwt.verifyToken as jest.Mock).mockReturnValue({ userId });
  });

  describe('POST /api/analysis/commits - Analyze Commits', () => {
    it('should analyze unanalyzed commits for authenticated user', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(5);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({ limit: 100 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.analyzed).toBe(5);
      expect(response.body.error).toBeNull();
      expect(CommitAnalysisService.analyzeUserCommits).toHaveBeenCalledWith(userId, 100);
    });

    it('should use default limit when not provided', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(3);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.data.analyzed).toBe(3);
      expect(CommitAnalysisService.analyzeUserCommits).toHaveBeenCalledWith(userId, 100);
    });

    it('should use custom limit when provided', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(2);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({ limit: 50 });

      expect(response.status).toBe(200);
      expect(response.body.data.analyzed).toBe(2);
      expect(CommitAnalysisService.analyzeUserCommits).toHaveBeenCalledWith(userId, 50);
    });

    it('should return 0 when no commits to analyze', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(0);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.data.analyzed).toBe(0);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/analysis/commits')
        .send({ limit: 100 });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle service errors gracefully', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({});

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/analysis/commits/statistics - Get Statistics', () => {
    it('should return analysis statistics for authenticated user', async () => {
      const mockStats = {
        byType: {
          feature: 10,
          bugfix: 5,
          refactor: 3,
          docs: 2,
          test: 4,
          chore: 1,
          other: 0,
        },
        byTag: {
          'large-change': 2,
          'major-additions': 3,
          'major-deletions': 1,
        },
        totalAnalyzed: 25,
      };

      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockResolvedValue(mockStats);

      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockStats);
      expect(response.body.error).toBeNull();
      expect(CommitAnalysisService.getAnalysisStats).toHaveBeenCalledWith(userId, undefined, undefined);
    });

    it('should support date range filtering with startDate', async () => {
      const mockStats = {
        byType: { feature: 5, bugfix: 2 },
        byTag: { 'large-change': 1 },
        totalAnalyzed: 7,
      };

      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockResolvedValue(mockStats);

      const startDate = '2026-01-01T00:00:00Z';
      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .query({ startDate })
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data.totalAnalyzed).toBe(7);
      expect(CommitAnalysisService.getAnalysisStats).toHaveBeenCalledWith(
        userId,
        new Date(startDate),
        undefined
      );
    });

    it('should support date range filtering with endDate', async () => {
      const mockStats = {
        byType: { feature: 3, bugfix: 1 },
        byTag: {},
        totalAnalyzed: 4,
      };

      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockResolvedValue(mockStats);

      const endDate = '2026-03-14T23:59:59Z';
      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .query({ endDate })
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data.totalAnalyzed).toBe(4);
      expect(CommitAnalysisService.getAnalysisStats).toHaveBeenCalledWith(
        userId,
        undefined,
        new Date(endDate)
      );
    });

    it('should support both startDate and endDate', async () => {
      const mockStats = {
        byType: { feature: 2 },
        byTag: { 'major-additions': 1 },
        totalAnalyzed: 2,
      };

      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockResolvedValue(mockStats);

      const startDate = '2026-01-01T00:00:00Z';
      const endDate = '2026-03-14T23:59:59Z';
      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .query({ startDate, endDate })
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(CommitAnalysisService.getAnalysisStats).toHaveBeenCalledWith(
        userId,
        new Date(startDate),
        new Date(endDate)
      );
    });

    it('should return empty statistics when no commits analyzed', async () => {
      const mockStats = {
        byType: {},
        byTag: {},
        totalAnalyzed: 0,
      };

      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockResolvedValue(mockStats);

      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data.totalAnalyzed).toBe(0);
      expect(response.body.data.byType).toEqual({});
      expect(response.body.data.byTag).toEqual({});
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/analysis/commits/statistics');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle service errors gracefully', async () => {
      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .set('Authorization', token);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid date format gracefully', async () => {
      (CommitAnalysisService.getAnalysisStats as jest.Mock).mockResolvedValue({
        byType: {},
        byTag: {},
        totalAnalyzed: 0,
      });

      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .query({ startDate: 'invalid-date' })
        .set('Authorization', token);

      // Invalid dates still get passed to the service as Date objects
      expect(CommitAnalysisService.getAnalysisStats).toHaveBeenCalled();
    });
  });

  describe('Common Response Format', () => {
    it('should always include success field', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(0);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({});

      expect(response.body).toHaveProperty('success');
      expect(typeof response.body.success).toBe('boolean');
    });

    it('should always include data field', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(1);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({});

      expect(response.body).toHaveProperty('data');
    });

    it('should always include error field', async () => {
      (CommitAnalysisService.analyzeUserCommits as jest.Mock).mockResolvedValue(0);

      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', token)
        .send({});

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBeNull();
    });
  });
});
