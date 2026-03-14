/**
 * Project model for database operations
 */

import { Project } from '../types/index';
import { getDatabase } from '../config/database';

export class ProjectModel {
  /**
   * Create a new project
   */
  static async create(
    data: Omit<Project, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Project> {
    const [project] = await getDatabase()
      .insert(data)
      .into('projects')
      .returning('*');
    return project;
  }

  /**
   * Find project by ID
   */
  static async findById(id: number): Promise<Project | undefined> {
    return getDatabase()
      .select('*')
      .from('projects')
      .where({ id })
      .first();
  }

  /**
   * Find project by ID and user ID (authorization check)
   */
  static async findByUserAndId(
    userId: number,
    id: number
  ): Promise<Project | undefined> {
    return getDatabase()
      .select('*')
      .from('projects')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Find all projects for a user
   */
  static async findByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Project[]> {
    return getDatabase()
      .select('*')
      .from('projects')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find projects for user by status
   */
  static async findByUserAndStatus(
    userId: number,
    status: 'active' | 'archived' | 'on-hold',
    limit: number = 100,
    offset: number = 0
  ): Promise<Project[]> {
    return getDatabase()
      .select('*')
      .from('projects')
      .where({ user_id: userId, status })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find active projects for a user
   */
  static async findActiveByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Project[]> {
    return getDatabase()
      .select('*')
      .from('projects')
      .where({ user_id: userId, status: 'active' })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Update project
   */
  static async update(
    id: number,
    data: Partial<Omit<Project, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Project | undefined> {
    const [project] = await getDatabase()
      .update(data)
      .from('projects')
      .where({ id })
      .returning('*');
    return project;
  }

  /**
   * Delete project
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('projects')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Count projects for user
   */
  static async countByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('projects')
      .where({ user_id: userId })
      .first();
    return result?.count || 0;
  }

  /**
   * Count active projects for user
   */
  static async countActiveByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('projects')
      .where({ user_id: userId, status: 'active' })
      .first();
    return result?.count || 0;
  }
}
