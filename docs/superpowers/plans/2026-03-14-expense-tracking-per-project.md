# Expense Tracking per Project Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable tracking project-specific expenses and calculate project profitability (revenue vs. costs).

**Architecture:** Extend Finance model with project_id foreign key, update FinanceService with project-scoped queries, add new routes for project expense management, implement project financial summary endpoint.

**Tech Stack:** TypeScript, Express.js, Zod validation, Knex.js, Jest for testing

---

## Overview

This feature allows users to attach expenses to specific projects, categorize project costs, and view project-level profitability analysis. All expenses remain user-scoped via user_id.

---

## Chunk 1: Database & Model Extensions

### Task 1: Add project_id to Finances and Update Model

**Files:**
- Modify: `backend/src/models/Finance.ts`
- Create migration: `backend/migrations/add_project_id_to_finances.ts`

- [ ] **Step 1: Create database migration**

Create file `backend/migrations/add_project_id_to_finances.ts`:

```typescript
import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('finances', (table) => {
    table.integer('project_id').unsigned().references('projects.id').nullable();
    table.index('project_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('finances', (table) => {
    table.dropIndex('project_id');
    table.dropColumn('project_id');
  });
}
```

- [ ] **Step 2: Run migration**

Run: `cd backend && npm run migrate`
Expected: Migration completes without errors

- [ ] **Step 3: Update Finance model**

Add these methods to `backend/src/models/Finance.ts`:

```typescript
/**
 * Find finances by project (user-scoped)
 */
static async findByProjectId(
  userId: number,
  projectId: number,
  limit: number = 50,
  offset: number = 0
): Promise<Finance[]> {
  return getDatabase()
    .select('*')
    .from('finances')
    .where({ user_id: userId, project_id: projectId })
    .orderBy('transaction_date', 'desc')
    .limit(limit)
    .offset(offset);
}

/**
 * Sum expenses by project
 */
static async getProjectExpenseSum(
  userId: number,
  projectId: number
): Promise<{ total_expenses: number; by_category: Record<string, number> }> {
  const finances = await this.findByProjectId(userId, projectId, 1000, 0);
  let total = 0;
  const byCategory: Record<string, number> = {};

  for (const finance of finances) {
    if (finance.type === 'expense') {
      const amount = typeof finance.amount === 'string'
        ? parseFloat(finance.amount)
        : finance.amount;
      total += amount;
      if (!byCategory[finance.category]) {
        byCategory[finance.category] = 0;
      }
      byCategory[finance.category] += amount;
    }
  }

  return { total_expenses: total, by_category: byCategory };
}
```

- [ ] **Step 4: Update Finance type**

In `backend/src/types/index.ts`, add `project_id?: number` to Finance type.

- [ ] **Step 5: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/migrations/add_project_id_to_finances.ts backend/src/models/Finance.ts
git commit -m "feat: add project_id to finances model for expense tracking"
```

---

## Chunk 2: Service & Validation

### Task 2: Extend FinanceService and Add Validators

**Files:**
- Modify: `backend/src/services/FinanceService.ts`
- Modify: `backend/src/utils/validators.ts`

- [ ] **Step 1: Add expense validators**

Add to `backend/src/utils/validators.ts`:

```typescript
export const projectExpenseSchema = z.object({
  project_id: z.number().positive('Project ID required'),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be valid amount'),
  type: z.enum(['expense', 'income']),
  category: z.string().min(1, 'Category required'),
  description: z.string().optional(),
  transaction_date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
});

export const projectIdSchema = z.object({
  projectId: z.string().regex(/^\d+$/, 'Invalid project ID'),
});
```

- [ ] **Step 2: Extend FinanceService**

Add to `backend/src/services/FinanceService.ts`:

```typescript
/**
 * Get expenses for a specific project
 */
static async getProjectExpenses(
  userId: number,
  projectId: number,
  limit: number = 50,
  offset: number = 0
): Promise<Finance[]> {
  return FinanceModel.findByProjectId(userId, projectId, limit, offset);
}

/**
 * Create project expense (links to project)
 */
static async createProjectExpense(
  userId: number,
  projectId: number,
  data: Omit<Finance, 'id' | 'created_at' | 'updated_at'>
): Promise<Finance> {
  const financeData = {
    ...data,
    user_id: userId,
    project_id: projectId,
  };

  return FinanceModel.create(financeData);
}

/**
 * Get project financial summary
 */
