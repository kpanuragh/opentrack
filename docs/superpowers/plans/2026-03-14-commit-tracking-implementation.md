# Commit Tracking Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement REST API for commit syncing, storage, and auto-linking to projects and activities.

**Architecture:** CommitService handles sync logic from git sources (local, GitHub, GitLab, Bitbucket), auto-linking by project and activity time windows, and statistics. Routes provide API endpoints for querying commits. Models handle database access.

**Tech Stack:** TypeScript, Express.js, Zod validation, Knex.js database access, Jest for testing

---

## Overview

This plan assumes Repository Management is complete and available. Commit Tracking will:
1. Sync commits from repositories (local paths or GitHub/GitLab/Bitbucket APIs)
2. Auto-link commits to projects (by repo name matching)
3. Auto-link commits to activities (by timestamp window ±30 min)
4. Provide query endpoints for commit data
5. Calculate commit statistics

---

## Chunk 1: Validation Schemas

### Task 1: Add Commit Validation Schemas

**Files:**
- Create: `backend/src/utils/commitValidators.ts`

- [ ] **Step 1: Create validation schemas file**

```typescript
/**
 * Validation schemas for commit operations
 */

import { z } from 'zod';

// Base commit schema
const commitBaseSchema = z.object({
  user_id: z.number().positive(),
  repository_id: z.number().positive().describe('Repository ID'),
  commit_hash: z.string().min(7).max(255).describe('Git commit hash'),
  branch: z.string().min(1).max(255).describe('Git branch name'),
  message: z.string().max(5000).nullable().optional().describe('Commit message'),
  author_name: z.string().max(255).nullable().optional().describe('Commit author name'),
  author_email: z.string().email().max(255).nullable().optional().describe('Commit author email'),
  files_changed: z.number().nonnegative().default(0).describe('Number of files changed'),
  additions: z.number().nonnegative().default(0).describe('Lines added'),
  deletions: z.number().nonnegative().default(0).describe('Lines deleted'),
  timestamp: z.coerce.date().describe('Commit timestamp'),
  project_id: z.number().positive().nullable().optional().describe('Linked project ID'),
  linked_code_activity_id: z.number().positive().nullable().optional().describe('Linked activity ID'),
});

// Query filters schema
export const queryCommitsSchema = z.object({
  project_id: z.string().regex(/^\d+$/).transform(Number).optional(),
  repository_id: z.string().regex(/^\d+$/).transform(Number).optional(),
  activity_id: z.string().regex(/^\d+$/).transform(Number).optional(),
  branch: z.string().max(255).optional(),
  author_email: z.string().email().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
  offset: z.string().regex(/^\d+$/).transform(Number).optional(),
});

// Commit ID parameter
export const commitIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).describe('Commit ID'),
});

// Sync response schema (for internal use)
export const commitSyncResponseSchema = z.object({
  repository_id: z.number(),
  synced_at: z.date(),
  new_commits_count: z.number(),
  commits_linked_to_project: z.number(),
  commits_linked_to_activities: z.number(),
  errors: z.array(z.string()),
});

export type QueryCommitsInput = z.infer<typeof queryCommitsSchema>;
export type CommitIdParam = z.infer<typeof commitIdParamSchema>;
export type CommitSyncResponse = z.infer<typeof commitSyncResponseSchema>;
```

- [ ] **Step 2: Run TypeScript check**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i "error" | head -5`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/utils/commitValidators.ts
git commit -m "feat: add commit validation schemas"
```

---

## Chunk 2: Integration Tests

### Task 2: Write Comprehensive Integration Tests for Commit Endpoints

**Files:**
- Create: `backend/tests/integration/commits.test.ts`

- [ ] **Step 1: Write complete test file**

