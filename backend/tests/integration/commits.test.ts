/// <reference types="jest" />

/**
 * Integration tests for Commit API endpoints
 * Tests listing, filtering, and sync operations
 */

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { CommitModel } from '../../src/models/Commit';
import { RepositoryModel } from '../../src/models/Repository';
import { CodeActivityModel } from '../../src/models/CodeActivity';
import { Commit } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';

// Mock CommitModel, RepositoryModel, CodeActivityModel, and JWT
jest.mock('../../src/models/Commit');
jest.mock('../../src/models/Repository');
jest.mock('../../src/models/CodeActivity');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

describe('Commit API Endpoints', () => {
  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (jwt.verifyToken as jest.Mock).mockReturnValue({ userId });
  });

  describe('GET /api/commits - List Commits', () => {
    it('should list all commits for user', async () => {
      const commits = [
        {
          id: 1,
          user_id: userId,
          repository_id: 1,
          commit_hash: 'abc123def456',
          branch: 'main',
          message: 'feat: add feature',
          author_name: 'John Doe',
          author_email: 'john@example.com',
          files_changed: 5,
          additions: 120,
          deletions: 45,
          timestamp: new Date(),
          project_id: 1,
          linked_code_activity_id: null,
          created_at: new Date(),
          updated_at: new Date(),
        } as any,
      ];

      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/commits')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].commit_hash).toBe('abc123def456');
    });

    it('should filter commits by project_id', async () => {
      const commits = [
        { id: 1, project_id: 1, user_id: userId } as any,
      ];

      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/commits?project_id=1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data[0].project_id).toBe(1);
    });

    it('should filter commits by repository_id', async () => {
      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?repository_id=2')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should filter commits by activity_id', async () => {
      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?activity_id=5')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should filter commits by branch', async () => {
      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?branch=feature/x')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should support date range filtering', async () => {
      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?from=2026-03-01T00:00:00Z&to=2026-03-14T23:59:59Z')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should support pagination', async () => {
      (CommitModel.findByUserWithFilters as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?limit=25&offset=0')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/commits');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/commits/:id - Get Single Commit', () => {
    it('should get single commit', async () => {
      const commit = {
        id: 1,
        user_id: userId,
        commit_hash: 'abc123',
        message: 'feat: implement feature',
        timestamp: new Date(),
      } as any;

      (CommitModel.findByUserAndId as jest.Mock).mockResolvedValue(commit);

      const res = await request(app)
        .get('/api/commits/1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.commit_hash).toBe('abc123');
    });

    it('should return 404 for non-existent commit', async () => {
      (CommitModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .get('/api/commits/999')
        .set('Authorization', token);

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/commits/1');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/repositories/:repository_id/commits - Get Commits by Repository', () => {
    it('should get commits for repository', async () => {
      const commits = [
        { id: 1, repository_id: 1, user_id: userId } as any,
        { id: 2, repository_id: 1, user_id: userId } as any,
      ];

      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue({ id: 1, repo_name: 'test' });
      (CommitModel.findByUserAndRepositoryId as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/repositories/1/commits')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/repositories/1/commits');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/projects/:id/commits - Get Commits by Project', () => {
    it('should get commits for project', async () => {
      const commits = [
        { id: 1, project_id: 1, user_id: userId } as any,
        { id: 2, project_id: 1, user_id: userId } as any,
        { id: 3, project_id: 1, user_id: userId } as any,
      ];

      (CommitModel.findByUserAndProjectId as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/projects/1/commits')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(3);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/projects/1/commits');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/activities/:activity_id/commits - Get Commits by Activity', () => {
    it('should get commits linked to activity', async () => {
      const commits = [
        { id: 1, linked_code_activity_id: 5, user_id: userId, branch: 'main' } as any,
        { id: 2, linked_code_activity_id: 5, user_id: userId, branch: 'main' } as any,
      ];

      (CodeActivityModel.findById as jest.Mock).mockResolvedValue({ id: 5, user_id: userId });
      (CommitModel.findByActivityId as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/activities/5/commits')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.commits).toHaveLength(2);
      expect(res.body.data.stats).toBeDefined();
    });

    it('should include commit statistics', async () => {
      const commits = [
        {
          id: 1,
          linked_code_activity_id: 5,
          files_changed: 10,
          additions: 250,
          deletions: 80,
          timestamp: new Date(),
          branch: 'main',
        } as any,
      ];

      (CodeActivityModel.findById as jest.Mock).mockResolvedValue({ id: 5, user_id: userId });
      (CommitModel.findByActivityId as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/activities/5/commits')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.stats.total_commits).toBe(1);
      expect(res.body.data.stats.total_files_changed).toBe(10);
      expect(res.body.data.stats.total_additions).toBe(250);
      expect(res.body.data.stats.total_deletions).toBe(80);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/activities/5/commits');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/repositories/:id/sync - Sync Commits', () => {
    it('should sync repository and return summary', async () => {
      const res = await request(app)
        .post('/api/repositories/1/sync')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('synced_at');
      expect(res.body.data).toHaveProperty('new_commits_count');
      expect(res.body.data).toHaveProperty('commits_linked_to_project');
      expect(res.body.data).toHaveProperty('commits_linked_to_activities');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/repositories/1/sync');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/analytics/commits - Commit Analytics Dashboard', () => {
    it('should return analytics dashboard data', async () => {
      (CommitModel.findByUserInDateRange as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/analytics/commits')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('summary');
      expect(res.body.data).toHaveProperty('by_date');
      expect(res.body.data).toHaveProperty('by_repository');
      expect(res.body.data).toHaveProperty('by_project');
      expect(res.body.data).toHaveProperty('by_branch');
    });

    it('should support date range filtering', async () => {
      (CommitModel.findByUserInDateRange as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/analytics/commits?from=2026-03-01&to=2026-03-14')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should support project filtering', async () => {
      (CommitModel.findByUserInDateRange as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/analytics/commits?project_id=1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/analytics/commits');

      expect(res.status).toBe(401);
    });
  });
});
