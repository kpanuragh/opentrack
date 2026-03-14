# Code Activity Integration Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend existing CodeActivityService and routes to display linked commits, calculate commit statistics, and support manual commit linking/unlinking.

**Architecture:** Extend CodeActivityService with methods to fetch linked commits and calculate statistics. Update CodeActivity routes to return commit data. Extend CodeActivity model with denormalized commit stat columns.

**Tech Stack:** TypeScript, Express.js, Zod validation, Knex.js database access, Jest for testing

---

## Overview

This plan assumes both Repository Management and Commit Tracking are complete. Code Activity Integration will:
1. Extend CodeActivity model with denormalized commit stats columns
2. Update CodeActivityService to include commit linking/unlinking logic
3. Update CodeActivity routes to display linked commits
4. Add endpoints for manual commit linking/unlinking
5. Ensure denormalized stats stay in sync

---

## Chunk 1: Model & Test Extensions

### Task 1: Extend CodeActivityModel and Update Integration Tests

**Files:**
- Modify: `backend/src/models/CodeActivity.ts` (add query methods)
- Modify: `backend/tests/integration/codeActivities.test.ts` (extend existing tests)

- [ ] **Step 1: Add query methods to CodeActivityModel**

In `backend/src/models/CodeActivity.ts`, add these methods at the end of the class:

```typescript
  /**
   * Find by ID (for commit display)
   */
  static async findById(id: number): Promise<CodeActivity | undefined> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ id })
      .first();
  }

  /**
   * Find activity by user and ID (authorization check)
   */
  static async findByUserAndId(userId: number, id: number): Promise<CodeActivity | undefined> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Update activity with denormalized commit stats
   */
  static async updateWithStats(
    id: number,
    data: Partial<CodeActivity & {
      linked_commits_count: number;
      total_files_changed: number;
      total_additions: number;
      total_deletions: number;
    }>
  ): Promise<CodeActivity | undefined> {
    const [activity] = await getDatabase()
      .update(data)
      .from('code_activities')
      .where({ id })
      .returning('*');
    return activity;
  }
```

- [ ] **Step 2: Run TypeScript check**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i "error" | head -5`
Expected: No errors

- [ ] **Step 3: Extend integration tests**

In `backend/tests/integration/codeActivities.test.ts`, add these test cases to existing describe blocks:

```typescript
  describe('GET /api/activities/:id - Extended with Commits', () => {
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
      } as any;

      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/activities/5')
        .set('Authorization', token);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('linked_commits_count');
      expect(res.body.data).toHaveProperty('total_files_changed');
    });

    it('should include commit stats in activity response', async () => {
      const activity = {
        id: 5,
        user_id: userId,
        linked_commits_count: 5,
        total_files_changed: 10,
        total_additions: 200,
        total_deletions: 50,
      } as any;

      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);

      const res = await request(app)
        .get('/api/activities/5')
        .set('Authorization', token);

      expect(res.body.data.linked_commits_count).toBe(5);
      expect(res.body.data.total_files_changed).toBe(10);
      expect(res.body.data.total_additions).toBe(200);
      expect(res.body.data.total_deletions).toBe(50);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/activities/5');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/activities/:id/link-commits - Link Commits', () => {
    it('should link commits to activity', async () => {
      const activity = {
        id: 5,
        user_id: userId,
        linked_commits_count: 3,
      } as any;

      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);
      (CodeActivityModel.updateWithStats as jest.Mock).mockResolvedValue({
        ...activity,
        linked_commits_count: 5,
        total_files_changed: 15,
      });

      const res = await request(app)
        .post('/api/activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1, 2],
          unlink: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('linked_commits');
      expect(res.body.data).toHaveProperty('updated_stats');
    });

    it('should unlink commits from activity', async () => {
      const activity = {
        id: 5,
        user_id: userId,
        linked_commits_count: 5,
      } as any;

      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);
      (CodeActivityModel.updateWithStats as jest.Mock).mockResolvedValue({
        ...activity,
        linked_commits_count: 3,
      });

      const res = await request(app)
        .post('/api/activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1, 2],
          unlink: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.linked_commits).toBe(2);
    });

    it('should validate commit IDs', async () => {
      const res = await request(app)
        .post('/api/activities/5/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: ['invalid'],
          unlink: false,
        });

      expect(res.status).toBe(400);
    });

    it('should return 404 for non-existent activity', async () => {
      (CodeActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .post('/api/activities/999/link-commits')
        .set('Authorization', token)
        .send({
          commit_ids: [1],
          unlink: false,
        });

      expect(res.status).toBe(404);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/activities/5/link-commits')
        .send({
          commit_ids: [1],
          unlink: false,
        });

      expect(res.status).toBe(401);
    });
  });
