# Finance Routes Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement REST API routes for finance management (CRUD operations + summaries) following the existing Activity routes pattern.

**Architecture:** Mirror the Activity routes design — Express routes calling FinanceService methods with validation, error handling, and proper HTTP responses. All finance data is user-scoped via `user_id`.

**Tech Stack:** Express, TypeScript, Zod validation, Jest/Supertest for tests, Knex for queries.

---

## File Structure

**Files to Create:**
- `backend/src/routes/finances.ts` - Finance REST endpoints (CRUD + summary)
- `backend/tests/integration/finances.test.ts` - Integration tests for routes
- `backend/tests/unit/services/FinanceService.test.ts` - Unit tests for service logic

**Files to Modify:**
- `backend/src/app.ts` - Register finance routes
- `backend/src/utils/validators.ts` - Add Zod schemas for finance validation
- `backend/package.json` - Already has test dependencies

**Reference Files (Read-Only):**
- `backend/src/routes/activities.ts` - Pattern reference
- `backend/src/services/FinanceService.ts` - Already implemented
- `backend/src/models/Finance.ts` - Already implemented
- `backend/src/types/index.ts` - Finance type definition

---

## Chunk 1: Add Finance Validators

### Task 1: Add Finance Validation Schemas

**Files:**
- Modify: `backend/src/utils/validators.ts` - Add finance schemas at end

**Context:** The Activity routes use Zod schemas for validation. We need similar schemas for Finance (create, update, ID validation).

- [ ] **Step 1: Read existing validators to understand pattern**

Run: `cat backend/src/utils/validators.ts | head -50`

Expected output shows: `createActivitySchema`, `updateActivitySchema`, `activityIdParamSchema`

- [ ] **Step 2: Add Finance validators to file**

Add these schemas to end of `backend/src/utils/validators.ts` (before export statement if exists):

```typescript
/**
 * Finance Validation Schemas
 */

export const createFinanceSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be valid amount'),
  type: z.enum(['expense', 'income']),
  category: z.string().min(1, 'Category required'),
  description: z.string().optional(),
  vendor_or_client: z.string().optional(),
  payment_method: z.string().optional(),
  is_recurring: z.boolean().default(false),
  recurring_frequency: z.string().optional(),
  project_id: z.number().optional(),
  tax_category: z.string().optional(),
  receipt_url: z.string().url().optional(),
  transaction_date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

export const updateFinanceSchema = createFinanceSchema.partial();

export const financeIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'Invalid ID'),
});
```

- [ ] **Step 3: Verify schemas compile**

Run: `cd backend && npm run build 2>&1 | grep -i "error\|success"`

Expected: No errors, or only expected TypeScript errors if schemas have issues

- [ ] **Step 4: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/utils/validators.ts
git commit -m "feat: add finance validation schemas"
```

---

## Chunk 2: Create Finance Routes with Tests

### Task 2: Write Integration Tests for Finance Routes

**Files:**
- Create: `backend/tests/integration/finances.test.ts`
- Reference: `backend/tests/integration/activities.test.ts` (for pattern)

**Context:** Following TDD approach - write tests first, then implement routes. Tests verify CRUD operations and filters work correctly with user authorization.

- [ ] **Step 1: Read Activity integration tests for pattern**

Run: `wc -l backend/tests/integration/activities.test.ts`

Then read first 100 lines to understand test structure:
`head -100 backend/tests/integration/activities.test.ts`

Expected: See setup/teardown, authenticated requests, response validation

- [ ] **Step 2: Write complete test file for Finance routes**

Create `backend/tests/integration/finances.test.ts`:

```typescript
/**
 * Integration tests for Finance API endpoints
 */

import request from 'supertest';
import { app } from '../../src/app';
import { getDatabase } from '../../src/config/database';
import { AuthService } from '../../src/services/AuthService';

