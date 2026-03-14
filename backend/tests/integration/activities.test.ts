/**
 * Integration tests for activity routes
 * TDD: Tests written first (RED phase)
 */

import request from 'supertest';
import { Express } from 'express';
import { ActivityModel } from '../../src/models/Activity';
import { createApp } from '../../src/app';
import { Activity } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';

// Mock ActivityModel and JWT for integration tests
jest.mock('../../src/models/Activity');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

describe('Activity Routes Integration Tests', () => {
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

  describe('POST /api/activities', () => {
    it('should create activity with 201 status', async () => {
      const activityData = {
        name: 'Morning Workout',
        category: 'Exercise',
        description: 'Running in the park',
        start_time: '2026-03-14T08:00:00Z',
        end_time: '2026-03-14T09:00:00Z',
        energy_level: 8,
        mood: 'happy',
        location: 'Central Park',
        tools_used: null,
        breaks_count: 0,
        tags: ['fitness'],
        notes: 'Felt great',
      };

      const createdActivity = {
        id: 1,
        user_id: userId,
        ...activityData,
        start_time: new Date(activityData.start_time),
        end_time: new Date(activityData.end_time),
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.create as jest.Mock).mockResolvedValue(createdActivity);

      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', token)
        .send(activityData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('name', 'Morning Workout');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/activities')
        .send({
          name: 'Activity',
          category: 'Work',
          start_time: '2026-03-14T08:00:00Z',
          end_time: '2026-03-14T09:00:00Z',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', token)
        .send({
          // Missing required fields
          description: 'Test',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Validation failed');
    });

    it('should validate datetime format', async () => {
      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', token)
        .send({
          name: 'Activity',
          category: 'Work',
          start_time: 'invalid-date',
          end_time: '2026-03-14T09:00:00Z',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/activities', () => {
    it('should list user activities with pagination', async () => {
      const activities = [
        {
          id: 1,
          user_id: userId,
          name: 'Activity 1',
          category: 'Work',
          description: null,
          start_time: new Date('2026-03-14T08:00:00Z'),
          end_time: new Date('2026-03-14T09:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (ActivityModel.findByUserId as jest.Mock).mockResolvedValue(activities);

      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', token)
        .query({ limit: 10, offset: 0 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(1);
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/activities');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should support category filter', async () => {
      const activities: Activity[] = [];

      (ActivityModel.findByUserAndCategory as jest.Mock).mockResolvedValue(
        activities
      );

      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', token)
        .query({ category: 'Work' });

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual(activities);
    });

    it('should support date range filter', async () => {
      const activities: Activity[] = [];

      (ActivityModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        activities
      );

      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', token)
        .query({
          startDate: '2026-03-01T00:00:00Z',
          endDate: '2026-03-31T23:59:59Z',
        });

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual(activities);
    });
  });

  describe('GET /api/activities/daily', () => {
    it('should return daily summary grouped by category', async () => {
      const activities = [
        {
          id: 1,
          user_id: userId,
          name: 'Workout',
          category: 'Exercise',
          description: null,
          start_time: new Date('2026-03-14T08:00:00Z'),
          end_time: new Date('2026-03-14T09:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: 2,
          user_id: userId,
          name: 'Work',
          category: 'Coding',
          description: null,
          start_time: new Date('2026-03-14T10:00:00Z'),
          end_time: new Date('2026-03-14T12:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (ActivityModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        activities
      );

      const response = await request(app)
        .get('/api/activities/daily')
        .set('Authorization', token)
        .query({ date: '2026-03-14T00:00:00Z' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalMinutes', 180); // 60 + 120
      expect(response.body.data).toHaveProperty('byCategory');
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/activities/daily');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/activities/:id', () => {
    it('should return single activity', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        name: 'Activity',
        category: 'Work',
        description: null,
        start_time: new Date('2026-03-14T08:00:00Z'),
        end_time: new Date('2026-03-14T09:00:00Z'),
        energy_level: null,
        mood: null,
        location: null,
        tools_used: null,
        breaks_count: 0,
        tags: [],
        notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);

      const response = await request(app)
        .get('/api/activities/1')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', 1);
      expect(response.body.data).toHaveProperty('name', 'Activity');
      expect(response.body.data).toHaveProperty('category', 'Work');
    });

    it('should return 404 if activity not found', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const response = await request(app)
        .get('/api/activities/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/activities/1');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/activities/:id', () => {
    it('should update activity with 200 status', async () => {
      const updateData = {
        name: 'Updated Activity',
        energy_level: 9,
      };

      const updatedActivity = {
        id: 1,
        user_id: userId,
        name: 'Updated Activity',
        category: 'Work',
        description: null,
        start_time: new Date('2026-03-14T08:00:00Z'),
        end_time: new Date('2026-03-14T09:00:00Z'),
        energy_level: 9,
        mood: null,
        location: null,
        tools_used: null,
        breaks_count: 0,
        tags: [],
        notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        updatedActivity
      );
      (ActivityModel.update as jest.Mock).mockResolvedValue(updatedActivity);

      const response = await request(app)
        .put('/api/activities/1')
        .set('Authorization', token)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('name', 'Updated Activity');
    });

    it('should return 404 if activity not found', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const response = await request(app)
        .put('/api/activities/999')
        .set('Authorization', token)
        .send({ name: 'Test' });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .put('/api/activities/1')
        .send({ name: 'Test' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should prevent cross-user access', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const response = await request(app)
        .put('/api/activities/1')
        .set('Authorization', token)
        .send({ name: 'Hacked' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/activities/:id', () => {
    it('should delete activity with 204 status', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        name: 'Activity',
        category: 'Work',
        description: null,
        start_time: new Date('2026-03-14T08:00:00Z'),
        end_time: new Date('2026-03-14T09:00:00Z'),
        energy_level: null,
        mood: null,
        location: null,
        tools_used: null,
        breaks_count: 0,
        tags: [],
        notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);
      (ActivityModel.delete as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .delete('/api/activities/1')
        .set('Authorization', token);

      expect(response.status).toBe(204);
    });

    it('should return 404 if activity not found', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const response = await request(app)
        .delete('/api/activities/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app).delete('/api/activities/1');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
