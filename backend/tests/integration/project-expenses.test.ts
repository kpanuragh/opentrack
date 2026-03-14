/// <reference types="jest" />

/**
 * Integration tests for Project Expense API endpoints
 * Tests CRUD operations for expenses linked to projects
 */

import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app';
import { FinanceModel } from '../../src/models/Finance';
import { Finance } from '../../src/types/index';
import * as jwt from '../../src/utils/jwt';
import * as database from '../../src/config/database';

// Mock models and JWT for integration tests
jest.mock('../../src/models/Finance');
jest.mock('../../src/utils/jwt');
jest.mock('../../src/config/database');

let app: Express;
const token = 'Bearer valid.jwt.token';
const userId = 1;
const projectId = 1;

// Helper function to create test finance data
function createTestFinance(overrides: Partial<Finance> = {}): Finance {
  return {
    id: 1,
    user_id: userId,
    amount: '50.00',
    type: 'expense',
    category: 'Software',
    description: 'License fee',
    vendor_or_client: null,
    payment_method: 'credit_card',
    is_recurring: false,
    recurring_frequency: null,
    project_id: projectId,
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

describe('Project Expense API Endpoints', () => {
  const mockFinanceModel = FinanceModel as jest.Mocked<typeof FinanceModel>;
  let mockDb: any;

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

    // Setup mock database for project queries
    mockDb = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            first: jest.fn().mockResolvedValue({ id: projectId, project_budget: 1000 }),
          }),
        }),
      }),
    });
    mockDb.select = jest.fn().mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          first: jest.fn().mockResolvedValue({ id: projectId, project_budget: 1000 }),
        }),
      }),
    });
    (database.getDatabase as jest.Mock).mockReturnValue(mockDb);
  });

  describe('POST /api/projects/:id/expenses - Create project expense', () => {
    it('should create project expense with 201 status', async () => {
      const expenseData = {
        amount: '150.00',
        type: 'expense',
        category: 'Software',
        description: 'License fee',
        transaction_date: '2026-03-14T12:00:00Z',
      };

      const createdExpense = createTestFinance({
        id: 1,
        amount: '150.00',
        category: 'Software',
        description: 'License fee',
      });

      (mockFinanceModel.create as jest.Mock).mockResolvedValue(createdExpense);

      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token)
        .send(expenseData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.amount).toBe('150.00');
      expect(response.body.data.type).toBe('expense');
      expect(response.body.data.category).toBe('Software');
      expect(response.body.data.project_id).toBe(projectId);
    });

    it('should require authentication', async () => {
      const expenseData = {
        amount: '100.00',
        type: 'expense',
        category: 'Software',
        transaction_date: '2026-03-14T12:00:00Z',
      };

      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .send(expenseData);

      expect(response.status).toBe(401);
    });

    it('should reject invalid amount format', async () => {
      const expenseData = {
        amount: 'invalid',
        type: 'expense',
        category: 'Software',
        transaction_date: '2026-03-14T12:00:00Z',
      };

      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token)
        .send(expenseData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should reject invalid transaction date', async () => {
      const expenseData = {
        amount: '100.00',
        type: 'expense',
        category: 'Software',
        transaction_date: 'not-a-date',
      };

      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token)
        .send(expenseData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should reject invalid expense type', async () => {
      const expenseData = {
        amount: '100.00',
        type: 'invalid',
        category: 'Software',
        transaction_date: '2026-03-14T12:00:00Z',
      };

      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token)
        .send(expenseData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should create income entry for project', async () => {
      const incomeData = {
        amount: '5000.00',
        type: 'income',
        category: 'Project Revenue',
        description: 'Client payment',
        transaction_date: '2026-03-14T12:00:00Z',
      };

      const createdIncome = createTestFinance({
        id: 2,
        amount: '5000.00',
        type: 'income',
        category: 'Project Revenue',
        description: 'Client payment',
      });

      (mockFinanceModel.create as jest.Mock).mockResolvedValue(createdIncome);

      const response = await request(app)
        .post(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token)
        .send(incomeData);

      expect(response.status).toBe(201);
      expect(response.body.data.type).toBe('income');
      expect(response.body.data.amount).toBe('5000.00');
    });
  });

  describe('GET /api/projects/:id/expenses - List project expenses', () => {
    it('should list project expenses', async () => {
      const expenses = [
        createTestFinance({ id: 1, category: 'Software', amount: '75.00' }),
        createTestFinance({ id: 2, category: 'Travel', amount: '150.00' }),
        createTestFinance({ id: 3, category: 'Software', amount: '50.00' }),
      ];

      (mockFinanceModel.findByProjectId as jest.Mock).mockResolvedValue(expenses);

      const response = await request(app)
        .get(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data).toHaveLength(3);
    });

    it('should support pagination', async () => {
      const expenses = [
        createTestFinance({ id: 1 }),
      ];

      (mockFinanceModel.findByProjectId as jest.Mock).mockResolvedValue(expenses);

      const response = await request(app)
        .get(`/api/projects/${projectId}/expenses?limit=10&offset=0`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(mockFinanceModel.findByProjectId).toHaveBeenCalledWith(
        userId,
        projectId,
        10,
        0
      );
    });

    it('should return empty array if no expenses', async () => {
      (mockFinanceModel.findByProjectId as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get(`/api/projects/${projectId}/expenses`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/expenses`);

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/projects/:id/summary/financial - Get financial summary', () => {
    it('should return financial summary with budget info', async () => {
      (mockFinanceModel.getProjectExpenseSum as jest.Mock).mockResolvedValue({
        total_expenses: 300,
        by_category: {
          'Software': 150,
          'Travel': 150,
        },
      });

      const response = await request(app)
        .get(`/api/projects/${projectId}/summary/financial`)
        .set('Authorization', token);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('total_budget');
      expect(response.body.data).toHaveProperty('total_expenses', 300);
      expect(response.body.data).toHaveProperty('budget_remaining');
      expect(response.body.data).toHaveProperty('budget_used_percent');
      expect(response.body.data).toHaveProperty('expenses_by_category');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/summary/financial`);

      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/projects/:id/expenses/:expenseId - Update expense', () => {
    it('should update expense category', async () => {
      const expenseId = 1;
      const updateData = { category: 'Equipment' };
      const updatedExpense = createTestFinance({
        id: expenseId,
        category: 'Equipment',
      });

      (mockFinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(
        createTestFinance({ id: expenseId })
      );
      (mockFinanceModel.update as jest.Mock).mockResolvedValue(updatedExpense);

      const response = await request(app)
        .put(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', token)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.data.category).toBe('Equipment');
    });

    it('should update expense description', async () => {
      const expenseId = 1;
      const updateData = { description: 'New description' };
      const updatedExpense = createTestFinance({
        id: expenseId,
        description: 'New description',
      });

      (mockFinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(
        createTestFinance({ id: expenseId })
      );
      (mockFinanceModel.update as jest.Mock).mockResolvedValue(updatedExpense);

      const response = await request(app)
        .put(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', token)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.data.description).toBe('New description');
    });

    it('should return 404 for non-existent expense', async () => {
      const expenseId = 999;
      const updateData = { category: 'Equipment' };

      (mockFinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .put(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', token)
        .send(updateData);

      expect(response.status).toBe(404);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}/expenses/1`)
        .send({ category: 'Equipment' });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/projects/:id/expenses/:expenseId - Delete expense', () => {
    it('should delete expense', async () => {
      const expenseId = 1;

      (mockFinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(
        createTestFinance({ id: expenseId })
      );
      (mockFinanceModel.delete as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .delete(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', token);

      expect(response.status).toBe(204);
    });

    it('should return 404 for non-existent expense', async () => {
      const expenseId = 999;

      (mockFinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .delete(`/api/projects/${projectId}/expenses/${expenseId}`)
        .set('Authorization', token);

      expect(response.status).toBe(404);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .delete(`/api/projects/${projectId}/expenses/1`);

      expect(response.status).toBe(401);
    });
  });
});
