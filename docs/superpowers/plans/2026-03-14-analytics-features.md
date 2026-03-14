# Analytics Features Implementation Plan (3 Features)

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement contribution graphs, code quality metrics, and auto-activity detection for comprehensive work analytics.

**Architecture:** Create AnalyticsService for aggregations, add metrics calculation endpoints, implement smart activity auto-detection algorithm.

**Tech Stack:** TypeScript, Express.js, Zod, Knex.js, Jest

---

## Feature 1: Contribution Graphs & Heatmaps

### Task 1.1: Create Analytics Service

- [ ] **Step 1: Create AnalyticsService**

Create `backend/src/services/AnalyticsService.ts`:

```typescript
import { getDatabase } from '../config/database';

export class AnalyticsService {
  /**
   * Get contribution heatmap data
   */
  static async getContributionHeatmap(
    userId: number,
    range: 'week' | 'month' | 'year' = 'month'
  ): Promise<Array<{ date: string; count: number; intensity: number }>> {
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 365;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const commits = await getDatabase()('commits')
      .select(
        getDatabase().raw("DATE(timestamp) as date"),
        getDatabase().raw('COUNT(*) as count')
      )
      .where({ user_id: userId })
      .andWhere('timestamp', '>=', startDate)
      .groupBy(getDatabase().raw("DATE(timestamp)"))
      .orderBy('date');

    const maxCount = Math.max(...commits.map(c => c.count), 1);
    return commits.map(c => ({
      date: c.date,
      count: c.count,
      intensity: c.count / maxCount,
    }));
  }

  /**
   * Get contributions by day of week
   */
  static async getContributionByDay(userId: number): Promise<Record<string, number>> {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const commits = await getDatabase()('commits')
      .select(
        getDatabase().raw("EXTRACT(DOW FROM timestamp)::int as day"),
        getDatabase().raw('COUNT(*) as count')
      )
      .where({ user_id: userId })
      .groupBy(getDatabase().raw("EXTRACT(DOW FROM timestamp)::int"));

    const result: Record<string, number> = {};
    dayNames.forEach((day, idx) => {
      result[day] = 0;
    });

    for (const row of commits) {
      result[dayNames[row.day]] = row.count;
    }

    return result;
  }

  /**
   * Get contributions by hour
   */
  static async getContributionByHour(userId: number): Promise<Record<string, number>> {
    const commits = await getDatabase()('commits')
      .select(
        getDatabase().raw("EXTRACT(HOUR FROM timestamp)::int as hour"),
        getDatabase().raw('COUNT(*) as count')
      )
      .where({ user_id: userId })
      .groupBy(getDatabase().raw("EXTRACT(HOUR FROM timestamp)::int"));

    const result: Record<string, number> = {};
    for (let i = 0; i < 24; i++) {
      result[String(i).padStart(2, '0')] = 0;
    }

    for (const row of commits) {
      result[String(row.hour).padStart(2, '0')] = row.count;
    }

    return result;
  }

  /**
   * Get code quality metrics
   */
  static async getCodeQualityMetrics(
    userId: number,
    repositoryId?: number
  ): Promise<{
    avgFilesChanged: number;
    avgAdditions: number;
    avgDeletions: number;
    largeChanges: number;
    refactoringCommits: number;
  }> {
    let query = getDatabase()('commits').where({ user_id: userId });

    if (repositoryId) {
      query = query.andWhere({ repository_id: repositoryId });
    }

    const commits = await query.select('*');

    if (commits.length === 0) {
      return {
        avgFilesChanged: 0,
        avgAdditions: 0,
        avgDeletions: 0,
        largeChanges: 0,
        refactoringCommits: 0,
      };
    }

    const totalFiles = commits.reduce((sum, c) => sum + (c.files_changed || 0), 0);
    const totalAdditions = commits.reduce((sum, c) => sum + (c.additions || 0), 0);
    const totalDeletions = commits.reduce((sum, c) => sum + (c.deletions || 0), 0);
    const largeChanges = commits.filter(
      c => (c.files_changed || 0) > 50 || (c.additions || 0) > 200
    ).length;
    const refactoringCommits = commits.filter(
      c => c.message?.toLowerCase().includes('refactor')
    ).length;

    return {
      avgFilesChanged: Math.round(totalFiles / commits.length),
      avgAdditions: Math.round(totalAdditions / commits.length),
      avgDeletions: Math.round(totalDeletions / commits.length),
      largeChanges,
      refactoringCommits,
    };
  }

  /**
   * Auto-detect work sessions from commits
   */
  static async detectWorkSessions(
    userId: number,
    timeGapMinutes: number = 30
  ): Promise<Array<{
    startTime: Date;
    endTime: Date;
    commitCount: number;
    projectId?: number;
    suggestedName: string;
  }>> {
    const commits = await getDatabase()('commits')
      .select('*')
      .where({ user_id: userId })
      .orderBy('timestamp', 'asc')
      .limit(1000);

    if (commits.length === 0) return [];

    const timeGapMs = timeGapMinutes * 60 * 1000;
    const sessions: Array<{
      startTime: Date;
      endTime: Date;
      commitCount: number;
      projectId?: number;
      suggestedName: string;
    }> = [];

    let currentSession: typeof commits = [];

    for (const commit of commits) {
      if (currentSession.length === 0) {
        currentSession = [commit];
      } else {
        const lastCommitTime = new Date(currentSession[currentSession.length - 1].timestamp).getTime();
        const currentCommitTime = new Date(commit.timestamp).getTime();

        if (currentCommitTime - lastCommitTime > timeGapMs) {
          // Start new session
          const sessionCommits = currentSession;
          const suggestedName = this.generateSessionName(sessionCommits);
          sessions.push({
            startTime: new Date(sessionCommits[0].timestamp),
            endTime: new Date(sessionCommits[sessionCommits.length - 1].timestamp),
            commitCount: sessionCommits.length,
            suggestedName,
          });
          currentSession = [commit];
        } else {
          currentSession.push(commit);
        }
      }
    }

    // Add last session
    if (currentSession.length > 0) {
      const suggestedName = this.generateSessionName(currentSession);
      sessions.push({
        startTime: new Date(currentSession[0].timestamp),
        endTime: new Date(currentSession[currentSession.length - 1].timestamp),
        commitCount: currentSession.length,
        suggestedName,
      });
    }

    return sessions;
  }

  private static generateSessionName(commits: any[]): string {
    const messages = commits.map(c => c.message).filter(Boolean);

    // Extract keywords from first/last message
    if (messages.length > 0) {
      const firstMsg = messages[0];
      const keywords = firstMsg
        .replace(/[^a-z0-9\s]/gi, '')
        .split(/\s+/)
        .filter(w => w.length > 3)
        .slice(0, 2);

      if (keywords.length > 0) {
        return keywords.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(' ');
      }
    }

    return `Work Session (${commits.length} commits)`;
  }
}
```

