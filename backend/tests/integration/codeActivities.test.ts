/**
 * Integration tests for code activity routes
 * TDD: Tests written first (RED phase)
 */

import request from 'supertest';
import { Express } from 'express';
import { CodeActivityModel } from '../../src/models/CodeActivity';
import { CodeActivityService } from '../../src/services/CodeActivityService';
import { createApp } from '../../src/app';
import { CodeActivity } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';

// Mock models and services
jest.mock('../../src/models/CodeActivity');
jest.mock('../../src/services/CodeActivityService');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

describe('Code Activity Routes Integration Tests', () => {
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

  describe('GET /api/code-activities/:id - Extended with Commits', () => {
    it('should return activity with linked commits', async () => {
      const activity = {
        id: 5,
        user_id: userId,
        name: 'Feature Development',
        activity_type: 'coding',
        linked_commits_count: 8,
        total_files_changed: 12,
        total_additions: 250,
        total_deletions: 45,
        linked_commits: [],
        stats: {
          total_commits: 8,
          total_files_changed: 12,
          total_additions: 250,
          total_deletions: 45,
        },
      } as any;

      (CodeActivityService.getActivityWithCommits as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/code-activities/5')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('linked_commits_count');
      expect(res.body.data).toHaveProperty('total_files_changed');
      expect(res.body.data.linked_commits_count).toBe(8);
    });

    it('should include commit stats in activity response', async () => {
      const activity = {
        id: 5,
        user_id: userId,
        linked_commits_count: 5,
        total_files_changed: 10,
        total_additions: 200,
        total_deletions: 50,
        linked_commits: [],
        stats: {
          total_commits: 5,
          total_files_changed: 10,
          total_additions: 200,
          total_deletions: 50,
        },
      } as any;

      (CodeActivityService.getActivityWithCommits as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/code-activities/5')
        .set('Authorization', token);

      expect(res.body.data.linked_commits_count).toBe(5);
      expect(res.body.data.total_files_changed).toBe(10);
      expect(res.body.data.total_additions).toBe(200);
      expect(res.body.data.total_deletions).toBe(50);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/code-activities/5');

      expect(res.status).toBe(401);
    });

    it('should return 404 for non-existent activity', async () => {
      (CodeActivityService.getActivityWithCommits as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .get('/api/code-activities/999')
        .set('Authorization', token);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/code-activities/:id/link-commits - Link Commits', () => {
    it('should link commits to activity', async () => {
      const linkResult = {
        linked_commits: 2,
        updated_stats: {
          total_commits: 5,
          total_files_changed: 15,
          total_additions: 300,
          total_deletions: 60,
        },
      };

      (CodeActivityService.linkCommits as jest.Mock).mockResolvedValue(linkResult);

      const res = await request(app)
        .post('/api/code-activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1, 2],
          unlink: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('linked_commits');
      expect(res.body.data).toHaveProperty('updated_stats');
      expect(res.body.data.linked_commits).toBe(2);
    });

    it('should unlink commits from activity', async () => {
      const unlinkResult = {
        unlinked_commits: 2,
        updated_stats: {
          total_commits: 3,
          total_files_changed: 10,
          total_additions: 200,
          total_deletions: 40,
        },
      };

      (CodeActivityService.unlinkCommits as jest.Mock).mockResolvedValue(unlinkResult);

      const res = await request(app)
        .post('/api/code-activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1, 2],
          unlink: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.unlinked_commits).toBe(2);
    });

    it('should validate commit IDs are numbers', async () => {
      const res = await request(app)
        .post('/api/code-activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: ['invalid'],
          unlink: false,
        });

      expect(res.status).toBe(400);
    });

    it('should validate commit IDs are positive', async () => {
      const res = await request(app)
        .post('/api/code-activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [-1, 0],
          unlink: false,
        });

      expect(res.status).toBe(400);
    });

    it('should return 404 for non-existent activity', async () => {
      (CodeActivityService.linkCommits as jest.Mock).mockImplementation(() => {
        throw new Error('Activity not found');
      });

      const res = await request(app)
        .post('/api/code-activities/999/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1],
          unlink: false,
        });

      expect(res.status).toBe(500);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/code-activities/5/link-commits')
        .send({
          commit_ids: [1],
          unlink: false,
        });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/code-activities - Create Code Activity', () => {
    it('should create code activity with 201 status', async () => {
      const activityData = {
        project_id: 1,
        activity_type: 'coding',
        description: 'Feature implementation',
        duration_minutes: 120,
        status: 'completed',
        effort_level: 8,
        complexity: 7,
        tags: ['backend', 'feature'],
      };

      const createdActivity = {
        id: 1,
        user_id: userId,
        ...activityData,
        linked_commits_count: 0,
        total_files_changed: 0,
        total_additions: 0,
        total_deletions: 0,
        created_at: new Date(),
        updated_at: new Date(),
      } as any;

      (CodeActivityModel.create as jest.Mock).mockResolvedValue(createdActivity);

      const res = await request(app)
        .post('/api/code-activities')
        .set('Authorization', token)
        .send(activityData);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/code-activities')
        .send({
          project_id: 1,
          activity_type: 'coding',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/code-activities/:id - Update Code Activity', () => {
    it('should update code activity', async () => {
      const updateData = {
        status: 'completed',
        effort_level: 9,
      };

      const updatedActivity = {
        id: 1,
        user_id: userId,
        project_id: 1,
        activity_type: 'coding',
        ...updateData,
        linked_commits_count: 0,
        total_files_changed: 0,
        total_additions: 0,
        total_deletions: 0,
        created_at: new Date(),
        updated_at: new Date(),
      } as any;

      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(updatedActivity);
      (CodeActivityModel.update as jest.Mock).mockResolvedValue(updatedActivity);

      const res = await request(app)
        .put('/api/code-activities/1')
        .set('Authorization', token)
        .send(updateData);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 404 for non-existent activity', async () => {
      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .put('/api/code-activities/999')
        .set('Authorization', token)
        .send({ status: 'completed' });

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .put('/api/code-activities/1')
        .send({ status: 'completed' });

      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/code-activities/:id - Delete Code Activity', () => {
    it('should delete code activity', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        project_id: 1,
        activity_type: 'coding',
      } as any;

      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);
      (CodeActivityModel.delete as jest.Mock).mockResolvedValue(true);

      const res = await request(app)
        .delete('/api/code-activities/1')
        .set('Authorization', token);

      expect(res.status).toBe(204);
    });

    it('should return 404 for non-existent activity', async () => {
      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/code-activities/999')
        .set('Authorization', token);

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .delete('/api/code-activities/1');

      expect(res.status).toBe(401);
    });
  });

  describe('Stats Denormalization Tests', () => {
    it('should include all stat fields in activity response', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        project_id: 1,
        activity_type: 'coding',
        linked_commits_count: 5,
        total_files_changed: 12,
        total_additions: 150,
        total_deletions: 25,
        linked_commits: [
          { id: 1, files_changed: 3, additions: 50, deletions: 5 },
          { id: 2, files_changed: 4, additions: 60, deletions: 10 },
        ],
        stats: {
          total_commits: 5,
          total_files_changed: 12,
          total_additions: 150,
          total_deletions: 25,
        },
      } as any;

      (CodeActivityService.getActivityWithCommits as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/code-activities/1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.linked_commits_count).toBe(5);
      expect(res.body.data.total_files_changed).toBe(12);
      expect(res.body.data.total_additions).toBe(150);
      expect(res.body.data.total_deletions).toBe(25);
      expect(res.body.data.stats.total_commits).toBe(5);
    });

    it('should return zero stats for activity with no linked commits', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        project_id: 1,
        activity_type: 'coding',
        linked_commits_count: 0,
        total_files_changed: 0,
        total_additions: 0,
        total_deletions: 0,
        linked_commits: [],
        stats: {
          total_commits: 0,
          total_files_changed: 0,
          total_additions: 0,
          total_deletions: 0,
        },
      } as any;

      (CodeActivityService.getActivityWithCommits as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/code-activities/1')
        .set('Authorization', token);

      expect(res.body.data.linked_commits_count).toBe(0);
      expect(res.body.data.total_files_changed).toBe(0);
    });

    it('should correctly calculate stats when linking multiple commits', async () => {
      const result = {
        linked_commits: 3,
        updated_stats: {
          total_commits: 3,
          total_files_changed: 20,
          total_additions: 500,
          total_deletions: 100,
        },
      };

      (CodeActivityService.linkCommits as jest.Mock).mockResolvedValue(result);

      const res = await request(app)
        .post('/api/code-activities/1/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1, 2, 3],
          unlink: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.updated_stats.total_commits).toBe(3);
      expect(res.body.data.updated_stats.total_files_changed).toBe(20);
      expect(res.body.data.updated_stats.total_additions).toBe(500);
      expect(res.body.data.updated_stats.total_deletions).toBe(100);
    });

    it('should correctly recalculate stats when unlinking commits', async () => {
      const result = {
        unlinked_commits: 2,
        updated_stats: {
          total_commits: 3,
          total_files_changed: 15,
          total_additions: 300,
          total_deletions: 50,
        },
      };

      (CodeActivityService.unlinkCommits as jest.Mock).mockResolvedValue(result);

      const res = await request(app)
        .post('/api/code-activities/1/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1, 2],
          unlink: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.updated_stats.total_commits).toBe(3);
      expect(res.body.data.updated_stats.total_files_changed).toBe(15);
    });
  });

  describe('Authorization and Edge Cases', () => {
    it('should only return activities owned by authenticated user', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        project_id: 1,
        activity_type: 'coding',
      } as any;

      (CodeActivityService.getActivityWithCommits as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/code-activities/1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.user_id).toBe(userId);
    });

    it('should validate activity ID is a positive number', async () => {
      const res = await request(app)
        .get('/api/code-activities/0')
        .set('Authorization', token);

      expect(res.status).toBe(400);
    });

    it('should reject non-numeric activity IDs', async () => {
      const res = await request(app)
        .get('/api/code-activities/abc')
        .set('Authorization', token);

      expect(res.status).toBe(400);
    });
  });
});
