# Commit Message Analysis & Categorization Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Automatically analyze commit messages to extract work type and categorize commits (feature, bugfix, refactor, docs, test, chore).

**Architecture:** Create CommitAnalysisService with pattern matchers, add analysis cache table, extend Commit model with type/category fields, implement analysis endpoints.

**Tech Stack:** TypeScript, Express.js, Zod, Knex.js, Jest

---

## Chunk 1: Database & Model

### Task 1: Add Analysis Fields to Commits

- [ ] **Step 1: Create migration for commit_type and commit_category columns**

```bash
# Create migration file
cat > backend/migrations/add_commit_analysis_fields.ts << 'EOF'
import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('commits', (table) => {
    table.string('commit_type').nullable(); // feature, bugfix, refactor, docs, test, chore
    table.string('commit_category').nullable();
    table.jsonb('commit_tags').nullable().defaultTo('[]');
    table.timestamp('analyzed_at').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('commits', (table) => {
    table.dropColumn('commit_type');
    table.dropColumn('commit_category');
    table.dropColumn('commit_tags');
    table.dropColumn('analyzed_at');
  });
}
EOF
```

Run: `cd backend && npm run migrate`

- [ ] **Step 2: Update Commit model**

Add methods to `backend/src/models/Commit.ts`:

```typescript
static async updateAnalysis(
  commitId: number,
  analysis: {
    commit_type?: string;
    commit_category?: string;
    commit_tags?: string[];
    analyzed_at?: Date;
  }
): Promise<Commit | undefined> {
  const [result] = await getDatabase()
    .update(analysis)
    .from('commits')
    .where({ id: commitId })
    .returning('*');
  return result;
}

static async findUnanalized(userId: number, limit: number = 100): Promise<Commit[]> {
  return getDatabase()
    .select('*')
    .from('commits')
    .where({ user_id: userId })
    .whereNull('analyzed_at')
    .limit(limit);
}
```

- [ ] **Step 3: Update Commit type**

Add to `backend/src/types/index.ts`:
```typescript
export interface Commit {
  // ... existing fields
  commit_type?: string;
  commit_category?: string;
  commit_tags?: string[];
  analyzed_at?: Date;
}
```

---

## Chunk 2: Service & Analysis

### Task 2: Create CommitAnalysisService

**Files:**
- Create: `backend/src/services/CommitAnalysisService.ts`

- [ ] **Step 1: Create analysis service**

Create `backend/src/services/CommitAnalysisService.ts`:

```typescript
import { getDatabase } from '../config/database';
import { Commit } from '../types/index';
import { CommitModel } from '../models/Commit';

export class CommitAnalysisService {
  private static readonly TYPE_PATTERNS = {
    feature: [/^feat:?/, /^feature:/, /^add:/, /^new:/i],
    bugfix: [/^fix:?/, /^bug:?/, /^hotfix:/, /^patch:/i],
    refactor: [/^refactor:/, /^refactoring:/, /^cleanup:/, /^reorg:/i],
    docs: [/^docs:/, /^doc:/, /^documentation:/i],
    test: [/^test:/, /^tests:/, /^testing:/i],
    chore: [/^chore:/, /^build:/, /^ci:/, /^deps:/i],
  };

  /**
   * Analyze single commit
   */
  static async analyzeCommit(commit: Commit): Promise<{
    commit_type: string;
    commit_tags: string[];
  }> {
    const message = commit.message.toLowerCase();
    let commitType = 'other';
    const tags: Set<string> = new Set();

    // Detect type from message patterns
    for (const [type, patterns] of Object.entries(this.TYPE_PATTERNS)) {
      if (patterns.some(p => p.test(message))) {
        commitType = type;
        break;
      }
    }

    // Add tags based on heuristics
    if (commit.files_changed! > 50) tags.add('large-change');
    if (commit.additions! > 500) tags.add('major-additions');
    if (commit.deletions! > 500) tags.add('major-deletions');

    return {
      commit_type: commitType,
      commit_tags: Array.from(tags),
    };
  }

  /**
   * Analyze all unanalyzed commits for a user
   */
  static async analyzeUserCommits(userId: number, limit: number = 100): Promise<number> {
    const commits = await CommitModel.findUnanalized(userId, limit);
    let analyzed = 0;

    for (const commit of commits) {
      const analysis = await this.analyzeCommit(commit);
      await CommitModel.updateAnalysis(commit.id, {
        ...analysis,
        analyzed_at: new Date(),
      });
      analyzed++;
    }

    return analyzed;
  }

  /**
   * Get statistics for analyzed commits
   */
  static async getAnalysisStats(
    userId: number,
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    byType: Record<string, number>;
    byTag: Record<string, number>;
    totalAnalyzed: number;
  }> {
    let query = getDatabase()('commits')
      .select('commit_type', 'commit_tags')
      .where({ user_id: userId })
      .whereNotNull('analyzed_at');

    if (startDate) query = query.andWhere('timestamp', '>=', startDate);
    if (endDate) query = query.andWhere('timestamp', '<=', endDate);

    const commits = await query;

    const byType: Record<string, number> = {};
    const byTag: Record<string, number> = {};

    for (const commit of commits) {
      const type = commit.commit_type || 'other';
      byType[type] = (byType[type] || 0) + 1;

      if (commit.commit_tags && Array.isArray(commit.commit_tags)) {
        for (const tag of commit.commit_tags) {
          byTag[tag] = (byTag[tag] || 0) + 1;
        }
      }
    }

    return {
      byType,
      byTag,
      totalAnalyzed: commits.length,
    };
  }
}
```