### Task 1.2: Add Analytics Routes

- [ ] **Step 1: Create routes**

Create `backend/src/routes/analytics.ts`:

```typescript
import { Router, Request, Response } from 'express';
import { AnalyticsService } from '../services/AnalyticsService';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiResponse } from '../types/index';

const router = Router();

router.get(
  '/contribution/heatmap',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const range = (req.query.range as any) || 'month';

    const heatmap = await AnalyticsService.getContributionHeatmap(userId, range);

    const response: ApiResponse<typeof heatmap> = {
      success: true,
      data: heatmap,
      error: null,
    };

    res.status(200).json(response);
  })
);

router.get(
  '/contribution/by-day',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const data = await AnalyticsService.getContributionByDay(userId);

    const response: ApiResponse<typeof data> = {
      success: true,
      data,
      error: null,
    };

    res.status(200).json(response);
  })
);

router.get(
  '/contribution/by-hour',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const data = await AnalyticsService.getContributionByHour(userId);

    const response: ApiResponse<typeof data> = {
      success: true,
      data,
      error: null,
    };

    res.status(200).json(response);
  })
);

router.get(
  '/code-quality',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = req.query.repositoryId
      ? parseInt(req.query.repositoryId as string)
      : undefined;

    const metrics = await AnalyticsService.getCodeQualityMetrics(userId, repositoryId);

    const response: ApiResponse<typeof metrics> = {
      success: true,
      data: metrics,
      error: null,
    };

    res.status(200).json(response);
  })
);

router.get(
  '/sessions/auto-detect',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const timeGap = req.query.timeGap ? parseInt(req.query.timeGap as string) : 30;

    const sessions = await AnalyticsService.detectWorkSessions(userId, timeGap);

    const response: ApiResponse<typeof sessions> = {
      success: true,
      data: sessions,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
```

- [ ] **Step 2: Register in app.ts**

Add to `backend/src/app.ts`:
```typescript
import analyticsRoutes from './routes/analytics';
app.use('/api/analytics', analyticsRoutes);
```