```

- [ ] **Step 4: Run tests**

Run: `cd backend && npm test -- tests/integration/codeActivities.test.ts 2>&1 | tail -20`
Expected: Tests PASS

- [ ] **Step 5: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/models/CodeActivity.ts backend/tests/integration/codeActivities.test.ts
git commit -m "feat: extend CodeActivity model with commit stat methods and tests"
```

---

## Chunk 2: Service Extension

### Task 2: Extend CodeActivityService with Commit Linking

**Files:**
- Modify: `backend/src/services/CodeActivityService.ts`

- [ ] **Step 1: Add methods to CodeActivityService**

In `backend/src/services/CodeActivityService.ts`, add these methods:

```typescript
  /**
   * Get activity with linked commits and stats
   */
  static async getActivityWithCommits(userId: number, activityId: number): Promise<any> {
    const activity = await CodeActivityModel.findByUserAndId(userId, activityId);
    if (!activity) return null;

    // Fetch linked commits (simplified - in production use CommitService)
    const commits = await getDatabase()('commits')
      .select('*')
      .from('commits')
      .where({ linked_code_activity_id: activityId })
      .orderBy('timestamp', 'desc');

    return {
      ...activity,
      linked_commits: commits,
      stats: {
        total_commits: activity.linked_commits_count || 0,
        total_files_changed: activity.total_files_changed || 0,
        total_additions: activity.total_additions || 0,
        total_deletions: activity.total_deletions || 0,
      },
    };
  }

  /**
   * Link commits to activity (manual override)
   */
  static async linkCommits(
    userId: number,
    activityId: number,
    commitIds: number[]
  ): Promise<any> {
    const activity = await CodeActivityModel.findByUserAndId(userId, activityId);
    if (!activity) {
      throw AppErrors.notFound('Activity not found');
    }

    // Verify commits belong to user
    const commits = await getDatabase()('commits')
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .whereIn('id', commitIds);

    if (commits.length !== commitIds.length) {
      throw AppErrors.badRequest('Some commits not found or do not belong to user');
    }

    // Update commits with activity link
    await getDatabase()('commits')
      .whereIn('id', commitIds)
      .update({ linked_code_activity_id: activityId });

    // Recalculate stats
    await this.updateActivityCommitStats(activityId);

    // Return updated activity
    const updated = await this.getActivityWithCommits(userId, activityId);
    return {
      linked_commits: commitIds.length,
      updated_stats: updated.stats,
    };
  }

  /**
   * Unlink commits from activity
   */
  static async unlinkCommits(
    userId: number,
    activityId: number,
    commitIds: number[]
  ): Promise<any> {
    const activity = await CodeActivityModel.findByUserAndId(userId, activityId);
    if (!activity) {
      throw AppErrors.notFound('Activity not found');
    }

    // Update commits to remove activity link
    await getDatabase()('commits')
      .whereIn('id', commitIds)
      .where({ linked_code_activity_id: activityId })
      .update({ linked_code_activity_id: null });

    // Recalculate stats
    await this.updateActivityCommitStats(activityId);

    // Return updated activity
    const updated = await this.getActivityWithCommits(userId, activityId);
    return {
      unlinked_commits: commitIds.length,
      updated_stats: updated.stats,
    };
  }

  /**
   * Recalculate denormalized commit stats for activity
   */
  private static async updateActivityCommitStats(activityId: number): Promise<void> {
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

    if (stats) {
      await CodeActivityModel.updateWithStats(activityId, {
        linked_commits_count: stats.total_commits || 0,
        total_files_changed: stats.total_files_changed || 0,
        total_additions: stats.total_additions || 0,
        total_deletions: stats.total_deletions || 0,
      });
    }
  }
```

