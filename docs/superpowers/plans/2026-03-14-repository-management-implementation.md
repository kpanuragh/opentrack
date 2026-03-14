# Repository Management Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement REST API for git repository CRUD operations, auto-discovery, and multi-provider integration (GitHub, GitLab, Bitbucket).

**Architecture:** RepositoryService handles business logic (CRUD, discovery, integrations); routes handle HTTP endpoints and validation; models handle database access. Follows existing Activity/Finance/Project patterns.

**Tech Stack:** TypeScript, Express.js, Zod validation, Knex.js database access, Jest for testing

---

## Chunk 1: Validation & Models Setup

### Task 1: Add Repository Validation Schemas

**Files:**
- Create: `backend/src/utils/repositoryValidators.ts`

- [ ] **Step 1: Create validation schemas file**

```typescript
/**
 * Validation schemas for repository operations
 */

import { z } from 'zod';

// Base repository schema with all fields
const repositoryBaseSchema = z.object({
  user_id: z.number().positive('user_id must be positive'),
  repo_name: z.string().min(1).max(255).describe('Repository name'),
  description: z.string().max(2000).nullable().optional().describe('Repository description'),
  local_path: z.string().max(500).nullable().optional().describe('Local file path to repository'),
  remote_url: z.string().url().max(500).nullable().optional().describe('Remote git URL'),
  project_id: z.number().positive().nullable().optional().describe('Associated project ID'),
  provider: z.enum(['github', 'gitlab', 'bitbucket', 'local']).optional().describe('Git provider'),
  is_active: z.boolean().default(true),
});

// Create repository schema (requires at least local_path or remote_url)
export const createRepositorySchema = repositoryBaseSchema
  .omit({ user_id: true })
  .refine(
    (data) => data.local_path || data.remote_url,
    {
      message: 'At least one of local_path or remote_url is required',
      path: ['root'],
    }
  );

// Update repository schema (all fields optional)
export const updateRepositorySchema = createRepositorySchema.partial();

// Repository ID parameter validation
export const repositoryIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).describe('Repository ID'),
});

// Discovery request schema
export const discoverRepositoriesSchema = z.object({
  scan_path: z.string().max(500).optional().describe('Directory to scan for git repos'),
});

// Integration connection schema
export const connectIntegrationSchema = z.object({
  provider: z.enum(['github', 'gitlab', 'bitbucket']).describe('Git provider'),
  auth_code: z.string().min(1).describe('OAuth authorization code'),
});

export type CreateRepositoryInput = z.infer<typeof createRepositorySchema>;
export type UpdateRepositoryInput = z.infer<typeof updateRepositorySchema>;
export type DiscoverRepositoriesInput = z.infer<typeof discoverRepositoriesSchema>;
export type ConnectIntegrationInput = z.infer<typeof connectIntegrationSchema>;
```

- [ ] **Step 2: Run TypeScript check**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i "error" | head -5`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/utils/repositoryValidators.ts
git commit -m "feat: add repository validation schemas"
```

---

### Task 2: Extend RepositoryModel with Additional Query Methods

**Files:**
- Modify: `backend/src/models/Repository.ts:97-150` (add new methods)

- [ ] **Step 1: Add new query methods to RepositoryModel**

The model already has basic CRUD. Add these methods at the end of the class:

```typescript
  /**
   * Find repositories with filters
   */
  static async findByUserWithFilters(
    userId: number,
    filters: {
      is_active?: boolean;
      provider?: string;
      project_id?: number;
    } = {},
    limit: number = 50,
    offset: number = 0
  ): Promise<Repository[]> {
    let query = getDatabase()('repositories')
      .where({ user_id: userId });

    if (filters.is_active !== undefined) {
      query = query.andWhere('is_active', filters.is_active);
    }

    if (filters.provider) {
      query = query.andWhere('provider', filters.provider);
    }

    if (filters.project_id !== undefined) {
      query = query.andWhere('project_id', filters.project_id);
    }

    return query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find repository by user and repo name (check for duplicates)
   */
  static async findByUserAndRepoName(
    userId: number,
    repoName: string
  ): Promise<Repository | undefined> {
    return getDatabase()('repositories')
      .select('*')
      .from('repositories')
      .where({ user_id: userId, repo_name: repoName })
      .first();
  }

  /**
   * Find repositories by webhook secret (for webhook verification)
   */
  static async findByWebhookSecret(secret: string): Promise<Repository | undefined> {
    return getDatabase()('repositories')
      .select('*')
      .from('repositories')
      .where({ webhook_secret: secret })
      .first();
  }

  /**
   * Update last_sync_at timestamp
   */
  static async updateSyncTimestamp(id: number): Promise<void> {
    await getDatabase()('repositories')
      .where({ id })
      .update({ last_sync_at: new Date() });
  }

  /**
   * Find repositories needing polling sync (older than 1 hour)
   */
  static async findRepositoriesNeedingSync(limit: number = 10): Promise<Repository[]> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    return getDatabase()('repositories')
      .select('*')
      .from('repositories')
      .where({ is_active: true })
      .andWhere((query) => {
        query.whereNull('last_sync_at')
          .orWhere('last_sync_at', '<', oneHourAgo);
      })
      .limit(limit);
  }
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep "error" | wc -l`
Expected: 0

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/models/Repository.ts
git commit -m "feat: add query methods to RepositoryModel"
```

---

## Chunk 2: Integration Tests

### Task 3: Write Comprehensive Integration Tests for Repository Endpoints

**Files:**
- Create: `backend/tests/integration/repositories.test.ts`

- [ ] **Step 1: Write complete test file**

```typescript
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
      const repos = [];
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
```

- [ ] **Step 2: Run tests (should fail - RED phase)**

Run: `cd backend && npm test -- tests/integration/repositories.test.ts 2>&1 | tail -30`
Expected: Tests FAIL with "routes not found" or similar

- [ ] **Step 3: Commit test file**

```bash
cd /home/power/Projects/my_activity
git add backend/tests/integration/repositories.test.ts
git commit -m "test: add comprehensive repository integration tests"
```

---

## Chunk 3: Service & Routes Implementation

### Task 4: Create RepositoryService with Business Logic

**Files:**
- Create: `backend/src/services/RepositoryService.ts`

- [ ] **Step 1: Write complete RepositoryService**

```typescript
/**
 * Repository service
 * Business logic for repository management, discovery, and integrations
 */

import { Repository } from '../types/index';
import { RepositoryModel } from '../models/Repository';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';
import * as fs from 'fs';
import * as path from 'path';

export class RepositoryService {
  /**
   * Create a new repository
   */
  static async create(
    userId: number,
    data: Omit<Repository, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Repository> {
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create repository for another user');
    }

    // Check for duplicate repo_name per user
    const existing = await RepositoryModel.findByUserAndRepoName(userId, data.repo_name);
    if (existing) {
      throw AppErrors.conflict(`Repository '${data.repo_name}' already exists for this user`);
    }

    return RepositoryModel.create(data);
  }

  /**
   * Get repository by ID (user-scoped)
   */
  static async getById(userId: number, id: number): Promise<Repository | null> {
    const repo = await RepositoryModel.findByUserAndId(userId, id);
    return repo || null;
  }

  /**
   * Get all repositories for user with filters
   */
  static async getByUser(
    userId: number,
    filters: {
      is_active?: boolean;
      provider?: string;
      project_id?: number;
    } = {},
    limit: number = 50,
    offset: number = 0
  ): Promise<Repository[]> {
    return RepositoryModel.findByUserWithFilters(userId, filters, limit, offset);
  }

