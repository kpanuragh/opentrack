/**
 * Commit model for database operations
 */

import { Commit } from '../types/index';
import { getDatabase } from '../config/database';

export class CommitModel {
  /**
   * Create a new commit
   */
  static async create(
    data: Omit<Commit, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Commit> {
    const [commit] = await getDatabase()
      .insert(data)
      .into('commits')
      .returning('*');
    return commit;
  }

  /**
   * Find commit by ID
   */
  static async findById(id: number): Promise<Commit | undefined> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ id })
      .first();
  }

  /**
   * Find commit by hash
   */
  static async findByHash(hash: string): Promise<Commit | undefined> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ commit_hash: hash })
      .first();
  }

  /**
   * Find commit by ID and user ID (authorization check)
   */
  static async findByUserAndId(
    userId: number,
    id: number
  ): Promise<Commit | undefined> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId, id })
      .first();
  }

  /**
   * Find all commits for a user
   */
  static async findByUserId(
    userId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits for user by repository
   */
  static async findByUserAndRepositoryId(
    userId: number,
    repositoryId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId, repository_id: repositoryId })
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits for user by project
   */
  static async findByUserAndProjectId(
    userId: number,
    projectId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId, project_id: projectId })
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits for user within a date range
   */
  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .whereBetween('timestamp', [startDate, endDate])
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits for user by branch
   */
  static async findByUserAndBranch(
    userId: number,
    branch: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId, branch })
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits for repository within date range
   */
  static async findByRepositoryAndDateRange(
    repositoryId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ repository_id: repositoryId })
      .whereBetween('timestamp', [startDate, endDate])
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Update commit
   */
  static async update(
    id: number,
    data: Partial<Omit<Commit, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Commit | undefined> {
    const [commit] = await getDatabase()
      .update(data)
      .from('commits')
      .where({ id })
      .returning('*');
    return commit;
  }

  /**
   * Delete commit
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('commits')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Count commits for user
   */
  static async countByUserId(userId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('commits')
      .where({ user_id: userId })
      .first();
    return result?.count || 0;
  }

  /**
   * Count commits for repository
   */
  static async countByRepositoryId(repositoryId: number): Promise<number> {
    const result = await getDatabase()
      .count('* as count')
      .from('commits')
      .where({ repository_id: repositoryId })
      .first();
    return result?.count || 0;
  }

  /**
   * Sum statistics for user
   */
  static async sumStatsByUserId(
    userId: number
  ): Promise<{
    files_changed: number;
    additions: number;
    deletions: number;
  }> {
    const result = await getDatabase()
      .sum({
        files_changed: 'files_changed',
        additions: 'additions',
        deletions: 'deletions',
      })
      .from('commits')
      .where({ user_id: userId })
      .first();
    return {
      files_changed: result?.files_changed || 0,
      additions: result?.additions || 0,
      deletions: result?.deletions || 0,
    };
  }

  /**
   * Check if commit hash exists
   */
  static async existsByHash(hash: string): Promise<boolean> {
    const commit = await getDatabase()
      .select('id')
      .from('commits')
      .where({ commit_hash: hash })
      .first();
    return !!commit;
  }

  /**
   * Find commits by activity ID
   */
  static async findByActivityId(
    activityId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ linked_code_activity_id: activityId })
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits by user with flexible filtering
   */
  static async findByUserWithFilters(
    userId: number,
    filters: {
      project_id?: number;
      repository_id?: number;
      activity_id?: number;
      branch?: string;
      author_email?: string;
      from?: Date;
      to?: Date;
    } = {},
    limit: number = 50,
    offset: number = 0
  ): Promise<Commit[]> {
    let query = getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId });

    if (filters.project_id) {
      query = query.andWhere('project_id', filters.project_id);
    }
    if (filters.repository_id) {
      query = query.andWhere('repository_id', filters.repository_id);
    }
    if (filters.activity_id) {
      query = query.andWhere('linked_code_activity_id', filters.activity_id);
    }
    if (filters.branch) {
      query = query.andWhere('branch', filters.branch);
    }
    if (filters.author_email) {
      query = query.andWhere('author_email', filters.author_email);
    }
    if (filters.from) {
      query = query.andWhere('timestamp', '>=', filters.from);
    }
    if (filters.to) {
      query = query.andWhere('timestamp', '<=', filters.to);
    }

    return query
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .offset(offset);
  }

  /**
   * Find commits by user within date range for analytics
   */
  static async findByUserInDateRange(
    userId: number,
    from: Date,
    to: Date,
    projectId?: number
  ): Promise<Commit[]> {
    let query = getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .andWhere('timestamp', '>=', from)
      .andWhere('timestamp', '<=', to);

    if (projectId) {
      query = query.andWhere('project_id', projectId);
    }

    return query.orderBy('timestamp', 'desc');
  }

  /**
   * Update commit analysis fields
   */
  static async updateAnalysis(
    commitId: number,
    analysis: {
      commit_type?: string;
      commit_category?: string;
      commit_tags?: string[];
      analyzed_at?: Date;
    }
  ): Promise<Commit | undefined> {
    const [result] = await getDatabase()
      .update(analysis)
      .from('commits')
      .where({ id: commitId })
      .returning('*');
    return result;
  }

  /**
   * Find unanalyzed commits for a user
   */
  static async findUnanalyzed(userId: number, limit: number = 100): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .whereNull('analyzed_at')
      .limit(limit);
  }
}