- [ ] **Step 2: Run TypeScript check**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i "error" | head -5`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/services/CodeActivityService.ts
git commit -m "feat: extend CodeActivityService with commit linking and stats"
```

---

## Chunk 3: Routes Extension

### Task 3: Extend CodeActivity Routes

**Files:**
- Modify: `backend/src/routes/codeActivities.ts`

- [ ] **Step 1: Update GET /api/activities/:id route**

In the existing GET /:id route handler, modify to include commits:

```typescript
// Existing code for GET /:id
router.get(
  '/:id',
  requireAuth,
  validateRequest(codeActivityIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Use new method that includes commits
    const activity = await CodeActivityService.getActivityWithCommits(userId, id);

    if (!activity) {
      throw AppErrors.notFound('Code activity not found');
    }

    const response: ApiResponse<any> = {
      success: true,
      data: activity,
      error: null,
    };

    res.status(200).json(response);
  })
);
```

- [ ] **Step 2: Add link-commits endpoint**

Add this new route handler to `backend/src/routes/codeActivities.ts`:

```typescript
/**
 * POST /api/activities/:id/link-commits
 * Link or unlink commits to/from activity
 */
router.post(
  '/:id/link-commits',
  requireAuth,
  validateRequest(codeActivityIdParamSchema, 'params'),
  validateRequest(z.object({
    commit_ids: z.array(z.number().positive()),
    unlink: z.boolean().default(false),
  })),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);
    const { commit_ids, unlink } = req.body;

    let result;
    if (unlink) {
      result = await CodeActivityService.unlinkCommits(userId, id, commit_ids);
    } else {
      result = await CodeActivityService.linkCommits(userId, id, commit_ids);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);
```

- [ ] **Step 3: Run tests**

Run: `cd backend && npm test -- tests/integration/codeActivities.test.ts 2>&1 | grep -E "(PASS|passed)" | tail -3`
Expected: Tests PASS

- [ ] **Step 4: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/routes/codeActivities.ts
git commit -m "feat: extend code activity routes with commit linking endpoints"
```

---

## Chunk 4: Verification

### Task 4: Verify Full Integration

**Files:**
- Verify app.ts has all routes registered
- Run full test suite

- [ ] **Step 1: Verify app.ts has all routes**

Check `backend/src/app.ts` includes:

```typescript
import repositoryRoutes from './routes/repositories';
import commitRoutes from './routes/commits';
import codeActivityRoutes from './routes/codeActivities';

// ... in routes section:
app.use('/api/repositories', repositoryRoutes);
app.use('/api', commitRoutes);
app.use('/api/activities', codeActivityRoutes);
```

- [ ] **Step 2: Run full test suite**

Run: `cd backend && npm test 2>&1 | tail -50`
Expected: All tests passing, 250+ total tests

- [ ] **Step 3: Verify build succeeds**

Run: `cd backend && npm run build 2>&1 | grep -i "error" | wc -l`
Expected: 0 errors

- [ ] **Step 4: Final commit**

```bash
cd /home/power/Projects/my_activity
git add -A
git commit -m "feat: complete code activity integration with commit linking and stats"
```

---

## Success Criteria

✅ CodeActivity endpoints return linked commits
✅ Commit stats displayed in activity responses
✅ Manual link/unlink endpoints working
✅ Denormalized stats updated automatically
✅ All integration tests passing (25+ tests)
✅ Full test suite passing (250+ tests)
✅ TypeScript build clean
✅ User-scoped data access enforced

---

## Next Steps

All 3 features complete:
1. ✅ Repository Management
2. ✅ Commit Tracking
3. ✅ Code Activity Integration

Ready for production deployment or phase 3 features.

---

## Implementation Notes

- CodeActivity model extended with denormalized commit stat columns
- Stats automatically updated when commits are linked/unlinked
- Commits display in activity detail view with full metadata
- Manual linking allows override of auto-linking
- All operations user-scoped and authenticated
- Query endpoints support filtering by repository, project, activity, branch, date range
