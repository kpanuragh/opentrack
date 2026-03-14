/**
 * Activity model for database operations
 */

import { Activity } from '../types/index';
import { getDatabase } from '../config/database';

export class ActivityModel {
  /**
   * Create a new activity
   */
  static async create(
    data: Omit<Activity, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Activity> {
    const [activity] = await getDatabase()
      .insert(data)
      .into('activities')
      .returning('*');
    return activity;
  }

  /**
   * Find activity by ID
   */
  static async findById(id: number): Promise<Activity | undefined> {
    return getDatabase()
      .select('*')
      .from('activities')
      .where({ id })
      .first();
  }

  /**
   * Find activity by ID and user ID (authorization check)
   */
  static async findByUserAndId(
    userId: number,
    id: number
  ): Promise<Activity | undefined> {
    return getDatabase()
      .select('*')
      .from('activities')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Find all activities for a user
   */
  static async findByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Activity[]> {
    return getDatabase()
      .select('*')
      .from('activities')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find activities for user within a date range
   */
  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Activity[]> {
    return getDatabase()
      .select('*')
      .from('activities')
      .where({ user_id: userId })
      .whereBetween('created_at', [startDate, endDate])
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find activities for user by category
   */
  static async findByUserAndCategory(
    userId: number,
    category: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<Activity[]> {
    return getDatabase()
      .select('*')
      .from('activities')
      .where({ user_id: userId, category })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find activities for user by category and date range
   */
  static async findByUserCategoryAndDateRange(
    userId: number,
    category: string,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Activity[]> {
    return getDatabase()
      .select('*')
      .from('activities')
      .where({ user_id: userId, category })
      .whereBetween('created_at', [startDate, endDate])
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Update activity
   */
  static async update(
    id: number,
    data: Partial<Omit<Activity, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Activity | undefined> {
    const [activity] = await getDatabase()
      .update(data)
      .from('activities')
      .where({ id })
      .returning('*');
    return activity;
  }

  /**
   * Delete activity
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('activities')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Count activities for a user
   */
  static async countByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('activities')
      .where({ user_id: userId })
      .first();
    return result?.count || 0;
  }

  /**
   * Count activities for user within date range
   */
  static async countByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('activities')
      .where({ user_id: userId })
      .whereBetween('created_at', [startDate, endDate])
      .first();
    return result?.count || 0;
  }
}