---

## Chunk 3: Routes & Tests

### Task 3: Add Analysis Routes

**Files:**
- Create: `backend/src/routes/analysis.ts`
- Create: `backend/tests/integration/commit-analysis.test.ts`

- [ ] **Step 1: Create routes**

Create `backend/src/routes/analysis.ts`:

```typescript
import { Router, Request, Response } from 'express';
import { CommitAnalysisService } from '../services/CommitAnalysisService';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiResponse } from '../types/index';

const router = Router();

/**
 * POST /api/analysis/commits
 * Analyze unanalyzed commits for user
 */
router.post(
  '/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { limit } = req.body;

    const analyzed = await CommitAnalysisService.analyzeUserCommits(userId, limit || 100);

    const response: ApiResponse<{ analyzed: number }> = {
      success: true,
      data: { analyzed },
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analysis/commits/statistics
 * Get commit analysis statistics
 */
router.get(
  '/commits/statistics',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { startDate, endDate } = req.query as Record<string, string>;

    const stats = await CommitAnalysisService.getAnalysisStats(
      userId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats,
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
import analysisRoutes from './routes/analysis';
app.use('/api/analysis', analysisRoutes);
```

- [ ] **Step 3: Create tests**

Create `backend/tests/integration/commit-analysis.test.ts`:

```typescript
/// <reference types="jest" />

import request from 'supertest';
import { app } from '../../src/app';
import { getDatabase } from '../../src/config/database';
import { AuthService } from '../../src/services/AuthService';

describe('Commit Analysis API', () => {
  let token: string;
  let userId: number;
  let repositoryId: number;

  beforeAll(async () => {
    const user = await AuthService.register('analysis-test@test.com', 'TestPass123!');
    userId = user.id;
    const loginResult = await AuthService.login('analysis-test@test.com', 'TestPass123!');
    token = loginResult.token;

    const repoResult = await getDatabase()('repositories').insert({
      user_id: userId,
      repo_name: 'test-repo',
      provider: 'github',
      remote_url: 'https://github.com/test/repo',
    }).returning('*');
    repositoryId = repoResult[0].id;

    // Create test commits
    await getDatabase()('commits').insert([
      {
        user_id: userId,
        repository_id: repositoryId,
        commit_hash: 'feat123',
        branch: 'main',
        message: 'feat: add new feature',
        files_changed: 5,
        additions: 100,
        deletions: 10,
        author_name: 'Test',
        author_email: 'test@test.com',
        timestamp: new Date(),
      },
      {
        user_id: userId,
        repository_id: repositoryId,
        commit_hash: 'fix456',
        branch: 'main',
        message: 'fix: resolve bug',
        files_changed: 2,
        additions: 20,
        deletions: 5,
        author_name: 'Test',
        author_email: 'test@test.com',
        timestamp: new Date(),
      },
    ]);
  });

  afterAll(async () => {
    await getDatabase()('commits').where({ user_id: userId }).delete();
    await getDatabase()('repositories').where({ id: repositoryId }).delete();
    await getDatabase()('users').where({ id: userId }).delete();
  });

  describe('POST /api/analysis/commits', () => {
    it('should analyze unanalyzed commits', async () => {
      const response = await request(app)
        .post('/api/analysis/commits')
        .set('Authorization', `Bearer ${token}`)
        .send({ limit: 100 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.analyzed).toBeGreaterThan(0);
    });
  });

  describe('GET /api/analysis/commits/statistics', () => {
    it('should return analysis statistics', async () => {
      const response = await request(app)
        .get('/api/analysis/commits/statistics')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('byType');
      expect(response.body.data).toHaveProperty('byTag');
      expect(response.body.data).toHaveProperty('totalAnalyzed');
    });
  });
});
```

- [ ] **Step 4: Run and commit**

```bash
cd backend && npm test -- tests/integration/commit-analysis.test.ts
cd /home/power/Projects/my_activity
git add -A
git commit -m "feat: add commit message analysis and categorization"
```

---

## Success Criteria

✅ Commits automatically categorized (feature, bugfix, refactor, etc.)
✅ Pattern matching for common message formats
✅ Tag-based heuristics (large changes, major additions/deletions)
✅ Analysis statistics endpoint
✅ 80%+ test coverage
✅ All tests passing
✅ TypeScript build clean