  /**
   * Update repository
   */
  static async update(
    userId: number,
    id: number,
    data: Partial<Omit<Repository, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Repository | null> {
    // Verify user owns this repository
    const existing = await this.getById(userId, id);
    if (!existing) return null;

    // Prevent changing user_id
    if (data.user_id && data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot change repository owner');
    }

    return RepositoryModel.update(id, data);
  }

  /**
   * Delete repository (soft delete)
   */
  static async delete(userId: number, id: number): Promise<boolean> {
    const existing = await this.getById(userId, id);
    if (!existing) return false;

    // Soft delete by setting is_active=false
    const updated = await RepositoryModel.update(id, { is_active: false });
    return !!updated;
  }

  /**
   * Discover local git repositories by scanning directory
   */
  static async discoverLocal(scanPath: string = process.env.HOME || '/home'): Promise<Array<{
    repo_name: string;
    local_path: string;
    provider: string;
    commit_count: number;
  }>> {
    const discovered = [];

    try {
      // Recursively scan for .git directories (limit depth to 3 levels)
      const findGitRepos = (dir: string, depth: number = 0, maxDepth: number = 3): string[] => {
        const repos: string[] = [];

        if (depth > maxDepth || !fs.existsSync(dir)) {
          return repos;
        }

        try {
          const items = fs.readdirSync(dir);
          for (const item of items) {
            if (item === '.git') {
              repos.push(dir);
            } else if (!item.startsWith('.')) {
              const fullPath = path.join(dir, item);
              const stat = fs.statSync(fullPath, { throwIfNoEntry: false });
              if (stat?.isDirectory()) {
                repos.push(...findGitRepos(fullPath, depth + 1, maxDepth));
              }
            }
          }
        } catch (err) {
          // Skip directories without read permission
        }

        return repos;
      };

      const gitDirs = findGitRepos(scanPath);

      // Extract repo info from each directory
      for (const gitDir of gitDirs) {
        const repoPath = path.dirname(gitDir);
        const repoName = path.basename(repoPath);

        // Get commit count using git rev-list
        try {
          const commitCount = await this.getCommitCount(repoPath);
          discovered.push({
            repo_name: repoName,
            local_path: repoPath,
            provider: 'local',
            commit_count: commitCount,
          });
        } catch (err) {
          // Skip if unable to read repo
        }
      }
    } catch (err) {
      throw AppErrors.internalServerError('Failed to discover repositories');
    }

    return discovered;
  }

  /**
   * Get commit count from a git repository
   */
  private static async getCommitCount(repoPath: string): Promise<number> {
    // Note: In production, use proper git library (simple-git)
    // For MVP, return estimate based on .git/objects size
    const gitDir = path.join(repoPath, '.git');
    if (!fs.existsSync(gitDir)) return 0;

    const objectsDir = path.join(gitDir, 'objects');
    if (!fs.existsSync(objectsDir)) return 0;

    let count = 0;
    const dirs = fs.readdirSync(objectsDir);
    for (const dir of dirs) {
      if (dir.length === 2 && /^[0-9a-f]{2}$/.test(dir)) {
        const objectPath = path.join(objectsDir, dir);
        const objects = fs.readdirSync(objectPath);
        count += objects.length;
      }
    }

    return count;
  }

  /**
   * Get available git integrations
   */
  static getAvailableIntegrations(): Array<{
    provider: string;
    name: string;
    auth_url?: string;
    is_connected: boolean;
  }> {
    return [
      {
        provider: 'github',
        name: 'GitHub',
        auth_url: `https://github.com/login/oauth/authorize?client_id=${process.env.GITHUB_CLIENT_ID || 'demo'}&scope=repo`,
        is_connected: false,
      },
      {
        provider: 'gitlab',
        name: 'GitLab',
        auth_url: `https://gitlab.com/oauth/authorize?client_id=${process.env.GITLAB_CLIENT_ID || 'demo'}&response_type=code&scope=api`,
        is_connected: false,
      },
      {
        provider: 'bitbucket',
        name: 'Bitbucket',
        auth_url: `https://bitbucket.org/site/oauth2/authorize?client_id=${process.env.BITBUCKET_CLIENT_ID || 'demo'}&response_type=code`,
        is_connected: false,
      },
    ];
  }

  /**
   * Connect to a git provider (OAuth callback handler)
   */
  static async connectIntegration(
    userId: number,
    provider: string,
    authCode: string
  ): Promise<{
    provider: string;
    connected: boolean;
    repositories?: Array<{ name: string; url: string }>;
  }> {
    // In production, exchange auth_code for access_token
    // Then fetch repositories from provider API
    // For MVP, return mock data

    if (provider === 'github') {
      return {
        provider: 'github',
        connected: true,
        repositories: [
          { name: 'sample-repo-1', url: 'https://github.com/user/sample-repo-1' },
          { name: 'sample-repo-2', url: 'https://github.com/user/sample-repo-2' },
        ],
      };
    } else if (provider === 'gitlab') {
      return {
        provider: 'gitlab',
        connected: true,
        repositories: [
          { name: 'gitlab-project-1', url: 'https://gitlab.com/user/gitlab-project-1' },
        ],
      };
    } else if (provider === 'bitbucket') {
      return {
        provider: 'bitbucket',
        connected: true,
        repositories: [
          { name: 'bitbucket-repo-1', url: 'https://bitbucket.org/user/bitbucket-repo-1' },
        ],
      };
    }

    throw AppErrors.badRequest(`Unsupported provider: ${provider}`);
  }

  /**
   * Sync repository (placeholder for CommitService)
   * Returns sync summary (actual sync handled by CommitService)
   */
  static async getSyncSummary(userId: number, repositoryId: number) {
    const repo = await this.getById(userId, repositoryId);
    if (!repo) return null;

    // Placeholder - actual implementation in CommitService
    return {
      repository_id: repositoryId,
      synced_at: new Date(),
      new_commits_count: 0,
      commits_linked_to_project: 0,
      commits_linked_to_activities: 0,
      errors: [],
    };
  }
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i "error" | head -5`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/services/RepositoryService.ts
git commit -m "feat: implement RepositoryService with CRUD and discovery"
```

---

### Task 5: Create Repository Routes

**Files:**
- Create: `backend/src/routes/repositories.ts`

- [ ] **Step 1: Write complete routes file**

```typescript
/**
 * Repository routes
 * Handles CRUD operations for repositories
 */

import { Router, Request, Response } from 'express';
import { RepositoryService } from '../services/RepositoryService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createRepositorySchema,
  updateRepositorySchema,
  repositoryIdParamSchema,
  discoverRepositoriesSchema,
  connectIntegrationSchema,
} from '../utils/repositoryValidators';
import { ApiResponse, Repository } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/repositories
 * Create a new repository
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createRepositorySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    const repoData = {
      ...req.body,
      user_id: userId,
    };

    const repository = await RepositoryService.create(userId, repoData);

    const response: ApiResponse<Repository> = {
      success: true,
      data: repository,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/repositories
 * List repositories with optional filters
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;
    const is_active = req.query.is_active
      ? req.query.is_active === 'true'
      : undefined;
    const provider = req.query.provider as string | undefined;
    const project_id = req.query.project_id
      ? parseInt(req.query.project_id as string)
      : undefined;

    const repositories = await RepositoryService.getByUser(
      userId,
      { is_active, provider, project_id },
      limit,
      offset
    );

    const response: ApiResponse<Repository[]> = {
      success: true,
      data: repositories,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/repositories/:id
 * Get single repository
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const repository = await RepositoryService.getById(userId, id);

    if (!repository) {
      throw AppErrors.notFound('Repository not found');
    }

    const response: ApiResponse<Repository> = {
      success: true,
      data: repository,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/repositories/:id
 * Update repository
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  validateRequest(updateRepositorySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const updated = await RepositoryService.update(userId, id, req.body);

    if (!updated) {
      throw AppErrors.notFound('Repository not found');
    }

    const response: ApiResponse<Repository> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/repositories/:id
 * Delete repository (soft delete)
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await RepositoryService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Repository not found');
    }

    res.status(204).send();
  })
);

/**
 * POST /api/repositories/discover
 * Discover local git repositories
 */
router.post(
  '/discover',
  requireAuth,
  validateRequest(discoverRepositoriesSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const scanPath = req.body.scan_path || process.env.HOME;

    const discovered = await RepositoryService.discoverLocal(scanPath);

    const response: ApiResponse<any[]> = {
      success: true,
      data: discovered,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/repositories/:id/sync
 * Manually sync repository
 */
router.post(
  '/:id/sync',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const repo = await RepositoryService.getById(userId, id);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    const syncSummary = await RepositoryService.getSyncSummary(userId, id);

    const response: ApiResponse<any> = {
      success: true,
      data: syncSummary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/repositories/integrations
 * Get available integrations
 */
router.get(
  '/integrations',
  requireAuth,
  asyncHandler(async (_req: Request, res: Response) => {
    const integrations = RepositoryService.getAvailableIntegrations();

    const response: ApiResponse<any[]> = {
      success: true,
      data: integrations,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/repositories/integrations/connect
 * Connect to a git provider
 */
router.post(
  '/integrations/connect',
  requireAuth,
  validateRequest(connectIntegrationSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { provider, auth_code } = req.body;

    const result = await RepositoryService.connectIntegration(userId, provider, auth_code);

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
```

- [ ] **Step 2: Run tests (should pass now)**

Run: `cd backend && npm test -- tests/integration/repositories.test.ts 2>&1 | grep -E "(PASS|FAIL|passed|failed)" | tail -5`
Expected: Tests PASS

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/routes/repositories.ts
git commit -m "feat: implement repository routes with CRUD and discovery endpoints"
```

---

## Chunk 4: App Registration & Verification

### Task 6: Register Routes and Verify

**Files:**
- Modify: `backend/src/app.ts` - Add repository routes registration

- [ ] **Step 1: Add repository routes to app.ts**

In `backend/src/app.ts`, find the routes section (around line 80-90) and add:

```typescript
// At the top with other imports:
import repositoryRoutes from './routes/repositories';

// In the routes section (after activities routes, before error handler):
// Repository routes
app.use('/api/repositories', repositoryRoutes);
```

- [ ] **Step 2: Verify build succeeds**

Run: `cd backend && npm run build 2>&1 | grep -i "error" | wc -l`
Expected: 0 errors

- [ ] **Step 3: Run full test suite**

Run: `cd backend && npm test 2>&1 | tail -40`
Expected: All tests passing, including new repository tests

- [ ] **Step 4: Commit app.ts**

```bash
cd /home/power/Projects/my_activity
git add backend/src/app.ts
git commit -m "feat: register repository routes in express app"
```

---

## Success Criteria

✅ All repository routes working (CRUD + discovery + integrations)
✅ All integration tests passing (15+ tests)
✅ User-scoped data access enforced
✅ Auto-discovery of local repos functional
✅ TypeScript build clean
✅ Code follows Activity/Finance/Project patterns

---

## Next Steps

After Task 6 completes:
1. Task 7 in Commit Tracking plan depends on repositories being complete
2. Task 10 in Code Activity plan depends on commits being complete
3. All features ready for parallel worker agents to implement Commit Tracking and Code Activity Integration

---

## Implementation Notes

- Repositories are lightweight aggregators (don't store commits)
- Integration with Commits happens at sync time via CommitService
- All endpoints are user-scoped via user_id
- Soft-delete (is_active=false) preserves historical data
- Discovery limited to 3 directory levels to avoid performance issues
- Webhook secrets stored for provider authentication
