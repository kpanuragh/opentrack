/**
 * CodeActivity model for database operations
 */

import { CodeActivity } from '../types/index';
import { getDatabase } from '../config/database';

export class CodeActivityModel {
  /**
   * Create a new code activity
   */
  static async create(
    data: Omit<CodeActivity, 'id' | 'created_at' | 'updated_at'>
  ): Promise<CodeActivity> {
    const [codeActivity] = await getDatabase()
      .insert(data)
      .into('code_activities')
      .returning('*');
    return codeActivity;
  }

  /**
   * Find code activity by ID
   */
  static async findById(id: number): Promise<CodeActivity | undefined> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ id })
      .first();
  }

  /**
   * Find code activity by ID and user ID (authorization check)
   */
  static async findByUserAndId(
    userId: number,
    id: number
  ): Promise<CodeActivity | undefined> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Find all code activities for a user
   */
  static async findByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<CodeActivity[]> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find code activities for user by project
   */
  static async findByUserAndProjectId(
    userId: number,
    projectId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<CodeActivity[]> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId, project_id: projectId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find code activities by type
   */
  static async findByUserAndActivityType(
    userId: number,
    activityType: 'coding' | 'r&d' | 'research' | 'refactor' | 'review' | 'other',
    limit: number = 100,
    offset: number = 0
  ): Promise<CodeActivity[]> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId, activity_type: activityType })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find code activities by status
   */
  static async findByUserAndStatus(
    userId: number,
    status: 'in-progress' | 'completed' | 'paused',
    limit: number = 100,
    offset: number = 0
  ): Promise<CodeActivity[]> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId, status })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find code activities within a date range
   */
  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<CodeActivity[]> {
    return getDatabase()
      .select('*')
      .from('code_activities')
      .where({ user_id: userId })
      .whereBetween('created_at', [startDate, endDate])
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Update code activity
   */
  static async update(
    id: number,
    data: Partial<Omit<CodeActivity, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<CodeActivity | undefined> {
    const [codeActivity] = await getDatabase()
      .update(data)
      .from('code_activities')
      .where({ id })
      .returning('*');
    return codeActivity;
  }

  /**
   * Delete code activity
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('code_activities')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Count code activities for user
   */
  static async countByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('code_activities')
      .where({ user_id: userId })
      .first();
    return result?.count || 0;
  }

  /**
   * Count code activities by project
   */
  static async countByProjectId(projectId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('code_activities')
      .where({ project_id: projectId })
      .first();
    return result?.count || 0;
  }

  /**
   * Sum duration for user
   */
  static async sumDurationByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .sum('duration_minutes as total')
      .from('code_activities')
      .where({ user_id: userId })
      .first();
    return result?.total || 0;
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
}
