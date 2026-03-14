/**
 * Finance model for database operations
 */

import { Finance } from '../types/index';
import { getDatabase } from '../config/database';

export class FinanceModel {
  /**
   * Create a new finance record
   */
  static async create(
    data: Omit<Finance, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Finance> {
    const [finance] = await getDatabase()
      .insert(data)
      .into('finances')
      .returning('*');
    return finance;
  }

  /**
   * Find finance record by ID
   */
  static async findById(id: number): Promise<Finance | undefined> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ id })
      .first();
  }

  /**
   * Find finance record by ID and user ID (authorization check)
   */
  static async findByUserAndId(
    userId: number,
    id: number
  ): Promise<Finance | undefined> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Find all finance records for a user
   */
  static async findByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ user_id: userId })
      .orderBy('transaction_date', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find finance records by type (expense/income)
   */
  static async findByUserAndType(
    userId: number,
    type: 'expense' | 'income',
    limit: number = 100,
    offset: number = 0
  ): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ user_id: userId, type })
      .orderBy('transaction_date', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find finance records by category
   */
  static async findByUserAndCategory(
    userId: number,
    category: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ user_id: userId, category })
      .orderBy('transaction_date', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find finance records within a date range
   */
  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ user_id: userId })
      .whereBetween('transaction_date', [startDate, endDate])
      .orderBy('transaction_date', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find finance records by type and category
   */
  static async findByUserTypeAndCategory(
    userId: number,
    type: 'expense' | 'income',
    category: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from('finances')
      .where({ user_id: userId, type, category })
      .orderBy('transaction_date', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Sum amounts for user and type
   */
  static async sumByUserAndType(
    userId: number,
    type: 'expense' | 'income'
  ): Promise<string> {
    const result = await getDatabase()
      .sum('amount as total')
      .from('finances')
      .where({ user_id: userId, type })
      .first();
    return result?.total || '0';
  }

  /**
   * Update finance record
   */
  static async update(
    id: number,
    data: Partial<Omit<Finance, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Finance | undefined> {
    const [finance] = await getDatabase()
      .update(data)
      .from('finances')
      .where({ id })
      .returning('*');
    return finance;
  }

  /**
   * Delete finance record
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('finances')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Count finance records for user
   */
  static async countByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('finances')
      .where({ user_id: userId })
      .first();
    return result?.count || 0;
  }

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
}
