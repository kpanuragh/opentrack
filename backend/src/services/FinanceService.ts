/**
 * Finance service
 * Business logic for finance CRUD operations and analytics
 */

import { Finance } from '../types/index';
import { FinanceModel } from '../models/Finance';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';

export interface DailySummary {
  totalIncome: number;
  totalExpense: number;
  byCategory: Record<string, number>;
}

/**
 * FinanceService - Handles all finance business logic
 */
export class FinanceService {
  /**
   * Create a new finance entry
   * @param userId - ID of the user creating the entry
   * @param data - Finance data (without id, created_at, updated_at)
   * @returns Created finance entry
   * @throws AppError if creation fails
   */
  static async create(
    userId: number,
    data: Omit<Finance, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Finance> {
    // Validate that user_id matches
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create finance entry for another user');
    }

    // Create finance in database
    const finance = await FinanceModel.create(data);

    return finance;
  }

  /**
   * Get finance by ID (user-scoped)
   * @param userId - ID of the user requesting the finance entry
   * @param id - ID of the finance entry to retrieve
   * @returns Finance if found and belongs to user, null otherwise
   */
  static async getById(userId: number, id: number): Promise<Finance | null> {
    const finance = await FinanceModel.findByUserAndId(userId, id);
    return finance || null;
  }

  /**
   * Get all finance entries for a user with pagination
   * @param userId - ID of the user
   * @param limit - Number of entries to return (default 50)
   * @param offset - Number of entries to skip (default 0)
   * @returns Array of finance entries
   */
  static async getByUser(
    userId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Finance[]> {
    return FinanceModel.findByUserId(userId, limit, offset);
  }

  /**
   * Get finance entries by type (expense/income)
   * @param userId - ID of the user
   * @param type - Type of finance entry (expense or income)
   * @param limit - Number of entries to return (default 50)
   * @param offset - Number of entries to skip (default 0)
   * @returns Array of finance entries
   */
  static async getByType(
    userId: number,
    type: 'expense' | 'income',
    limit: number = 50,
    offset: number = 0
  ): Promise<Finance[]> {
    return FinanceModel.findByUserAndType(userId, type, limit, offset);
  }

  /**
   * Get finance entries by category
   * @param userId - ID of the user
   * @param category - Category to filter by
   * @param limit - Number of entries to return (default 50)
   * @param offset - Number of entries to skip (default 0)
   * @returns Array of finance entries
   */
  static async getByCategory(
    userId: number,
    category: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Finance[]> {
    return FinanceModel.findByUserAndCategory(userId, category, limit, offset);
  }

  /**
   * Get finance entries within a date range
   * @param userId - ID of the user
   * @param startDate - Start of date range
   * @param endDate - End of date range
   * @param limit - Number of entries to return (default 100)
   * @param offset - Number of entries to skip (default 0)
   * @returns Array of finance entries
   */
  static async getByDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Finance[]> {
    return FinanceModel.findByUserAndDateRange(
      userId,
      startDate,
      endDate,
      limit,
      offset
    );
  }

  /**
   * Get finance entries by type and category
   * @param userId - ID of the user
   * @param type - Type of finance entry
   * @param category - Category to filter by
   * @param limit - Number of entries to return (default 50)
   * @param offset - Number of entries to skip (default 0)
   * @returns Array of finance entries
   */
  static async getByTypeAndCategory(
    userId: number,
    type: 'expense' | 'income',
    category: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Finance[]> {
    return FinanceModel.findByUserTypeAndCategory(
      userId,
      type,
      category,
      limit,
      offset
    );
  }

  /**
   * Update a finance entry (user-scoped)
   * @param userId - ID of the user updating the entry
   * @param id - ID of the finance entry to update
   * @param data - Partial finance data to update
   * @returns Updated finance entry if found and belongs to user, null otherwise
   */
  static async update(
    userId: number,
    id: number,
    data: Partial<Omit<Finance, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Finance | null> {
    // Verify user owns this finance entry
    const existing = await FinanceModel.findByUserAndId(userId, id);
    if (!existing) {
      return null;
    }

    // Prevent user from changing another user's finance entry
    if (data.user_id && data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot change finance entry owner');
    }

    // Update finance entry
    const updated = await FinanceModel.update(id, data);
    return updated || null;
  }

  /**
   * Delete a finance entry (user-scoped)
   * @param userId - ID of the user deleting the entry
   * @param id - ID of the finance entry to delete
   * @returns true if deleted, false if not found or not owned by user
   */
  static async delete(userId: number, id: number): Promise<boolean> {
    // Verify user owns this finance entry
    const existing = await FinanceModel.findByUserAndId(userId, id);
    if (!existing) {
      return false;
    }

    // Delete finance entry
    return FinanceModel.delete(id);
  }

  /**
   * Get daily summary of finances (income vs expense by category)
   * @param userId - ID of the user
   * @param date - Date to get summary for (defaults to today)
   * @returns Object with totalIncome, totalExpense, and breakdown by category
   */
  static async getDailySummary(
    userId: number,
    date: Date
  ): Promise<DailySummary> {
    // Calculate start and end of day in UTC
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Get all finance entries for this day
    const finances = await FinanceModel.findByUserAndDateRange(
      userId,
      startOfDay,
      endOfDay,
      1000,
      0
    );

    // Calculate totals and group by category
    let totalIncome = 0;
    let totalExpense = 0;
    const byCategory: Record<string, number> = {};

    for (const finance of finances) {
      const amount = typeof finance.amount === 'string'
        ? parseFloat(finance.amount)
        : finance.amount;

      if (finance.type === 'income') {
        totalIncome += amount;
      } else {
        totalExpense += amount;
      }

      if (!byCategory[finance.category]) {
        byCategory[finance.category] = 0;
      }
      byCategory[finance.category] += amount;
    }

    return {
      totalIncome,
      totalExpense,
      byCategory,
    };
  }

  /**
   * Get expenses for a specific project
   * @param userId - ID of the user
   * @param projectId - ID of the project
   * @param limit - Number of entries to return (default 50)
   * @param offset - Number of entries to skip (default 0)
   * @returns Array of finance entries for the project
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
   * @param userId - ID of the user creating the entry
   * @param projectId - ID of the project
   * @param data - Finance data (without id, created_at, updated_at)
   * @returns Created finance entry
   * @throws AppError if creation fails
   */
  static async createProjectExpense(
    userId: number,
    projectId: number,
    data: Omit<Finance, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Finance> {
    // Verify that project exists and belongs to user
    const project = await getDatabase()('projects')
      .select('id')
      .where({ id: projectId, user_id: userId })
      .first();

    if (!project) {
      throw AppErrors.notFound('Project not found');
    }

    // Validate that user_id matches
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create finance entry for another user');
    }

    const financeData = {
      ...data,
      user_id: userId,
      project_id: projectId,
    };

    return FinanceModel.create(financeData);
  }

  /**
   * Get project financial summary
   * @param userId - ID of the user
   * @param projectId - ID of the project
   * @returns Financial summary with budget and expense breakdown
   * @throws AppError if project not found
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
}
