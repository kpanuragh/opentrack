/**
 * Unit tests for FinanceService
 * Tests business logic without HTTP layer
 */

import { FinanceService, DailySummary } from '../../../src/services/FinanceService';
import { FinanceModel } from '../../../src/models/Finance';
import { AppErrors } from '../../../src/utils/AppError';

// Mock FinanceModel
jest.mock('../../../src/models/Finance');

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
    created_at: new Date('2026-03-14T12:00:00Z'),
    updated_at: new Date('2026-03-14T12:00:00Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create finance entry with valid data', async () => {
      const financeData = {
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
      };

      (FinanceModel.create as jest.Mock).mockResolvedValue(mockFinance);

      const result = await FinanceService.create(userId, financeData);

      expect(FinanceModel.create).toHaveBeenCalledWith(financeData);
      expect(result).toEqual(mockFinance);
    });

    it('should throw error if user_id does not match', async () => {
      const invalidData = {
        user_id: 999,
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
      };

      await expect(
        FinanceService.create(userId, invalidData)
      ).rejects.toThrow('Cannot create finance entry for another user');
    });
  });

  describe('getById', () => {
    it('should return finance if found and owned by user', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(mockFinance);

      const result = await FinanceService.getById(userId, 1);

      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
      expect(result).toEqual(mockFinance);
    });

    it('should return null if not found', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await FinanceService.getById(userId, 999);

      expect(result).toBeNull();
    });

    it('should prevent cross-user access on getById', async () => {
      const otherUserId = 2;
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await FinanceService.getById(otherUserId, 1);

      expect(result).toBeNull();
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(otherUserId, 1);
    });
  });

  describe('getByUser', () => {
    it('should return finances with pagination', async () => {
      const finances = [mockFinance];
      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue(finances);

      const result = await FinanceService.getByUser(userId, 50, 0);

      expect(FinanceModel.findByUserId).toHaveBeenCalledWith(userId, 50, 0);
      expect(result).toEqual(finances);
    });

    it('should use default pagination limits', async () => {
      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue([]);

      await FinanceService.getByUser(userId);

      expect(FinanceModel.findByUserId).toHaveBeenCalledWith(userId, 50, 0);
    });

    it('should return empty array if no finances found', async () => {
      (FinanceModel.findByUserId as jest.Mock).mockResolvedValue([]);

      const result = await FinanceService.getByUser(userId, 50, 0);

      expect(result).toEqual([]);
    });
  });

  describe('getByType', () => {
    it('should return finances filtered by type', async () => {
      const expenses = [mockFinance];
      (FinanceModel.findByUserAndType as jest.Mock).mockResolvedValue(expenses);

      const result = await FinanceService.getByType(userId, 'expense', 50, 0);

      expect(FinanceModel.findByUserAndType).toHaveBeenCalledWith(
        userId,
        'expense',
        50,
        0
      );
      expect(result).toEqual(expenses);
    });

    it('should filter by income type', async () => {
      const incomes = [
        {
          ...mockFinance,
          type: 'income' as const,
          category: 'Salary',
          amount: '1000.00',
        },
      ];
      (FinanceModel.findByUserAndType as jest.Mock).mockResolvedValue(incomes);

      const result = await FinanceService.getByType(userId, 'income', 50, 0);

      expect(FinanceModel.findByUserAndType).toHaveBeenCalledWith(
        userId,
        'income',
        50,
        0
      );
      expect(result).toEqual(incomes);
    });
  });

  describe('getByCategory', () => {
    it('should return finances filtered by category', async () => {
      const finances = [mockFinance];
      (FinanceModel.findByUserAndCategory as jest.Mock).mockResolvedValue(
        finances
      );

      const result = await FinanceService.getByCategory(userId, 'Food', 50, 0);

      expect(FinanceModel.findByUserAndCategory).toHaveBeenCalledWith(
        userId,
        'Food',
        50,
        0
      );
      expect(result).toEqual(finances);
    });

    it('should return empty array if no finances in category', async () => {
      (FinanceModel.findByUserAndCategory as jest.Mock).mockResolvedValue([]);

      const result = await FinanceService.getByCategory(
        userId,
        'NonExistent',
        50,
        0
      );

      expect(result).toEqual([]);
    });
  });

  describe('getByDateRange', () => {
    it('should return finances within date range', async () => {
      const startDate = new Date('2026-03-01');
      const endDate = new Date('2026-03-31');
      const finances = [mockFinance];
      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const result = await FinanceService.getByDateRange(
        userId,
        startDate,
        endDate,
        100,
        0
      );

      expect(FinanceModel.findByUserAndDateRange).toHaveBeenCalledWith(
        userId,
        startDate,
        endDate,
        100,
        0
      );
      expect(result).toEqual(finances);
    });

    it('should use default pagination limits for date range', async () => {
      const startDate = new Date('2026-03-01');
      const endDate = new Date('2026-03-31');
      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue([]);

      await FinanceService.getByDateRange(userId, startDate, endDate);

      expect(FinanceModel.findByUserAndDateRange).toHaveBeenCalledWith(
        userId,
        startDate,
        endDate,
        100,
        0
      );
    });
  });

  describe('getByTypeAndCategory', () => {
    it('should return finances filtered by type and category', async () => {
      const finances = [mockFinance];
      (FinanceModel.findByUserTypeAndCategory as jest.Mock).mockResolvedValue(
        finances
      );

      const result = await FinanceService.getByTypeAndCategory(
        userId,
        'expense',
        'Food',
        50,
        0
      );

      expect(FinanceModel.findByUserTypeAndCategory).toHaveBeenCalledWith(
        userId,
        'expense',
        'Food',
        50,
        0
      );
      expect(result).toEqual(finances);
    });

    it('should return empty array if no matching finances', async () => {
      (FinanceModel.findByUserTypeAndCategory as jest.Mock).mockResolvedValue(
        []
      );

      const result = await FinanceService.getByTypeAndCategory(
        userId,
        'income',
        'Salary',
        50,
        0
      );

      expect(result).toEqual([]);
    });
  });

  describe('update', () => {
    it('should update finance entry', async () => {
      const updateData = {
        description: 'Updated lunch',
        amount: '60.00',
      };

      const updatedFinance = {
        ...mockFinance,
        ...updateData,
      };

      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(mockFinance);
      (FinanceModel.update as jest.Mock).mockResolvedValue(updatedFinance);

      const result = await FinanceService.update(userId, 1, updateData);

      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
      expect(FinanceModel.update).toHaveBeenCalledWith(1, updateData);
      expect(result).toEqual(updatedFinance);
    });

    it('should throw error if trying to change user_id', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(mockFinance);

      await expect(
        FinanceService.update(userId, 1, { user_id: 999 } as any)
      ).rejects.toThrow('Cannot change finance entry owner');
    });

    it('should return null if finance not found', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await FinanceService.update(userId, 999, {
        description: 'Test',
      });

      expect(result).toBeNull();
      expect(FinanceModel.update).not.toHaveBeenCalled();
    });

    it('should prevent cross-user access on update', async () => {
      const otherUserId = 2;
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await FinanceService.update(otherUserId, 1, {
        description: 'Hacked',
      });

      expect(result).toBeNull();
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(otherUserId, 1);
    });
  });

  describe('delete', () => {
    it('should delete finance entry', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(mockFinance);
      (FinanceModel.delete as jest.Mock).mockResolvedValue(true);

      const result = await FinanceService.delete(userId, 1);

      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
      expect(FinanceModel.delete).toHaveBeenCalledWith(1);
      expect(result).toBe(true);
    });

    it('should return false if finance not found', async () => {
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await FinanceService.delete(userId, 999);

      expect(result).toBe(false);
      expect(FinanceModel.delete).not.toHaveBeenCalled();
    });

    it('should prevent cross-user delete', async () => {
      const otherUserId = 2;
      (FinanceModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await FinanceService.delete(otherUserId, 1);

      expect(result).toBe(false);
      expect(FinanceModel.findByUserAndId).toHaveBeenCalledWith(otherUserId, 1);
    });
  });

  describe('getDailySummary', () => {
    it('should calculate daily summary correctly', async () => {
      const date = new Date('2026-03-14');
      const expenses = [
        {
          ...mockFinance,
          amount: '50.00',
          type: 'expense' as const,
          category: 'Food',
        },
        {
          ...mockFinance,
          amount: '30.00',
          type: 'expense' as const,
          category: 'Food',
        },
        {
          ...mockFinance,
          amount: '100.00',
          type: 'expense' as const,
          category: 'Transport',
        },
      ];
      const incomes = [
        {
          ...mockFinance,
          amount: '500.00',
          type: 'income' as const,
          category: 'Freelance',
        },
      ];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue([
        ...expenses,
        ...incomes,
      ]);

      const result = await FinanceService.getDailySummary(userId, date);

      expect(result.totalExpense).toBe(180);
      expect(result.totalIncome).toBe(500);
      expect(result.byCategory['Food']).toBe(80);
      expect(result.byCategory['Transport']).toBe(100);
      expect(result.byCategory['Freelance']).toBe(500);
    });

    it('should handle string amounts', async () => {
      const date = new Date('2026-03-14');
      const finances = [
        {
          ...mockFinance,
          amount: '25.50',
          type: 'expense' as const,
          category: 'Food',
        },
      ];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const result = await FinanceService.getDailySummary(userId, date);

      expect(result.totalExpense).toBe(25.5);
      expect(result.byCategory['Food']).toBe(25.5);
    });

    it('should handle empty day', async () => {
      const date = new Date('2026-03-14');

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue([]);

      const result = await FinanceService.getDailySummary(userId, date);

      expect(result).toEqual({
        totalIncome: 0,
        totalExpense: 0,
        byCategory: {},
      });
    });

    it('should aggregate by category correctly', async () => {
      const date = new Date('2026-03-14');
      const finances = [
        {
          ...mockFinance,
          amount: '25.00',
          type: 'expense' as const,
          category: 'Food',
        },
        {
          ...mockFinance,
          amount: '15.00',
          type: 'expense' as const,
          category: 'Food',
        },
        {
          ...mockFinance,
          amount: '75.00',
          type: 'expense' as const,
          category: 'Food',
        },
      ];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const result = await FinanceService.getDailySummary(userId, date);

      expect(result.byCategory['Food']).toBe(115);
      expect(result.totalExpense).toBe(115);
      expect(result.totalIncome).toBe(0);
    });

    it('should separate income and expense totals', async () => {
      const date = new Date('2026-03-14');
      const finances = [
        {
          ...mockFinance,
          amount: '100.00',
          type: 'income' as const,
          category: 'Salary',
        },
        {
          ...mockFinance,
          amount: '50.00',
          type: 'income' as const,
          category: 'Freelance',
        },
        {
          ...mockFinance,
          amount: '30.00',
          type: 'expense' as const,
          category: 'Food',
        },
        {
          ...mockFinance,
          amount: '20.00',
          type: 'expense' as const,
          category: 'Transport',
        },
      ];

      (FinanceModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        finances
      );

      const result = await FinanceService.getDailySummary(userId, date);

      expect(result.totalIncome).toBe(150);
      expect(result.totalExpense).toBe(50);
      expect(result.byCategory['Salary']).toBe(100);
      expect(result.byCategory['Freelance']).toBe(50);
      expect(result.byCategory['Food']).toBe(30);
      expect(result.byCategory['Transport']).toBe(20);
    });
  });
});
