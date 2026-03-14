/**
 * Repository model for database operations
 */

import { Repository } from '../types/index';
import { getDatabase } from '../config/database';

export class RepositoryModel {
  /**
   * Create a new repository
   */
  static async create(
    data: Omit<Repository, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Repository> {
    const [repository] = await getDatabase()
      .insert(data)
      .into('repositories')
      .returning('*');
    return repository;
  }

  /**
   * Find repository by ID
   */
  static async findById(id: number): Promise<Repository | undefined> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ id })
      .first();
  }

  /**
   * Find repository by ID and user ID (authorization check)
   */
  static async findByUserAndId(
    userId: number,
    id: number
  ): Promise<Repository | undefined> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Find all repositories for a user
   */
  static async findByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Repository[]> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find active repositories for user
   */
  static async findActiveByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Repository[]> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ user_id: userId, is_active: true })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find repositories for user by project
   */
  static async findByUserAndProjectId(
    userId: number,
    projectId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Repository[]> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ user_id: userId, project_id: projectId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find repository by user and name
   */
  static async findByUserAndRepoName(
    userId: number,
    repoName: string
  ): Promise<Repository | undefined> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ user_id: userId, repo_name: repoName })
      .first();
  }

  /**
   * Find repository by remote URL
   */
  static async findByRemoteUrl(remoteUrl: string): Promise<Repository | undefined> {
    return getDatabase()
      .select('*')
      .from('repositories')
      .where({ remote_url: remoteUrl })
      .first();
  }

  /**
   * Update repository
   */
  static async update(
    id: number,
    data: Partial<Omit<Repository, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Repository | undefined> {
    const [repository] = await getDatabase()
      .update(data)
      .from('repositories')
      .where({ id })
      .returning('*');
    return repository;
  }

  /**
   * Delete repository
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('repositories')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Count repositories for user
   */
  static async countByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('repositories')
      .where({ user_id: userId })
      .first();
    return result?.count || 0;
  }

  /**
   * Count active repositories for user
   */
  static async countActiveByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('repositories')
      .where({ user_id: userId, is_active: true })
      .first();
    return result?.count || 0;
  }

  /**
   * Check if repository exists for user
   */
  static async existsForUser(userId: number, repoName: string): Promise<boolean> {
    const repo = await getDatabase()
      .select('id')
      .from('repositories')
      .where({ user_id: userId, repo_name: repoName })
      .first();
    return !!repo;
  }
}