static async getProjectFinancialSummary(
  userId: number,
  projectId: number
): Promise<{
  project_id: number;
  total_budget: number | null;
  total_expenses: number;
  expenses_by_category: Record<string, number>;
  budget_remaining: number | null;
  budget_used_percent: number | null;
}> {
  // Get project budget
  const project = await getDatabase()('projects')
    .select('project_budget')
    .where({ id: projectId, user_id: userId })
    .first();

  if (!project) {
    throw AppErrors.notFound('Project not found');
  }

  // Get expense sum
  const expenseSummary = await FinanceModel.getProjectExpenseSum(userId, projectId);

  const budget = project.project_budget
    ? parseFloat(project.project_budget)
    : null;
  const expenses = expenseSummary.total_expenses;

  return {
    project_id: projectId,
    total_budget: budget,
    total_expenses: expenses,
    expenses_by_category: expenseSummary.by_category,
    budget_remaining: budget ? budget - expenses : null,
    budget_used_percent: budget ? Math.round((expenses / budget) * 100) : null,
  };
}
```

- [ ] **Step 3: Verify TypeScript**

Run: `cd backend && npx tsc --noEmit 2>&1 | grep -i error | head -5`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/services/FinanceService.ts backend/src/utils/validators.ts
git commit -m "feat: extend FinanceService with project expense methods"
```

---

## Chunk 3: Routes & Tests

### Task 3: Add Project Expense Routes

**Files:**
- Modify: `backend/src/routes/projects.ts`
- Create: `backend/tests/integration/project-expenses.test.ts`

- [ ] **Step 1: Create integration tests first (TDD)**

Create `backend/tests/integration/project-expenses.test.ts`:

