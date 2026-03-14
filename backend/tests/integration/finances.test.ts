/**
 * Integration tests for Finance API routes
 * Tests all CRUD operations, filtering, and authorization
 */

import request from 'supertest';
import { Express } from 'express';
import { FinanceModel } from '../../src/models/Finance';
import { createApp } from '../../src/app';
import { Finance } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';

// Mock FinanceModel and JWT for integration tests
jest.mock('../../src/models/Finance');
jest.mock('../../src/utils/jwt');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;

// Helper function to create test finance data
function createTestFinance(overrides: Partial<Finance> = {}): Finance {
  return {
    id: 1,
    user_id: userId,
    amount: '50.00',
    type: 'expense',
    category: 'Food',
    description: 'Test',
    vendor_or_client: null,
    payment_method: 'credit_card',
    is_recurring: false,
    recurring_frequency: null,
    project_id: null,
    tax_category: null,
    receipt_url: null,
    transaction_date: new Date('2026-03-14T12:00:00Z'),
    tags: [],
    notes: null,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

describe('Finance Routes Integration Tests', () => {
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

  describe('POST /api/finances - Create finance entry', () => {
    it('should create expense entry with 201 status', async () => {
      const financeData = {
        amount: '50.00',
        type: 'expense',
        category: 'Food',
        description: 'Lunch at restaurant',
        vendor_or_client: 'Restaurant ABC',
        payment_method: 'credit_card',
        transaction_date: '2026-03-14T12:00:00Z',
        tags: ['lunch', 'work'],
      };

      const createdFinance = createTestFinance({
        id: 1,
        amount: '50.00',
        type: 'expense',
        category: 'Food',
        description: 'Lunch at restaurant',
        vendor_or_client: 'Restaurant ABC',
        tags: ['lunch', 'work'],
      });

      (FinanceModel.create as jest.Mock).mockResolvedValue(createdFinance);

      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', token)
        .send(financeData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('amount', '50.00');
      expect(response.body.data).toHaveProperty('type', 'expense');
      expect(response.body.data).toHaveProperty('user_id', userId);
      expect(response.body.data).toHaveProperty('category', 'Food');
    });

    it('should create income entry', async () => {
      const financeData = {
        amount: '1000.50',
        type: 'income',
        category: 'Freelance',
        description: 'Project payment',
        vendor_or_client: 'Client XYZ',
        transaction_date: '2026-03-14T12:00:00Z',
      };

      const createdFinance = createTestFinance({
        id: 2,
        amount: '1000.50',
        type: 'income',
        category: 'Freelance',
        description: 'Project payment',
        vendor_or_client: 'Client XYZ',
      });

      (FinanceModel.create as jest.Mock).mockResolvedValue(createdFinance);

      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', token)
        .send(financeData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.type).toBe('income');
      expect(response.body.data.amount).toBe('1000.50');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/finances')
        .send({
          amount: '50',
          type: 'expense',
          category: 'Food',
          transaction_date: '2026-03-14T12:00:00Z',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', token)
        .send({
          // Missing required fields
          description: 'Test',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should validate amount format', async () => {
      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', token)
        .send({
          amount: 'invalid',
          type: 'expense',
          category: 'Food',
          transaction_date: '2026-03-14T12:00:00Z',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should validate type is expense or income', async () => {
      const response = await request(app)
        .post('/api/finances')
        .set('Authorization', token)
        .send({
          amount: '50',
          type: 'invalid',
          category: 'Food',
          transaction_date: '2026-03-14T12:00:00Z',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/finances - List finances', () => {
    it('should list all finances for user', async () => {
      const finances = [
        createTestFinance({
          id: 1,
          amount: '50.00',
          type: 'expense',
          category: 'Food',
          description: 'Lunch',
          vendor_or_client: 'Restaurant',
        }),
        createTestFinance({
          id: 2,
          amount: '100.00',
          type: 'expense',
          category: 'Transportation',
          description: 'Gas',
        }),
      ];

      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue(finances);

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ limit: 50, offset: 0 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(2);
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/finances');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should support type filter (expense)', async () => {
      const finances: Finance[] = [
        createTestFinance({
          type: 'expense',
          category: 'Food',
        }),
      ];

      (FinanceModel.findByUserAndType as jest.Mock).mockResolvedValue(finances);

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ type: 'expense' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      // Convert Date objects to ISO strings for comparison (as JSON does)
      const expectedData = finances.map(f => ({
        ...f,
        transaction_date: f.transaction_date.toISOString(),
        created_at: typeof f.created_at === 'string' ? f.created_at : f.created_at.toISOString(),
        updated_at: typeof f.updated_at === 'string' ? f.updated_at : f.updated_at.toISOString(),
      }));
      expect(response.body.data).toEqual(expectedData);
      expect(FinanceModel.findByUserAndType).toHaveBeenCalledWith(
        userId,
        'expense',
        expect.any(Number),
        expect.any(Number)
      );
    });

    it('should support type filter (income)', async () => {
      const finances: Finance[] = [
        createTestFinance({
          id: 3,
          amount: '1000.00',
          type: 'income',
          category: 'Freelance',
          description: 'Project payment',
          vendor_or_client: 'Client',
        }),
      ];

      (FinanceModel.findByUserAndType as jest.Mock).mockResolvedValue(finances);

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ type: 'income' });

      expect(response.status).toBe(200);
      expect(response.body.data[0].type).toBe('income');
    });

    it('should support category filter', async () => {
      const finances: Finance[] = [
        createTestFinance({
          category: 'Transportation',
          description: 'Gas',
        }),
      ];

      (FinanceModel.findByUserAndCategory as jest.Mock).mockResolvedValue(
        finances
      );

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ category: 'Transportation' });

      expect(response.status).toBe(200);
      // Convert Date objects to ISO strings for comparison (as JSON does)
      const expectedData = finances.map(f => ({
        ...f,
        transaction_date: f.transaction_date.toISOString(),
        created_at: typeof f.created_at === 'string' ? f.created_at : f.created_at.toISOString(),
        updated_at: typeof f.updated_at === 'string' ? f.updated_at : f.updated_at.toISOString(),
      }));
      expect(response.body.data).toEqual(expectedData);
      expect(FinanceModel.findByUserAndCategory).toHaveBeenCalled();
    });

    it('should support date range filter', async () => {
      const finances: Finance[] = [];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({
          startDate: '2026-03-01T00:00:00Z',
          endDate: '2026-03-31T23:59:59Z',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(FinanceModel.findByUserAndDateRange).toHaveBeenCalled();
    });

    it('should support pagination with limit and offset', async () => {
      const finances: Finance[] = [];

      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue(finances);

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ limit: 10, offset: 20 });

      expect(response.status).toBe(200);
      expect(FinanceModel.findByUserId).toHaveBeenCalledWith(userId, 10, 20);
    });

    it('should support combined type and category filter', async () => {
      const finances: Finance[] = [];

      (FinanceModel.findByUserTypeAndCategory as jest.Mock).mockResolvedValue(
        finances
      );

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ type: 'expense', category: 'Food' });

      expect(response.status).toBe(200);
      expect(FinanceModel.findByUserTypeAndCategory).toHaveBeenCalled();
    });
  });

  describe('GET /api/finances/:id - Get single finance', () => {
    it('should return single finance by ID', async () => {
      const finance = createTestFinance({
        id: 1,
        amount: '50.00',
        type: 'expense',
        category: 'Food',
        description: 'Lunch',
        vendor_or_client: 'Restaurant ABC',
      });

      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(finance);

      const response = await request(app)
        .get('/api/finances/1')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', 1);
      expect(response.body.data).toHaveProperty('user_id', userId);
      expect(response.body.data).toHaveProperty('amount', '50.00');
    });

    it('should return 404 for non-existent finance', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .get('/api/finances/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/finances/1');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should prevent cross-user access', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .get('/api/finances/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      // Verify that the query was scoped to the current user
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 999);
    });
  });

  describe('PUT /api/finances/:id - Update finance', () => {
    it('should update finance entry', async () => {
      const updateData = {
        description: 'Updated lunch',
        category: 'Groceries',
      };

      const updatedFinance = createTestFinance({
        id: 1,
        category: 'Groceries',
        description: 'Updated lunch',
      });

      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(
        updatedFinance
      );
      (FinanceModel.update as jest.Mock).mockResolvedValue(updatedFinance);

      const response = await request(app)
        .put('/api/finances/1')
        .set('Authorization', token)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('description', 'Updated lunch');
      expect(response.body.data).toHaveProperty('category', 'Groceries');
    });

    it('should update amount field', async () => {
      const updateData = {
        amount: '75.50',
      };

      const updatedFinance = createTestFinance({
        id: 1,
        amount: '75.50',
      });

      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(
        updatedFinance
      );
      (FinanceModel.update as jest.Mock).mockResolvedValue(updatedFinance);

      const response = await request(app)
        .put('/api/finances/1')
        .set('Authorization', token)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.data.amount).toBe('75.50');
    });

    it('should return 404 for non-existent finance', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .put('/api/finances/999')
        .set('Authorization', token)
        .send({ category: 'New' });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .put('/api/finances/1')
        .send({ category: 'New' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should prevent changing user_id', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .put('/api/finances/1')
        .set('Authorization', token)
        .send({ user_id: 9999 });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should prevent cross-user access', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .put('/api/finances/999')
        .set('Authorization', token)
        .send({ description: 'Hacked' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/finances/:id - Delete finance', () => {
    it('should delete finance entry with 204 status', async () => {
      const finance = createTestFinance({
        id: 1,
      });

      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(finance);
      (FinanceModel.delete as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .delete('/api/finances/1')
        .set('Authorization', token);

      expect(response.status).toBe(204);
    });

    it('should return 404 for non-existent finance', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/api/finances/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app).delete('/api/finances/1');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should prevent cross-user deletion', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/api/finances/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      // Verify the delete was scoped to the current user
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 999);
    });
  });

  describe('GET /api/finances/summary/daily - Daily summary', () => {
    it('should return daily summary with income and expense totals', async () => {
      const finances = [
        createTestFinance({
          id: 1,
          amount: '50.00',
          type: 'expense',
          category: 'Food',
        }),
        createTestFinance({
          id: 2,
          amount: '30.00',
          type: 'expense',
          category: 'Food',
          description: 'Coffee',
        }),
        createTestFinance({
          id: 3,
          amount: '100.00',
          type: 'expense',
          category: 'Transportation',
          description: 'Gas',
        }),
        createTestFinance({
          id: 4,
          amount: '500.00',
          type: 'income',
          category: 'Freelance',
          description: 'Project payment',
          vendor_or_client: 'Client',
        }),
      ];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const response = await request(app)
        .get('/api/finances/summary/daily')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalIncome');
      expect(response.body.data).toHaveProperty('totalExpense');
      expect(response.body.data).toHaveProperty('byCategory');
      expect(response.body.data.totalIncome).toBeGreaterThan(0);
      expect(response.body.data.totalExpense).toBeGreaterThan(0);
    });

    it('should group expenses by category', async () => {
      const finances = [
        createTestFinance({
          id: 1,
          amount: '50.00',
          type: 'expense',
          category: 'Food',
        }),
        createTestFinance({
          id: 2,
          amount: '30.00',
          type: 'expense',
          category: 'Food',
          description: 'Coffee',
        }),
      ];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const response = await request(app)
        .get('/api/finances/summary/daily')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data.byCategory).toHaveProperty('Food');
    });

    it('should accept date parameter', async () => {
      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        []
      );

      const response = await request(app)
        .get('/api/finances/summary/daily')
        .set('Authorization', token)
        .query({ date: '2026-03-14T00:00:00Z' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(FinanceModel.findByUserAndDateRange).toHaveBeenCalled();
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/finances/summary/daily');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle empty results', async () => {
      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        []
      );

      const response = await request(app)
        .get('/api/finances/summary/daily')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data.totalIncome).toBe(0);
      expect(response.body.data.totalExpense).toBe(0);
      expect(Object.keys(response.body.data.byCategory).length).toBe(0);
    });
  });

  describe('Authorization - User isolation', () => {
    it('should not allow access to another user\'s finances', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .get('/api/finances/999')
        .set('Authorization', token);

      expect(response.status).toBe(404);
      // Verify the query was scoped to the current user
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 999);
    });

    it('should list only current user\'s finances', async () => {
      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token);

      expect(response.status).toBe(200);
      // Verify findByUserId was called with the authenticated user ID
      expect(FinanceModel.findByUserId).toHaveBeenCalledWith(userId, 50, 0);
    });

    it('should not allow updating another user\'s finance', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .put('/api/finances/999')
        .set('Authorization', token)
        .send({ category: 'Hacked' });

      expect(response.status).toBe(404);
      // Verify the update was scoped to the current user
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 999);
    });
  });

  describe('Error handling', () => {
    it('should handle invalid ID parameter', async () => {
      const response = await request(app)
        .get('/api/finances/invalid-id')
        .set('Authorization', token);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should validate date format in query parameters', async () => {
      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ startDate: 'invalid-date' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid query parameters gracefully', async () => {
      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/finances')
        .set('Authorization', token)
        .query({ limit: -1 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});
