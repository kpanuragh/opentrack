/// <reference types="jest" />

/**
 * Integration tests for Repository API endpoints
 * Tests CRUD operations, filtering, discovery, and integrations
 */

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { RepositoryModel } from '../../src/models/Repository';
import { Repository } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';

// Mock RepositoryModel and JWT
jest.mock('../../src/models/Repository');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

describe('Repository API Endpoints', () => {
  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (jwt.verifyToken as jest.Mock).mockReturnValue({ userId });
  });

  describe('POST /api/repositories - Create Repository', () => {
    it('should create a repository with local_path', async () => {
      const newRepo: any = {
        id: 1,
        user_id: userId,
        repo_name: 'my-project',
        local_path: '/home/user/projects/my-project',
        remote_url: null,
        project_id: null,
        provider: 'local',
        description: 'My project repository',
        webhook_secret: null,
        last_sync_at: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (RepositoryModel.create as jest.Mock).mockResolvedValue(newRepo);

      const res = await request(app)
        .post('/api/repositories')
        .set('Authorization', token)
        .send({
          repo_name: 'my-project',
          local_path: '/home/user/projects/my-project',
          description: 'My project repository',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.repo_name).toBe('my-project');
      expect(res.body.data.provider).toBe('local');
    });

    it('should create a repository with remote_url', async () => {
      const newRepo: any = {
        id: 2,
        user_id: userId,
        repo_name: 'github-project',
        local_path: null,
        remote_url: 'https://github.com/user/repo.git',
        project_id: 1,
        provider: 'github',
        description: null,
        webhook_secret: null,
        last_sync_at: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (RepositoryModel.create as jest.Mock).mockResolvedValue(newRepo);

      const res = await request(app)
        .post('/api/repositories')
        .set('Authorization', token)
        .send({
          repo_name: 'github-project',
          remote_url: 'https://github.com/user/repo.git',
          project_id: 1,
          provider: 'github',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.remote_url).toBe('https://github.com/user/repo.git');
      expect(res.body.data.project_id).toBe(1);
    });

    it('should fail without local_path or remote_url', async () => {
      const res = await request(app)
        .post('/api/repositories')
        .set('Authorization', token)
        .send({
          repo_name: 'incomplete-repo',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('local_path or remote_url');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/repositories')
        .send({
          repo_name: 'my-project',
          local_path: '/home/user/projects/my-project',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/repositories - List Repositories', () => {
    it('should list all repositories for user', async () => {
      const repos = [
        { id: 1, user_id: userId, repo_name: 'repo-1', is_active: true } as any,
        { id: 2, user_id: userId, repo_name: 'repo-2', is_active: true } as any,
      ];

      (RepositoryModel.findByUserWithFilters as jest.Mock).mockResolvedValue(repos);

      const res = await request(app)
        .get('/api/repositories')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
    });

    it('should filter repositories by is_active', async () => {
      const activeRepos = [
        { id: 1, user_id: userId, repo_name: 'repo-1', is_active: true } as any,
      ];

      (RepositoryModel.findByUserWithFilters as jest.Mock).mockResolvedValue(activeRepos);

      const res = await request(app)
        .get('/api/repositories?is_active=true')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    it('should filter repositories by provider', async () => {
      const githubRepos = [
        { id: 2, user_id: userId, repo_name: 'github-repo', provider: 'github' } as any,
      ];

      (RepositoryModel.findByUserWithFilters as jest.Mock).mockResolvedValue(githubRepos);

      const res = await request(app)
        .get('/api/repositories?provider=github')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data[0].provider).toBe('github');
    });

    it('should support pagination', async () => {
      const repos: any[] = [];
      (RepositoryModel.findByUserWithFilters as jest.Mock).mockResolvedValue(repos);

      const res = await request(app)
        .get('/api/repositories?limit=25&offset=0')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(RepositoryModel.findByUserWithFilters).toHaveBeenCalledWith(
        userId,
        expect.any(Object),
        25,
        0
      );
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/repositories');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/repositories/:id - Get Single Repository', () => {
    it('should get single repository', async () => {
      const repo = {
        id: 1,
        user_id: userId,
        repo_name: 'my-project',
        is_active: true,
        last_sync_at: null,
      } as any;

      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue(repo);

      const res = await request(app)
        .get('/api/repositories/1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data.repo_name).toBe('my-project');
    });

    it('should return 404 for non-existent repository', async () => {
      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .get('/api/repositories/999')
        .set('Authorization', token);

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('not found');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/repositories/1');

      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/repositories/:id - Update Repository', () => {
    it('should update repository', async () => {
      const updated = {
        id: 1,
        user_id: userId,
        repo_name: 'my-project',
        description: 'Updated description',
        is_active: false,
      } as any;

      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue({ id: 1, user_id: userId } as any);
      (RepositoryModel.update as jest.Mock).mockResolvedValue(updated);

      const res = await request(app)
        .put('/api/repositories/1')
        .set('Authorization', token)
        .send({
          description: 'Updated description',
          is_active: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.description).toBe('Updated description');
      expect(res.body.data.is_active).toBe(false);
    });

    it('should return 404 for non-existent repository', async () => {
      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .put('/api/repositories/999')
        .set('Authorization', token)
        .send({ description: 'New description' });

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .put('/api/repositories/1')
        .send({ description: 'New' });

      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/repositories/:id - Delete Repository', () => {
    it('should soft delete repository', async () => {
      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue({ id: 1, user_id: userId } as any);
      (RepositoryModel.update as jest.Mock).mockResolvedValue(true);

      const res = await request(app)
        .delete('/api/repositories/1')
        .set('Authorization', token);

      expect(res.status).toBe(204);
    });

    it('should return 404 for non-existent repository', async () => {
      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/repositories/999')
        .set('Authorization', token);

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .delete('/api/repositories/1');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/repositories/discover - Discover Local Repositories', () => {
    it('should discover local repositories', async () => {
      const discovered = [
        {
          repo_name: 'project-1',
          local_path: '/home/user/projects/project-1',
          provider: 'local',
          commit_count: 42,
        },
      ];

      const res = await request(app)
        .post('/api/repositories/discover')
        .set('Authorization', token)
        .send({
          scan_path: '/home/user/projects',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/repositories/discover')
        .send({ scan_path: '/home/user' });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/repositories/:id/sync - Manual Sync', () => {
    it('should sync repository', async () => {
      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue({
        id: 1,
        user_id: userId,
        repo_name: 'my-project',
        local_path: '/home/user/projects/my-project',
      } as any);

      const res = await request(app)
        .post('/api/repositories/1/sync')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('synced_at');
      expect(res.body.data).toHaveProperty('new_commits_count');
    });

    it('should return 404 for non-existent repository', async () => {
      (RepositoryModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .post('/api/repositories/999/sync')
        .set('Authorization', token);

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/repositories/1/sync');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/repositories/integrations - Get Integrations', () => {
    it('should return available integrations', async () => {
      const res = await request(app)
        .get('/api/repositories/integrations')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((i: any) => i.provider === 'github')).toBe(true);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/repositories/integrations');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/repositories/integrations/connect - Connect Integration', () => {
    it('should connect GitHub integration', async () => {
      const res = await request(app)
        .post('/api/repositories/integrations/connect')
        .set('Authorization', token)
        .send({
          provider: 'github',
          auth_code: 'gho_16C7e42F292c6912E7...',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.provider).toBe('github');
      expect(res.body.data.connected).toBe(true);
    });

    it('should validate provider', async () => {
      const res = await request(app)
        .post('/api/repositories/integrations/connect')
        .set('Authorization', token)
        .send({
          provider: 'invalid',
          auth_code: 'code',
        });

      expect(res.status).toBe(400);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/repositories/integrations/connect')
        .send({
          provider: 'github',
          auth_code: 'code',
        });

      expect(res.status).toBe(401);
    });
  });
});