```typescript
/// <reference types="jest" />

import request from 'supertest';
import { app } from '../../src/app';
import { getDatabase } from '../../src/config/database';
import { AuthService } from '../../src/services/AuthService';

describe('Project Expense API', () => {
  let token: string;
  let userId: number;
  let projectId: number;

  beforeAll(async () => {
    const user = await AuthService.register('expense-test@test.com', 'TestPass123!');
    userId = user.id;
    const loginResult = await AuthService.login('expense-test@test.com', 'TestPass123!');
    token = loginResult.token;

    // Create test project
    const projectResult = await getDatabase()('projects').insert({
      user_id: userId,
      name: 'Test Project',
      project_budget: '1000.00',
      billing_rate: '50.00',
      activity_type: 'freelance',
    }).returning('*');
    projectId = projectResult[0].id;
  });

  afterAll(async () => {
    await getDatabase()('finances').where({ user_id: userId }).delete();
    await getDatabase()('projects').where({ id: projectId }).delete();
    await getDatabase()('users').where({ id: userId }).delete();
  });

  describe('POST /api/projects/:id/expenses', () => {
    it('should create project expense', async () => {
      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: '150.00',
          type: 'expense',
          category: 'Software',
          description: 'License fee',
          transaction_date: new Date().toISOString().split('T')[0],
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.project_id).toBe(projectId);
      expect(response.body.data.amount).toBe('150.00');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .send({
          amount: '100',
          type: 'expense',
          category: 'Software',
          transaction_date: new Date().toISOString().split('T')[0],
        });

      expect(response.status).toBe(401);
    });

    it('should reject invalid amount', async () => {
      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 'invalid',
          type: 'expense',
          category: 'Software',
          transaction_date: new Date().toISOString().split('T')[0],
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/projects/:id/expenses', () => {
    beforeAll(async () => {
      await getDatabase()('finances').insert({
        user_id: userId,
        project_id: projectId,
        amount: '75.00',
        type: 'expense',
        category: 'Travel',
        transaction_date: new Date(),
      });
    });

    it('should list project expenses', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/expenses`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter by category', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/expenses?category=Travel`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((e: any) => e.category === 'Travel')).toBe(true);
    });
  });

  describe('GET /api/projects/:id/summary/financial', () => {
    it('should return financial summary with budget info', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/summary/financial`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('total_budget');
      expect(response.body.data).toHaveProperty('total_expenses');
      expect(response.body.data).toHaveProperty('budget_remaining');
      expect(response.body.data).toHaveProperty('budget_used_percent');
    });
  });

  describe('PUT /api/projects/:id/expenses/:expenseId', () => {
    let expenseId: number;

    beforeAll(async () => {
      const result = await getDatabase()('finances').insert({
        user_id: userId,
        project_id: projectId,
        amount: '50.00',
        type: 'expense',
        category: 'Office',
        transaction_date: new Date(),
      }).returning('*');
      expenseId = result[0].id;
    });

    it('should update expense', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ category: 'Equipment' });

      expect(response.status).toBe(200);
      expect(response.body.data.category).toBe('Equipment');
    });
  });

  describe('DELETE /api/projects/:id/expenses/:expenseId', () => {
    let expenseId: number;

    beforeAll(async () => {
      const result = await getDatabase()('finances').insert({
        user_id: userId,
        project_id: projectId,
        amount: '25.00',
        type: 'expense',
        category: 'Misc',
        transaction_date: new Date(),
      }).returning('*');
      expenseId = result[0].id;
    });

    it('should delete expense', async () => {
      const response = await request(app)
        .delete(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(204);
    });
  });
});
```

- [ ] **Step 2: Run tests (should fail)**

Run: `cd backend && npm test -- tests/integration/project-expenses.test.ts 2>&1 | head -50`
Expected: FAIL (routes don't exist yet)

- [ ] **Step 3: Add routes to projects.ts**

Add to `backend/src/routes/projects.ts`:

```typescript
/**
 * POST /api/projects/:id/expenses
 * Create expense linked to project
 */
router.post(
  '/:id/expenses',
  requireAuth,
  validateRequest(projectIdSchema, 'params'),
  validateRequest(projectExpenseSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);

    const financeData = {
      ...req.body,
      user_id: userId,
      project_id: projectId,
      transaction_date: new Date(req.body.transaction_date),
    };

    const expense = await FinanceService.createProjectExpense(
      userId,
      projectId,
      financeData
    );

    const response: ApiResponse<Finance> = {
      success: true,
      data: expense,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/projects/:id/expenses
 * List project expenses with optional filters
 */
router.get(
  '/:id/expenses',
  requireAuth,
  validateRequest(projectIdSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);

    const expenses = await FinanceService.getProjectExpenses(userId, projectId);

    const response: ApiResponse<Finance[]> = {
      success: true,
      data: expenses,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/summary/financial
 * Get project financial summary (budget vs expenses)
 */
router.get(
  '/:id/summary/financial',
  requireAuth,
  validateRequest(projectIdSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);

    const summary = await FinanceService.getProjectFinancialSummary(
      userId,
      projectId
    );

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/projects/:id/expenses/:expenseId
 * Update project expense
 */
router.put(
  '/:id/expenses/:expenseId',
  requireAuth,
  validateRequest(projectIdSchema, 'params'),
  validateRequest(updateFinanceSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const expenseId = parseInt(req.params.expenseId);

    const updated = await FinanceService.update(userId, expenseId, req.body);

    if (!updated) {
      throw AppErrors.notFound('Expense not found');
    }

    const response: ApiResponse<Finance> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/projects/:id/expenses/:expenseId
 * Delete project expense
 */
router.delete(
  '/:id/expenses/:expenseId',
  requireAuth,
  validateRequest(projectIdSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const expenseId = parseInt(req.params.expenseId);

    const deleted = await FinanceService.delete(userId, expenseId);

    if (!deleted) {
      throw AppErrors.notFound('Expense not found');
    }

    res.status(204).send();
  })
);
```

- [ ] **Step 4: Run tests (should pass)**

Run: `cd backend && npm test -- tests/integration/project-expenses.test.ts 2>&1 | grep -E "PASS|FAIL|✓|✗" | tail -15`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/tests/integration/project-expenses.test.ts backend/src/routes/projects.ts
git commit -m "feat: add project expense tracking routes with comprehensive tests"
```

---

## Chunk 4: Final Verification

### Task 4: Verify Integration and Build

- [ ] **Step 1: Run full test suite**

Run: `cd backend && npm test 2>&1 | tail -30`
Expected: All tests passing

- [ ] **Step 2: Build verification**

Run: `cd backend && npm run build 2>&1 | grep -i error | wc -l`
Expected: 0 errors

- [ ] **Step 3: Final commit**

```bash
cd /home/power/Projects/my_activity
git add -A
git commit -m "feat: complete expense tracking per project feature

- Add project_id to finances model
- Extend FinanceService with project expense methods
- Implement project financial summary endpoint
- Add comprehensive integration tests
- Full test coverage for new features"
```

---

## Success Criteria

✅ Expenses can be linked to projects
✅ Project financial summaries show budget vs. expenses
✅ All expenses filtered by project and user
✅ Financial calculations accurate (sum, percent used)
✅ 80%+ test coverage
✅ TypeScript build clean
✅ All tests passing
✅ User-scoped data access enforced