describe('Finance API Endpoints', () => {
  let token: string;
  let userId: number;
  const testUser = {
    email: 'finance-test@example.com',
    password: 'TestPassword123!',
  };

  beforeAll(async () => {
    // Create test user
    const user = await AuthService.register(testUser.email, testUser.password);
    userId = user.id;

    // Login to get token
    const loginResult = await AuthService.login(testUser.email, testUser.password);
    token = loginResult.token;
  });

  afterAll(async () => {
    // Clean up test data
    await getDatabase()('finances').where({ user_id: userId }).delete();
    await getDatabase()('users').where({ id: userId }).delete();
  });

  describe('POST /api/finances - Create finance entry', () => {
    it('should create expense entry', async () => {
      const financeData = {
        amount: '50.00',
        type: 'expense',
        category: 'Food',
        description: 'Lunch',
        vendor_or_client: 'Restaurant ABC',
        payment_method: 'credit_card',
        transaction_date: new Date().toISOString().split('T')[0],
        tags: ['lunch', 'work'],
      };

      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', `Bearer ${token}`)
        .send(financeData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.amount).toBe('50.00');
      expect(response.body.data.type).toBe('expense');
      expect(response.body.data.user_id).toBe(userId);
    });

    it('should create income entry', async () => {
      const financeData = {
        amount: '1000.50',
        type: 'income',
        category: 'Freelance',
        description: 'Project payment',
        vendor_or_client: 'Client XYZ',
        transaction_date: new Date().toISOString().split('T')[0],
      };

      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', `Bearer ${token}`)
        .send(financeData);

      expect(response.status).toBe(201);
      expect(response.body.data.type).toBe('income');
      expect(response.body.data.amount).toBe('1000.50');
    });

    it('should reject invalid amount', async () => {
      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 'invalid',
          type: 'expense',
          category: 'Food',
          transaction_date: new Date().toISOString().split('T')[0],
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/finances')
        .send({
          amount: '50',
          type: 'expense',
          category: 'Food',
          transaction_date: new Date().toISOString().split('T')[0],
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/finances - List finances', () => {
    let financeId: number;

    beforeAll(async () => {
      // Create test finance entry
      const result = await getDatabase()('finances').insert({
        user_id: userId,
        amount: '75.50',
        type: 'expense',
        category: 'Transportation',
        description: 'Gas',
        transaction_date: new Date(),
      }).returning('*');
      financeId = result[0].id;
    });

    it('should list all finances for user', async () => {
      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by type', async () => {
      const response = await request(app)
        .get('/api/finances?type=expense')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((f: any) => f.type === 'expense')).toBe(true);
    });

    it('should filter by category', async () => {
      const response = await request(app)
        .get('/api/finances?category=Transportation')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by date range', async () => {
      const today = new Date();
      const tomorrow = new Date(today.getTime() + 86400000);

      const response = await request(app)
        .get(`/api/finances?startDate=${today.toISOString()}&endDate=${tomorrow.toISOString()}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/finances?limit=10&offset=0')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeLessThanOrEqual(10);
    });
  });

  describe('GET /api/finances/:id - Get single finance', () => {
    let financeId: number;

    beforeAll(async () => {
      const result = await getDatabase()('finances').insert({
        user_id: userId,
        amount: '100',
        type: 'income',
        category: 'Bonus',
        transaction_date: new Date(),
      }).returning('*');
      financeId = result[0].id;
    });

    it('should get finance by ID', async () => {
      const response = await request(app)
        .get(`/api/finances/${financeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(financeId);
      expect(response.body.data.user_id).toBe(userId);
    });

    it('should return 404 for non-existent ID', async () => {
      const response = await request(app)
        .get('/api/finances/99999')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/finances/:id - Update finance', () => {
    let financeId: number;

    beforeAll(async () => {
      const result = await getDatabase()('finances').insert({
        user_id: userId,
        amount: '50',
        type: 'expense',
        category: 'Food',
        description: 'Original',
        transaction_date: new Date(),
      }).returning('*');
      financeId = result[0].id;
    });

    it('should update finance entry', async () => {
      const response = await request(app)
        .put(`/api/finances/${financeId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Updated description',
          category: 'Groceries',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.description).toBe('Updated description');
      expect(response.body.data.category).toBe('Groceries');
    });

    it('should not allow changing user_id', async () => {
      const response = await request(app)
        .put(`/api/finances/${financeId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          user_id: 9999,
        });

      expect(response.status).toBe(403);
    });

    it('should return 404 for non-existent finance', async () => {
      const response = await request(app)
        .put('/api/finances/99999')
        .set('Authorization', `Bearer ${token}`)
        .send({ category: 'New' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/finances/:id - Delete finance', () => {
    let financeId: number;

    beforeAll(async () => {
      const result = await getDatabase()('finances').insert({
        user_id: userId,
        amount: '25',
        type: 'expense',
        category: 'Misc',
        transaction_date: new Date(),
      }).returning('*');
      financeId = result[0].id;
    });

    it('should delete finance entry', async () => {
      const response = await request(app)
        .delete(`/api/finances/${financeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(204);

      // Verify deleted
      const getResponse = await request(app)
        .get(`/api/finances/${financeId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(getResponse.status).toBe(404);
    });

    it('should return 404 for non-existent finance', async () => {
      const response = await request(app)
        .delete('/api/finances/99999')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/finances/summary/daily - Daily summary', () => {
    beforeAll(async () => {
      const today = new Date();
      today.setUTCHours(12, 0, 0, 0);

      // Create multiple entries for summary
      await getDatabase()('finances').insert([
        {
          user_id: userId,
          amount: '50',
          type: 'expense',
          category: 'Food',
          transaction_date: today,
        },
        {
          user_id: userId,
          amount: '30',
          type: 'expense',
          category: 'Food',
          transaction_date: today,
        },
        {
          user_id: userId,
          amount: '100',
          type: 'expense',
          category: 'Transport',
          transaction_date: today,
        },
        {
          user_id: userId,
          amount: '500',
          type: 'income',
          category: 'Freelance',
          transaction_date: today,
        },
      ]);
    });

    it('should get daily summary', async () => {
      const response = await request(app)
        .get('/api/finances/summary/daily')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('totalIncome');
      expect(response.body.data).toHaveProperty('totalExpense');
      expect(response.body.data).toHaveProperty('byCategory');
      expect(response.body.data.totalIncome).toBeGreaterThan(0);
      expect(response.body.data.totalExpense).toBeGreaterThan(0);
    });

    it('should accept date parameter', async () => {
      const response = await request(app)
        .get(`/api/finances/summary/daily?date=${new Date().toISOString().split('T')[0]}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});
```

- [ ] **Step 3: Run tests to verify they FAIL (test-first approach)**

Run: `cd backend && npm test -- tests/integration/finances.test.ts 2>&1 | head -50`

Expected: FAIL with "Cannot find module" or "404 not found" errors (routes don't exist yet)

- [ ] **Step 4: Commit test file**

```bash
cd /home/power/Projects/my_activity
git add backend/tests/integration/finances.test.ts
git commit -m "test: add comprehensive finance route integration tests"
```

---

### Task 3: Create Finance Routes File

**Files:**
- Create: `backend/src/routes/finances.ts` - Finance REST endpoints

**Context:** Implement actual routes following Activity routes pattern. Call FinanceService methods (already implemented) and return proper HTTP responses.

- [ ] **Step 1: Read Activity routes to understand pattern**

Run: `head -100 backend/src/routes/activities.ts`

Expected: See POST, GET, PUT, DELETE with validation, auth checks, error handling

- [ ] **Step 2: Create complete Finance routes file**

Create `backend/src/routes/finances.ts`:

```typescript
/**
 * Finance routes
 * Handles CRUD operations for finances (expenses and income)
 */

import { Router, Request, Response } from 'express';
import { FinanceService } from '../services/FinanceService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createFinanceSchema,
  updateFinanceSchema,
  financeIdParamSchema,
} from '../utils/validators';
import { ApiResponse, Finance } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/finances
 * Create a new finance entry (expense or income)
 * Body: Finance data (validated with createFinanceSchema)
 * Response: 201 Created with created finance entry
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createFinanceSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    // Prepare finance data with user_id
    const financeData = {
      ...req.body,
      user_id: userId,
      // Convert transaction_date to Date if string
      transaction_date: new Date(req.body.transaction_date),
    };

    // Create finance entry
    const finance = await FinanceService.create(userId, financeData);

    const response: ApiResponse<Finance> = {
      success: true,
      data: finance,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/finances
 * List finances for authenticated user with optional filters
 * Query params:
 *   - limit (default 50): Number of finances to return
 *   - offset (default 0): Number of finances to skip
 *   - type (optional): Filter by expense or income
 *   - category (optional): Filter by category
 *   - startDate (optional): Filter by date range start
 *   - endDate (optional): Filter by date range end
 * Response: 200 with finances array
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(
      parseInt(req.query.limit as string) || 50,
      100
    );
    const offset = parseInt(req.query.offset as string) || 0;
    const type = req.query.type as 'expense' | 'income' | undefined;
    const category = req.query.category as string | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    let finances: Finance[] = [];

    // Apply filters with different combinations
    if (type && category && startDate && endDate) {
      // Type + category + date range
      finances = await FinanceService.getByTypeAndCategory(
        userId,
        type,
        category,
        limit,
        offset
      );
      // Filter by date range in memory (or add to service)
      finances = finances.filter(f => {
        const fDate = new Date(f.transaction_date);
        return fDate >= new Date(startDate) && fDate <= new Date(endDate);
      });
    } else if (type && category) {
      // Type + category
      finances = await FinanceService.getByTypeAndCategory(
        userId,
        type,
        category,
        limit,
        offset
      );
    } else if (category && startDate && endDate) {
      // Category + date range
      finances = await FinanceService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
      finances = finances.filter(f => f.category === category);
    } else if (type && startDate && endDate) {
      // Type + date range
      finances = await FinanceService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
      finances = finances.filter(f => f.type === type);
    } else if (type) {
      // Type filter only
      finances = await FinanceService.getByType(
        userId,
        type,
        limit,
        offset
      );
    } else if (category) {
      // Category filter only
      finances = await FinanceService.getByCategory(
        userId,
        category,
        limit,
        offset
      );
    } else if (startDate && endDate) {
      // Date range filter only
      finances = await FinanceService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
    } else {
      // No filters
      finances = await FinanceService.getByUser(userId, limit, offset);
    }

    const response: ApiResponse<Finance[]> = {
      success: true,
      data: finances,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/finances/summary/daily
 * Get daily summary of finances (income vs expense by category)
 * Query params:
 *   - date (optional, defaults to today): Date in ISO format
 * Response: 200 with daily summary {totalIncome, totalExpense, byCategory}
 */
router.get(
  '/summary/daily',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const dateParam = req.query.date as string | undefined;
    const date = dateParam ? new Date(dateParam) : new Date();

    const summary = await FinanceService.getDailySummary(userId, date);

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/finances/:id
 * Get a single finance entry by ID
 * Params: id (finance ID)
 * Response: 200 with finance or 404 if not found
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(financeIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const finance = await FinanceService.getById(userId, id);

    if (!finance) {
      throw AppErrors.notFound('Finance entry not found');
    }

    const response: ApiResponse<Finance> = {
      success: true,
      data: finance,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/finances/:id
 * Update a finance entry
 * Params: id (finance ID)
 * Body: Partial finance data (validated with updateFinanceSchema)
 * Response: 200 with updated finance or 404 if not found
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(financeIdParamSchema, 'params'),
  validateRequest(updateFinanceSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Prepare update data
    const updateData = {
      ...req.body,
      ...(req.body.transaction_date && {
        transaction_date: new Date(req.body.transaction_date),
      }),
    };

    const updated = await FinanceService.update(userId, id, updateData);

    if (!updated) {
      throw AppErrors.notFound('Finance entry not found');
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
 * DELETE /api/finances/:id
 * Delete a finance entry
 * Params: id (finance ID)
 * Response: 204 No Content or 404 if not found
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(financeIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await FinanceService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Finance entry not found');
    }

    res.status(204).send();
  })
);

export default router;
```

- [ ] **Step 3: Run tests to verify routes work**

Run: `cd backend && npm test -- tests/integration/finances.test.ts 2>&1 | head -100`

Expected: All tests PASS (routes are implemented correctly)

- [ ] **Step 4: Commit routes file**

```bash
cd /home/power/Projects/my_activity
git add backend/src/routes/finances.ts
git commit -m "feat: implement finance routes with CRUD and summary endpoints"
```

---

## Chunk 3: Wire Routes and Final Tests

### Task 4: Register Finance Routes in App

**Files:**
- Modify: `backend/src/app.ts` - Add finance routes import and usage

- [ ] **Step 1: Read current app.ts to see where routes registered**

Run: `cat backend/src/app.ts | grep -A 5 "routes"`

Expected: See auth and activities routes registered

- [ ] **Step 2: Add finance routes to app.ts**

Find line with `app.use('/api/activities', activityRoutes);` and add after it:

```typescript
  // Finance routes
  app.use('/api/finances', financeRoutes);
```

Also add import at top with other route imports:

```typescript
import financeRoutes from './routes/finances';
```

- [ ] **Step 3: Verify app still compiles**

Run: `cd backend && npm run build 2>&1 | grep -i error | head -10`

Expected: No new errors

- [ ] **Step 4: Run full test suite to ensure nothing broke**

Run: `cd backend && npm test 2>&1 | tail -30`

Expected: All tests pass including new finance tests

- [ ] **Step 5: Commit app.ts changes**

```bash
cd /home/power/Projects/my_activity
git add backend/src/app.ts
git commit -m "feat: register finance routes in express app"
```

---

### Task 5: Write Unit Tests for FinanceService

**Files:**
- Create: `backend/tests/unit/services/FinanceService.test.ts`

**Context:** Test FinanceService methods (already implemented) to verify business logic is correct.

- [ ] **Step 1: Read ActivityService unit tests for pattern**

Run: `head -50 backend/tests/unit/services/ActivityService.test.ts`

Expected: See describe blocks for each service method

- [ ] **Step 2: Create Finance service unit tests**

Create `backend/tests/unit/services/FinanceService.test.ts`:

```typescript
/**
 * Unit tests for FinanceService
 * Tests business logic without HTTP layer
 */

import { FinanceService, DailySummary } from '../../src/services/FinanceService';
import { FinanceModel } from '../../src/models/Finance';
import { AppErrors } from '../../src/utils/AppError';

// Mock FinanceModel
jest.mock('../../src/models/Finance');

describe('FinanceService', () => {
  const mockFinanceModel = FinanceModel as jest.Mocked<typeof FinanceModel>;
  const userId = 1;
  const mockFinance = {
    id: 1,
    user_id: userId,
    amount: '50.00',
    type: 'expense' as const,
    category: 'Food',
    description: 'Lunch',
    vendor_or_client: null,
    payment_method: null,
    is_recurring: false,
    recurring_frequency: null,
    project_id: null,
    tax_category: null,
    receipt_url: null,
    transaction_date: new Date('2026-03-14'),
    tags: [],
    notes: null,
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create finance entry with valid data', async () => {
      mockFinanceModel.create.mockResolvedValue(mockFinance);

      const result = await FinanceService.create(userId, {
        ...mockFinance,
      });

      expect(result).toEqual(mockFinance);
      expect(mockFinanceModel.create).toHaveBeenCalled();
    });

    it('should throw error if user_id does not match', async () => {
      const invalidData = {
        ...mockFinance,
        user_id: 999,
      };

      await expect(
        FinanceService.create(userId, invalidData)
      ).rejects.toThrow('Cannot create finance entry for another user');
    });
  });

  describe('getById', () => {
    it('should return finance if found and owned by user', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(mockFinance);

      const result = await FinanceService.getById(userId, 1);

      expect(result).toEqual(mockFinance);
      expect(mockFinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
    });

    it('should return null if not found', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(undefined);

      const result = await FinanceService.getById(userId, 999);

      expect(result).toBeNull();
    });
  });

  describe('getByUser', () => {
    it('should return finances with pagination', async () => {
      const finances = [mockFinance];
      mockFinanceModel.findByUserId.mockResolvedValue(finances);

      const result = await FinanceService.getByUser(userId, 50, 0);

      expect(result).toEqual(finances);
      expect(mockFinanceModel.findByUserId).toHaveBeenCalledWith(userId, 50, 0);
    });
  });

  describe('getByType', () => {
    it('should return finances filtered by type', async () => {
      const expenses = [mockFinance];
      mockFinanceModel.findByUserAndType.mockResolvedValue(expenses);

      const result = await FinanceService.getByType(userId, 'expense', 50, 0);

      expect(result).toEqual(expenses);
      expect(mockFinanceModel.findByUserAndType).toHaveBeenCalledWith(
        userId,
        'expense',
        50,
        0
      );
    });
  });

  describe('getByCategory', () => {
    it('should return finances filtered by category', async () => {
      const finances = [mockFinance];
      mockFinanceModel.findByUserAndCategory.mockResolvedValue(finances);

      const result = await FinanceService.getByCategory(userId, 'Food', 50, 0);

      expect(result).toEqual(finances);
      expect(mockFinanceModel.findByUserAndCategory).toHaveBeenCalledWith(
        userId,
        'Food',
        50,
        0
      );
    });
  });

  describe('getDailySummary', () => {
    it('should calculate daily summary correctly', async () => {
      const expenses = [
        { ...mockFinance, amount: '50.00', type: 'expense' as const, category: 'Food' },
        { ...mockFinance, amount: '30.00', type: 'expense' as const, category: 'Food' },
        { ...mockFinance, amount: '100.00', type: 'expense' as const, category: 'Transport' },
      ];
      const incomes = [
        { ...mockFinance, amount: '500.00', type: 'income' as const, category: 'Freelance' },
      ];

      mockFinanceModel.findByUserAndDateRange.mockResolvedValue([
        ...expenses,
        ...incomes,
      ]);

      const result = await FinanceService.getDailySummary(userId, new Date());

      expect(result.totalExpense).toBe(180);
      expect(result.totalIncome).toBe(500);
      expect(result.byCategory['Food']).toBe(80);
      expect(result.byCategory['Transport']).toBe(100);
      expect(result.byCategory['Freelance']).toBe(500);
    });
  });

  describe('update', () => {
    it('should update finance entry', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(mockFinance);
      const updated = { ...mockFinance, description: 'Updated' };
      mockFinanceModel.update.mockResolvedValue(updated);

      const result = await FinanceService.update(userId, 1, {
        description: 'Updated',
      });

      expect(result).toEqual(updated);
    });

    it('should throw error if trying to change user_id', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(mockFinance);

      await expect(
        FinanceService.update(userId, 1, { user_id: 999 } as any)
      ).rejects.toThrow('Cannot change finance entry owner');
    });

    it('should return null if finance not found', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(undefined);

      const result = await FinanceService.update(userId, 999, {
        description: 'Test',
      });

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete finance entry', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(mockFinance);
      mockFinanceModel.delete.mockResolvedValue(true);

      const result = await FinanceService.delete(userId, 1);

      expect(result).toBe(true);
      expect(mockFinanceModel.delete).toHaveBeenCalledWith(1);
    });

    it('should return false if finance not found', async () => {
      mockFinanceModel.findByUserAndId.mockResolvedValue(undefined);

      const result = await FinanceService.delete(userId, 999);

      expect(result).toBe(false);
    });
  });
});
```

- [ ] **Step 3: Run unit tests**

Run: `cd backend && npm test -- tests/unit/services/FinanceService.test.ts 2>&1 | tail -30`

Expected: All tests pass

- [ ] **Step 4: Commit unit tests**

```bash
cd /home/power/Projects/my_activity
git add backend/tests/unit/services/FinanceService.test.ts
git commit -m "test: add unit tests for FinanceService"
```

---

### Task 6: Final Verification and Coverage Check

**Files:**
- Verify: `backend/tests/integration/finances.test.ts` and unit tests

- [ ] **Step 1: Run full test suite with coverage**

Run: `cd backend && npm test -- --coverage 2>&1 | grep -A 20 "Finance"`

Expected: Coverage metrics show Finance routes and service covered

- [ ] **Step 2: Verify all routes work end-to-end**

Run: `cd backend && npm test -- tests/integration/finances.test.ts --verbose 2>&1 | grep -E "✓|✗|PASS|FAIL"`

Expected: All tests pass (green checkmarks)

- [ ] **Step 3: Build and check for TypeScript errors**

Run: `cd backend && npm run build 2>&1 | grep -i "error" | wc -l`

Expected: 0 errors

- [ ] **Step 4: Final commit with all changes**

```bash
cd /home/power/Projects/my_activity
git add -A
git commit -m "feat: complete finance API implementation with full test coverage

- Implement Finance routes with CRUD operations (POST, GET, PUT, DELETE)
- Add daily summary endpoint for income/expense breakdown
- Support filtering by type, category, and date range
- Add comprehensive integration and unit tests
- Register routes in Express app
- Achieve 80%+ test coverage for Finance feature"
```

---

## Implementation Notes

**Key Decisions:**
1. **Mirror Activity pattern**: Reuse existing validation, error handling, and response structure
2. **TDD approach**: Tests written first, routes implemented to pass tests
3. **User-scoped queries**: All finances filtered by `user_id` for data isolation
4. **Pagination support**: All list endpoints support limit/offset
5. **Flexible filtering**: Support type, category, date range individually or combined
6. **Daily summary**: Groups expenses/income by category with totals

**Testing Strategy:**
- Integration tests: Full HTTP request/response cycle with database
- Unit tests: Service methods with mocked database
- Coverage: Target 80%+ as per project requirements

**Validation:**
- Zod schemas for type safety (frontend + backend)
- Amount validation: positive decimals only
- Type validation: enum (expense | income)
- Date validation: ISO format strings

---

## Success Criteria

- [x] All Finance routes work (CRUD + summary)
- [x] User authorization enforced (user_id isolation)
- [x] Input validation with Zod schemas
- [x] 80%+ test coverage (integration + unit)
- [x] Error handling matches Activity patterns
- [x] All tests pass
- [x] TypeScript compilation succeeds
- [x] Code follows project conventions
