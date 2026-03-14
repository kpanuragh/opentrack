/// <reference types="jest" />

/**
 * Integration tests for Analytics API endpoints
 * Tests contribution graphs, heatmaps, and work session detection
 */

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { AnalyticsService } from '../../src/services/AnalyticsService';
import * as jwt from '../../src/utils/jwt';

// Mock AnalyticsService and JWT
jest.mock('../../src/services/AnalyticsService');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

describe('Analytics API Endpoints', () => {
  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (jwt.verifyToken as jest.Mock).mockReturnValue({ userId });
  });

  describe('GET /api/analytics/contribution/heatmap', () => {
    it('should return contribution heatmap with default range (month)', async () => {
      const heatmapData = [
        { date: '2026-02-14', count: 5, intensity: 1 },
        { date: '2026-02-15', count: 3, intensity: 0.6 },
        { date: '2026-02-16', count: 0, intensity: 0 },
        { date: '2026-03-14', count: 7, intensity: 1.4 },
      ];

      (AnalyticsService.getContributionHeatmap as jest.Mock).mockResolvedValue(
        heatmapData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/heatmap')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data).toHaveLength(4);
      expect(res.body.data[0]).toHaveProperty('date');
      expect(res.body.data[0]).toHaveProperty('count');
      expect(res.body.data[0]).toHaveProperty('intensity');
      expect(AnalyticsService.getContributionHeatmap).toHaveBeenCalledWith(
        userId,
        'month'
      );
    });

    it('should return heatmap with specified range (week)', async () => {
      const weekData = [
        { date: '2026-03-08', count: 2, intensity: 0.4 },
        { date: '2026-03-14', count: 5, intensity: 1 },
      ];

      (AnalyticsService.getContributionHeatmap as jest.Mock).mockResolvedValue(
        weekData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/heatmap?range=week')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(AnalyticsService.getContributionHeatmap).toHaveBeenCalledWith(
        userId,
        'week'
      );
    });

    it('should return heatmap with year range', async () => {
      const yearData = Array.from({ length: 365 }, (_, i) => ({
        date: `2025-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
        count: Math.floor(Math.random() * 10),
        intensity: Math.random(),
      }));

      (AnalyticsService.getContributionHeatmap as jest.Mock).mockResolvedValue(
        yearData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/heatmap?range=year')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(AnalyticsService.getContributionHeatmap).toHaveBeenCalledWith(
        userId,
        'year'
      );
    });

    it('should reject invalid range parameter', async () => {
      const res = await request(app)
        .get('/api/analytics/contribution/heatmap?range=invalid')
        .set('Authorization', token);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Range must be one of');
    });

    it('should require authentication', async () => {
      const res = await request(app).get('/api/analytics/contribution/heatmap');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/analytics/contribution/by-day', () => {
    it('should return contributions grouped by day of week', async () => {
      const byDayData = {
        Sunday: 8,
        Monday: 12,
        Tuesday: 15,
        Wednesday: 14,
        Thursday: 16,
        Friday: 18,
        Saturday: 10,
      };

      (AnalyticsService.getContributionByDay as jest.Mock).mockResolvedValue(
        byDayData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/by-day')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('Monday');
      expect(res.body.data).toHaveProperty('Sunday');
      expect(res.body.data).toHaveProperty('Saturday');
      expect(res.body.data.Monday).toBe(12);
      expect(res.body.data.Friday).toBe(18);
      expect(AnalyticsService.getContributionByDay).toHaveBeenCalledWith(
        userId
      );
    });

    it('should handle user with no commits', async () => {
      const emptyData = {
        Sunday: 0,
        Monday: 0,
        Tuesday: 0,
        Wednesday: 0,
        Thursday: 0,
        Friday: 0,
        Saturday: 0,
      };

      (AnalyticsService.getContributionByDay as jest.Mock).mockResolvedValue(
        emptyData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/by-day')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.Monday).toBe(0);
    });

    it('should require authentication', async () => {
      const res = await request(app).get('/api/analytics/contribution/by-day');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/analytics/contribution/by-hour', () => {
    it('should return contributions grouped by hour of day', async () => {
      const byHourData: Record<string, number> = {};
      for (let i = 0; i < 24; i++) {
        byHourData[String(i).padStart(2, '0')] = Math.floor(Math.random() * 10);
      }
      byHourData['09'] = 15;
      byHourData['14'] = 20;
      byHourData['18'] = 8;

      (AnalyticsService.getContributionByHour as jest.Mock).mockResolvedValue(
        byHourData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/by-hour')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Object.keys(res.body.data)).toHaveLength(24);
      expect(res.body.data['00']).toBeDefined();
      expect(res.body.data['09']).toBe(15);
      expect(res.body.data['14']).toBe(20);
      expect(res.body.data['23']).toBeDefined();
      expect(AnalyticsService.getContributionByHour).toHaveBeenCalledWith(
        userId
      );
    });

    it('should handle user with no commits', async () => {
      const emptyData: Record<string, number> = {};
      for (let i = 0; i < 24; i++) {
        emptyData[String(i).padStart(2, '0')] = 0;
      }

      (AnalyticsService.getContributionByHour as jest.Mock).mockResolvedValue(
        emptyData
      );

      const res = await request(app)
        .get('/api/analytics/contribution/by-hour')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data['00']).toBe(0);
      expect(res.body.data['12']).toBe(0);
    });

    it('should require authentication', async () => {
      const res = await request(app).get('/api/analytics/contribution/by-hour');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/analytics/sessions/auto-detect', () => {
    it('should return detected work sessions with default time gap (30 min)', async () => {
      const sessionsData = [
        {
          startTime: new Date('2026-03-14T09:00:00Z'),
          endTime: new Date('2026-03-14T10:30:00Z'),
          commitCount: 5,
          projectId: 1,
          suggestedName: 'Feature Implementation',
        },
        {
          startTime: new Date('2026-03-14T14:00:00Z'),
          endTime: new Date('2026-03-14T15:45:00Z'),
          commitCount: 3,
          projectId: 1,
          suggestedName: 'Bug Fixes',
        },
      ];

      (AnalyticsService.detectWorkSessions as jest.Mock).mockResolvedValue(
        sessionsData
      );

      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data[0]).toHaveProperty('startTime');
      expect(res.body.data[0]).toHaveProperty('endTime');
      expect(res.body.data[0]).toHaveProperty('commitCount');
      expect(res.body.data[0]).toHaveProperty('suggestedName');
      expect(res.body.data[0].suggestedName).toBe('Feature Implementation');
      expect(AnalyticsService.detectWorkSessions).toHaveBeenCalledWith(
        userId,
        30
      );
    });

    it('should detect sessions with custom time gap', async () => {
      const sessionsData = [
        {
          startTime: new Date('2026-03-14T09:00:00Z'),
          endTime: new Date('2026-03-14T11:00:00Z'),
          commitCount: 8,
          projectId: 2,
          suggestedName: 'Testing',
        },
      ];

      (AnalyticsService.detectWorkSessions as jest.Mock).mockResolvedValue(
        sessionsData
      );

      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect?timeGap=60')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(AnalyticsService.detectWorkSessions).toHaveBeenCalledWith(
        userId,
        60
      );
    });

    it('should reject invalid timeGap parameter', async () => {
      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect?timeGap=invalid')
        .set('Authorization', token);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('timeGap must be a positive integer');
    });

    it('should reject negative timeGap', async () => {
      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect?timeGap=-30')
        .set('Authorization', token);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return empty array for user with no commits', async () => {
      (AnalyticsService.detectWorkSessions as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data).toHaveLength(0);
    });

    it('should handle timeGap=1 (minimum)', async () => {
      (AnalyticsService.detectWorkSessions as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect?timeGap=1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(AnalyticsService.detectWorkSessions).toHaveBeenCalledWith(userId, 1);
    });

    it('should require authentication', async () => {
      const res = await request(app).get('/api/analytics/sessions/auto-detect');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Analytics Service Integration', () => {
    it('should generate appropriate session names from commit messages', async () => {
      const sessionsData = [
        {
          startTime: new Date('2026-03-14T09:00:00Z'),
          endTime: new Date('2026-03-14T10:00:00Z'),
          commitCount: 3,
          projectId: 1,
          suggestedName: 'Refactor Database', // From commit: "refactor database schema"
        },
      ];

      (AnalyticsService.detectWorkSessions as jest.Mock).mockResolvedValue(
        sessionsData
      );

      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect')
        .set('Authorization', token);

      expect(res.body.data[0].suggestedName).toMatch(/[A-Z]/);
    });

    it('should handle session with no messages gracefully', async () => {
      const sessionsData = [
        {
          startTime: new Date('2026-03-14T09:00:00Z'),
          endTime: new Date('2026-03-14T10:00:00Z'),
          commitCount: 2,
          projectId: 1,
          suggestedName: 'Work Session (2 commits)', // Fallback name
        },
      ];

      (AnalyticsService.detectWorkSessions as jest.Mock).mockResolvedValue(
        sessionsData
      );

      const res = await request(app)
        .get('/api/analytics/sessions/auto-detect')
        .set('Authorization', token);

      expect(res.body.data[0].suggestedName).toContain('Work Session');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      (AnalyticsService.getContributionHeatmap as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const res = await request(app)
        .get('/api/analytics/contribution/heatmap')
        .set('Authorization', token);

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });

    it('should handle missing userId in token', async () => {
      (jwt.verifyToken as jest.Mock).mockReturnValue({
        email: 'test@example.com',
        // No userId
      });

      const res = await request(app)
        .get('/api/analytics/contribution/heatmap')
        .set('Authorization', token);

      // When userId is missing from token, auth middleware throws error (500)
      expect([401, 500]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });
});