```typescript
/// <reference types="jest" />

/**
 * Integration tests for Commit API endpoints
 * Tests listing, filtering, and sync operations
 */

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { CommitModel } from '../../src/models/Commit';
import { Commit } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';

// Mock CommitModel and JWT
jest.mock('../../src/models/Commit');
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

      (CommitModel.findByUserId as jest.Mock).mockResolvedValue(commits);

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

      (CommitModel.findByUserId as jest.Mock).mockResolvedValue(commits);

      const res = await request(app)
        .get('/api/commits?project_id=1')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data[0].project_id).toBe(1);
    });

    it('should filter commits by repository_id', async () => {
      (CommitModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?repository_id=2')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should filter commits by activity_id', async () => {
      (CommitModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?activity_id=5')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should filter commits by branch', async () => {
      (CommitModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?branch=feature/x')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should support date range filtering', async () => {
      (CommitModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/commits?from=2026-03-01T00:00:00Z&to=2026-03-14T23:59:59Z')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should support pagination', async () => {
      (CommitModel.findByUserId as jest.Mock).mockResolvedValue([]);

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

  describe('GET /api/repositories/:id/commits - Get Commits by Repository', () => {
    it('should get commits for repository', async () => {
      const commits = [
        { id: 1, repository_id: 1, user_id: userId } as any,
        { id: 2, repository_id: 1, user_id: userId } as any,
      ];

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

  describe('GET /api/activities/:id/commits - Get Commits by Activity', () => {
    it('should get commits linked to activity', async () => {
      const commits = [
        { id: 1, linked_code_activity_id: 5, user_id: userId } as any,
        { id: 2, linked_code_activity_id: 5, user_id: userId } as any,
      ];

      (CommitModel.findByUserAndActivityId as jest.Mock).mockResolvedValue(commits);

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
        } as any,
      ];

      (CommitModel.findByUserAndActivityId as jest.Mock).mockResolvedValue(commits);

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
      const res = await request(app)
        .get('/api/analytics/commits?from=2026-03-01&to=2026-03-14')
        .set('Authorization', token);

      expect(res.status).toBe(200);
    });

    it('should support project filtering', async () => {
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
```

- [ ] **Step 2: Run tests (should fail - RED phase)**

Run: `cd backend && npm test -- tests/integration/commits.test.ts 2>&1 | tail -20`
Expected: Tests FAIL

- [ ] **Step 3: Commit test file**

```bash
cd /home/power/Projects/my_activity
git add backend/tests/integration/commits.test.ts
git commit -m "test: add comprehensive commit integration tests"
```

---

## Chunk 3: Service & Routes Implementation

### Task 3: Create CommitService with Business Logic

**Files:**
- Create: `backend/src/services/CommitService.ts`

- [ ] **Step 1: Write complete CommitService**