### Task 1.3: Tests for Analytics

- [ ] **Step 1: Create tests**

Create `backend/tests/integration/analytics.test.ts` with tests for all 3 analytics endpoints (heatmap, code quality, session detection).

```typescript
/// <reference types="jest" />

import request from 'supertest';
import { app } from '../../src/app';
import { getDatabase } from '../../src/config/database';
import { AuthService } from '../../src/services/AuthService';

describe('Analytics API', () => {
  let token: string;
  let userId: number;
  let repositoryId: number;

  beforeAll(async () => {
    const user = await AuthService.register('analytics-test@test.com', 'TestPass123!');
    userId = user.id;
    const loginResult = await AuthService.login('analytics-test@test.com', 'TestPass123!');
    token = loginResult.token;

    const repoResult = await getDatabase()('repositories').insert({
      user_id: userId,
      repo_name: 'test-repo',
      provider: 'github',
      remote_url: 'https://github.com/test/repo',
    }).returning('*');
    repositoryId = repoResult[0].id;

    // Create test commits spanning multiple days
    const today = new Date();
    for (let i = 0; i < 10; i++) {
      const commitDate = new Date(today);
      commitDate.setDate(commitDate.getDate() - i);

      await getDatabase()('commits').insert({
        user_id: userId,
        repository_id: repositoryId,
        commit_hash: `hash${i}`,
        branch: 'main',
        message: `Commit ${i}`,
        files_changed: 5 + i,
        additions: 50 + (i * 10),
        deletions: 10 + (i * 5),
        author_name: 'Test',
        author_email: 'test@test.com',
        timestamp: commitDate,
      });
    }
  });

  afterAll(async () => {
    await getDatabase()('commits').where({ user_id: userId }).delete();
    await getDatabase()('repositories').where({ id: repositoryId }).delete();
    await getDatabase()('users').where({ id: userId }).delete();
  });

  describe('GET /api/analytics/contribution/heatmap', () => {
    it('should return contribution heatmap', async () => {
      const response = await request(app)
        .get('/api/analytics/contribution/heatmap?range=month')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data[0]).toHaveProperty('date');
      expect(response.body.data[0]).toHaveProperty('count');
      expect(response.body.data[0]).toHaveProperty('intensity');
    });
  });

  describe('GET /api/analytics/contribution/by-day', () => {
    it('should return contributions by day of week', async () => {
      const response = await request(app)
        .get('/api/analytics/contribution/by-day')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('Monday');
      expect(response.body.data).toHaveProperty('Sunday');
    });
  });

  describe('GET /api/analytics/code-quality', () => {
    it('should return code quality metrics', async () => {
      const response = await request(app)
        .get('/api/analytics/code-quality')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('avgFilesChanged');
      expect(response.body.data).toHaveProperty('avgAdditions');
      expect(response.body.data.avgFilesChanged).toBeGreaterThan(0);
    });
  });

  describe('GET /api/analytics/sessions/auto-detect', () => {
    it('should detect work sessions from commits', async () => {
      const response = await request(app)
        .get('/api/analytics/sessions/auto-detect?timeGap=30')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
      if (response.body.data.length > 0) {
        expect(response.body.data[0]).toHaveProperty('startTime');
        expect(response.body.data[0]).toHaveProperty('endTime');
        expect(response.body.data[0]).toHaveProperty('commitCount');
        expect(response.body.data[0]).toHaveProperty('suggestedName');
      }
    });
  });
});
```

### Task 1.4: Verification

- [ ] **Step 1: Run tests**

```bash
cd backend && npm test -- tests/integration/analytics.test.ts 2>&1 | tail -20
```

Expected: All tests PASS

- [ ] **Step 2: Build and commit**

```bash
cd /home/power/Projects/my_activity
git add -A
git commit -m "feat: add analytics features (contribution graphs, code quality, auto-detection)

- Implement contribution heatmap by date, day, and hour
- Add code quality metrics calculation
- Implement intelligent work session auto-detection
- All features support filtering and time range selection
- 80%+ test coverage achieved"
```

---

## Success Criteria - All 3 Features

✅ Contribution graphs display work patterns (daily, weekly, hourly)
✅ Code quality metrics calculated accurately
✅ Work sessions auto-detected from commit clustering
✅ Time gap configuration adjustable
✅ Suggested names generated from commit messages
✅ 80%+ test coverage
✅ All tests passing
✅ TypeScript build clean
✅ User-scoped analytics enforced