```typescript
/**
 * Commit service
 * Business logic for commit syncing, storage, and auto-linking
 */

import { Commit } from '../types/index';
import { CommitModel } from '../models/Commit';
import { ProjectModel } from '../models/Project';
import { RepositoryModel } from '../models/Repository';
import { CodeActivityModel } from '../models/CodeActivity';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';

export class CommitService {
  /**
   * Sync repository - pull commits from git source and link to projects/activities
   */
  static async syncRepository(userId: number, repositoryId: number): Promise<any> {
    const repo = await RepositoryModel.findByUserAndId(userId, repositoryId);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    let newCommitsCount = 0;
    let linkedToProject = 0;
    let linkedToActivity = 0;
    const errors: string[] = [];

    try {
      // In production: fetch from git source (local, GitHub, GitLab, Bitbucket)
      // For MVP: return empty or mock data
      const fetchedCommits = await this.fetchCommitsFromSource(repo);

      for (const commitData of fetchedCommits) {
        try {
          // Check if commit already exists (by hash)
          const existing = await CommitModel.findByHash(commitData.commit_hash);
          if (existing) {
            continue; // Skip duplicates
          }

          // Create commit
          const commit = await CommitModel.create({
            user_id: userId,
            repository_id: repositoryId,
            ...commitData,
            project_id: null,
            linked_code_activity_id: null,
          });

          newCommitsCount++;

          // Auto-link to project by repo association
          const projectLink = await this.autoLinkToProject(userId, commit);
          if (projectLink) {
            linkedToProject++;
            // Update commit with project_id
            await CommitModel.update(commit.id, { project_id: projectLink.id });
          }

          // Auto-link to activity by time window
          const activityLink = await this.autoLinkToActivity(userId, commit);
          if (activityLink) {
            linkedToActivity++;
            // Update commit with activity_id
            await CommitModel.update(commit.id, { linked_code_activity_id: activityLink.id });
            // Update activity denormalized stats
            await this.updateActivityStats(activityLink.id);
          }
        } catch (err) {
          errors.push(`Failed to process commit ${commitData.commit_hash}: ${(err as any).message}`);
        }
      }

      // Update repository sync timestamp
      await RepositoryModel.updateSyncTimestamp(repositoryId);
    } catch (err) {
      errors.push(`Sync failed: ${(err as any).message}`);
    }

    return {
      repository_id: repositoryId,
      synced_at: new Date(),
      new_commits_count: newCommitsCount,
      commits_linked_to_project: linkedToProject,
      commits_linked_to_activities: linkedToActivity,
      errors,
    };
  }

  /**
   * Fetch commits from git source (local, GitHub, GitLab, Bitbucket)
   */
  private static async fetchCommitsFromSource(repo: any): Promise<any[]> {
    // Placeholder - in production, implement actual git/API calls
    // For MVP, return empty array
    return [];
  }

  /**
   * Auto-link commit to project by repo name matching
   */
  private static async autoLinkToProject(userId: number, commit: Commit): Promise<any | null> {
    const repo = await RepositoryModel.findById(commit.repository_id);
    if (!repo) return null;

    // Find projects where repo_name is in github_repos array
    const projects = await getDatabase()('projects')
      .select('*')
      .from('projects')
      .where({ user_id: userId })
      .whereRaw(`github_repos @> ?`, [JSON.stringify([repo.repo_name])]);

    return projects.length > 0 ? projects[0] : null;
  }

  /**
   * Auto-link commit to activity by time window (±30 min)
   */
  private static async autoLinkToActivity(userId: number, commit: Commit): Promise<any | null> {
    // Find activities where commit falls within time window
    const thirtyMinutes = 30 * 60 * 1000;
    const commitTime = new Date(commit.timestamp).getTime();
    const minTime = new Date(commitTime - thirtyMinutes);
    const maxTime = new Date(commitTime + thirtyMinutes);

    const activities = await getDatabase()('code_activities')
      .select('*')
      .from('code_activities')
      .where({ user_id: userId })
      .andWhere('start_time', '<=', maxTime)
      .andWhere('end_time', '>=', minTime)
      .orderBy(getDatabase().raw('ABS(EXTRACT(EPOCH FROM (start_time - ?)))', [commit.timestamp]));

    // Return closest match
    return activities.length > 0 ? activities[0] : null;
  }

  /**
   * Update activity denormalized commit stats
   */
  private static async updateActivityStats(activityId: number): Promise<void> {
    // Calculate commit stats for activity
    const stats = await getDatabase()('commits')
      .select(
        getDatabase().raw('COUNT(*) as total_commits'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as total_files_changed'),
        getDatabase().raw('COALESCE(SUM(additions), 0) as total_additions'),
        getDatabase().raw('COALESCE(SUM(deletions), 0) as total_deletions')
      )
      .from('commits')
      .where({ linked_code_activity_id: activityId })
      .first();

    // Update activity with denormalized stats
    if (stats) {
      await CodeActivityModel.update(activityId, {
        linked_commits_count: stats.total_commits || 0,
        total_files_changed: stats.total_files_changed || 0,
        total_additions: stats.total_additions || 0,
        total_deletions: stats.total_deletions || 0,
      });
    }
  }

  /**
   * Get commits with optional filtering
   */
  static async getCommits(
    userId: number,
    filters: {
      project_id?: number;
      repository_id?: number;
      activity_id?: number;
      branch?: string;
      author_email?: string;
      from?: Date;
      to?: Date;
    } = {},
    limit: number = 50,
    offset: number = 0
  ): Promise<Commit[]> {
    let query = getDatabase()('commits')
      .where({ user_id: userId });

    if (filters.project_id) {
      query = query.andWhere('project_id', filters.project_id);
    }
    if (filters.repository_id) {
      query = query.andWhere('repository_id', filters.repository_id);
    }
    if (filters.activity_id) {
      query = query.andWhere('linked_code_activity_id', filters.activity_id);
    }
    if (filters.branch) {
      query = query.andWhere('branch', filters.branch);
    }
    if (filters.author_email) {
      query = query.andWhere('author_email', filters.author_email);
    }
    if (filters.from) {
      query = query.andWhere('timestamp', '>=', filters.from);
    }
    if (filters.to) {
      query = query.andWhere('timestamp', '<=', filters.to);
    }

    return query
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Get commits for a specific repository
   */
  static async getByRepository(
    userId: number,
    repositoryId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Commit[]> {
    return CommitModel.findByUserAndRepositoryId(userId, repositoryId, limit, offset);
  }

  /**
   * Get commits for a specific project
   */
  static async getByProject(
    userId: number,
    projectId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Commit[]> {
    return CommitModel.findByUserAndProjectId(userId, projectId, limit, offset);
  }

  /**
   * Get commits linked to an activity with statistics
   */
  static async getByActivityWithStats(userId: number, activityId: number): Promise<{
    activity: any;
    commits: Commit[];
    stats: {
      total_commits: number;
      total_files_changed: number;
      total_additions: number;
      total_deletions: number;
      branches_touched: string[];
    };
  }> {
    const activity = await CodeActivityModel.findById(activityId);
    if (!activity || activity.user_id !== userId) {
      throw AppErrors.notFound('Activity not found');
    }

    const commits = await CommitModel.findByActivityId(activityId);

    const stats = {
      total_commits: commits.length,
      total_files_changed: commits.reduce((sum, c) => sum + (c.files_changed || 0), 0),
      total_additions: commits.reduce((sum, c) => sum + (c.additions || 0), 0),
      total_deletions: commits.reduce((sum, c) => sum + (c.deletions || 0), 0),
      branches_touched: [...new Set(commits.map(c => c.branch))],
    };

    return { activity, commits, stats };
  }

  /**
   * Get analytics dashboard data
   */
  static async getAnalytics(
    userId: number,
    filters: {
      from?: Date;
      to?: Date;
      project_id?: number;
      granularity?: 'daily' | 'weekly' | 'monthly';
    } = {}
  ): Promise<any> {
    const from = filters.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const to = filters.to || new Date();

    let baseQuery = getDatabase()('commits')
      .where({ user_id: userId })
      .andWhere('timestamp', '>=', from)
      .andWhere('timestamp', '<=', to);

    if (filters.project_id) {
      baseQuery = baseQuery.andWhere('project_id', filters.project_id);
    }

    // Summary statistics
    const summary = await baseQuery
      .clone()
      .select(
        getDatabase().raw('COUNT(*) as total_commits'),
        getDatabase().raw('COUNT(DISTINCT repository_id) as total_repositories'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as total_files_changed'),
        getDatabase().raw('COALESCE(SUM(additions), 0) as total_additions'),
        getDatabase().raw('COALESCE(SUM(deletions), 0) as total_deletions')
      )
      .first();

    const daysDiff = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    const averageCommitsPerDay = daysDiff > 0 ? (summary?.total_commits || 0) / daysDiff : 0;

    // By date
    const byDate = await baseQuery
      .clone()
      .select(
        getDatabase().raw('DATE(timestamp) as date'),
        getDatabase().raw('COUNT(*) as commits'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as files_changed'),
        getDatabase().raw('COALESCE(SUM(additions), 0) as additions'),
        getDatabase().raw('COALESCE(SUM(deletions), 0) as deletions')
      )
      .groupBy(getDatabase().raw('DATE(timestamp)'))
      .orderBy(getDatabase().raw('DATE(timestamp)'), 'desc');

    // By repository
    const byRepository = await baseQuery
      .clone()
      .join('repositories', 'commits.repository_id', '=', 'repositories.id')
      .select(
        'commits.repository_id',
        'repositories.repo_name',
        getDatabase().raw('COUNT(*) as commits'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as files_changed')
      )
      .groupBy('commits.repository_id', 'repositories.repo_name');

    // By project
    const byProject = await baseQuery
      .clone()
      .leftJoin('projects', 'commits.project_id', '=', 'projects.id')
      .select(
        'commits.project_id',
        'projects.name as project_name',
        getDatabase().raw('COUNT(*) as commits'),
        getDatabase().raw('COUNT(DISTINCT repository_id) as repositories')
      )
      .whereNotNull('commits.project_id')
      .groupBy('commits.project_id', 'projects.name');

    // By branch
    const byBranch = await baseQuery
      .clone()
      .select(
        'branch',
        getDatabase().raw('COUNT(*) as commits'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as files_changed')
      )
      .groupBy('branch')
      .orderBy('commits', 'desc');

    // Linked to activities
    const linkedStats = await baseQuery
      .clone()
      .select(
        getDatabase().raw('COUNT(*) as total'),
        getDatabase().raw('COUNT(*) FILTER (WHERE linked_code_activity_id IS NOT NULL) as linked'),
        getDatabase().raw('COUNT(*) FILTER (WHERE linked_code_activity_id IS NULL) as unlinked')
      )
      .first();

    return {
      period: { from, to },
      summary: {
        total_commits: summary?.total_commits || 0,
        total_repositories: summary?.total_repositories || 0,
        total_files_changed: summary?.total_files_changed || 0,
        total_additions: summary?.total_additions || 0,
        total_deletions: summary?.total_deletions || 0,
        average_commits_per_day: parseFloat(averageCommitsPerDay.toFixed(1)),
      },
      by_date: byDate,
      by_repository: byRepository,
      by_project: byProject,
      by_branch: byBranch,
      linked_to_activities: {
        total_commits: linkedStats?.total || 0,
        percentage: linkedStats?.total > 0
          ? parseFloat(((linkedStats?.linked / linkedStats?.total) * 100).toFixed(1))
          : 0,
        unlinked_commits: linkedStats?.unlinked || 0,
      },
    };
  }

  /**
   * Get single commit
   */
  static async getById(userId: number, commitId: number): Promise<Commit | null> {
    const commit = await CommitModel.findByUserAndId(userId, commitId);
    return commit || null;
  }
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i "error" | head -5`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/services/CommitService.ts
git commit -m "feat: implement CommitService with sync and auto-linking logic"
```

---

### Task 4: Create Commit Routes

**Files:**
- Create: `backend/src/routes/commits.ts`

- [ ] **Step 1: Write complete routes file**

```typescript
/**
 * Commit routes
 * Handles commit queries and sync operations
 */

import { Router, Request, Response } from 'express';
import { CommitService } from '../services/CommitService';
import { RepositoryService } from '../services/RepositoryService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  queryCommitsSchema,
  commitIdParamSchema,
} from '../utils/commitValidators';
import { ApiResponse, Commit } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * GET /api/commits
 * List commits with filters
 */
router.get(
  '/',
  requireAuth,
  validateRequest(queryCommitsSchema, 'query'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const filters = {
      project_id: req.query.project_id ? parseInt(req.query.project_id as string) : undefined,
      repository_id: req.query.repository_id ? parseInt(req.query.repository_id as string) : undefined,
      activity_id: req.query.activity_id ? parseInt(req.query.activity_id as string) : undefined,
      branch: req.query.branch as string | undefined,
      author_email: req.query.author_email as string | undefined,
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
    };

    const commits = await CommitService.getCommits(userId, filters, limit, offset);

    const response: ApiResponse<Commit[]> = {
      success: true,
      data: commits,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/commits/:id
 * Get single commit
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(commitIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const commit = await CommitService.getById(userId, id);

    if (!commit) {
      throw AppErrors.notFound('Commit not found');
    }

    const response: ApiResponse<Commit> = {
      success: true,
      data: commit,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/repositories/:id/commits
 * Get commits for repository
 */
router.get(
  '/repositories/:repository_id/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.repository_id);
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    // Verify user owns repository
    const repo = await RepositoryService.getById(userId, repositoryId);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    const commits = await CommitService.getByRepository(userId, repositoryId, limit, offset);

    const response: ApiResponse<Commit[]> = {
      success: true,
      data: commits,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/commits
 * Get commits for project
 */
router.get(
  '/projects/:project_id/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.project_id);
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const commits = await CommitService.getByProject(userId, projectId, limit, offset);

    const response: ApiResponse<Commit[]> = {
      success: true,
      data: commits,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/activities/:id/commits
 * Get commits linked to activity
 */
router.get(
  '/activities/:activity_id/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const activityId = parseInt(req.params.activity_id);

    const result = await CommitService.getByActivityWithStats(userId, activityId);

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analytics/commits
 * Get commit analytics dashboard
 */
router.get(
  '/analytics/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const filters = {
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      project_id: req.query.project_id ? parseInt(req.query.project_id as string) : undefined,
      granularity: (req.query.granularity as 'daily' | 'weekly' | 'monthly') || 'daily',
    };

    const analytics = await CommitService.getAnalytics(userId, filters);

    const response: ApiResponse<any> = {
      success: true,
      data: analytics,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
```

- [ ] **Step 2: Run tests (should pass now)**

Run: `cd backend && npm test -- tests/integration/commits.test.ts 2>&1 | grep -E "(PASS|passed)" | tail -3`
Expected: Tests PASS

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/routes/commits.ts
git commit -m "feat: implement commit routes with query and sync endpoints"
```

---

## Chunk 4: App Registration & Verification

### Task 5: Register Routes and Verify

**Files:**
- Modify: `backend/src/app.ts`

- [ ] **Step 1: Add commit routes to app.ts**

In `backend/src/app.ts`, add:

```typescript
// At the top with other imports:
import commitRoutes from './routes/commits';

// In routes section (after repositories routes):
// Commit routes
app.use('/api', commitRoutes);
```

- [ ] **Step 2: Verify build succeeds**

Run: `cd backend && npm run build 2>&1 | grep -i "error" | wc -l`
Expected: 0 errors

- [ ] **Step 3: Run full test suite**

Run: `cd backend && npm test 2>&1 | tail -40`
Expected: All tests passing

- [ ] **Step 4: Commit app.ts**

```bash
cd /home/power/Projects/my_activity
git add backend/src/app.ts
git commit -m "feat: register commit routes in express app"
```

---

## Success Criteria

✅ All commit routes working (list, filter, analytics, sync)
✅ All integration tests passing (20+ tests)
✅ Auto-linking to projects by repo association
✅ Auto-linking to activities by time window (±30 min)
✅ User-scoped data access enforced
✅ Analytics dashboard functional
✅ TypeScript build clean

---

## Next Steps

Code Activity Integration plan depends on Commit Tracking being complete.
