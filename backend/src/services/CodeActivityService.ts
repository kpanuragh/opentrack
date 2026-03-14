/**
 * CodeActivityService
 * Business logic for code activity CRUD and commit linking
 */

import { CodeActivity } from '../types/index';
import { CodeActivityModel } from '../models/CodeActivity';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';

export class CodeActivityService {
  /**
   * Get activity with linked commits and stats
   */
  static async getActivityWithCommits(userId: number, activityId: number): Promise<any> {
    const activity = await CodeActivityModel.findByUserAndId(userId, activityId);
    if (!activity) return null;

    // Fetch linked commits
    const commits = await getDatabase()('commits')
      .select('*')
      .from('commits')
      .where({ linked_code_activity_id: activityId })
      .orderBy('timestamp', 'desc');

    return {
      ...activity,
      linked_commits: commits,
      stats: {
        total_commits: activity.linked_commits_count || 0,
        total_files_changed: activity.total_files_changed || 0,
        total_additions: activity.total_additions || 0,
        total_deletions: activity.total_deletions || 0,
      },
    };
  }

  /**
   * Link commits to activity (manual override)
   */
  static async linkCommits(
    userId: number,
    activityId: number,
    commitIds: number[]
  ): Promise<any> {
    const activity = await CodeActivityModel.findByUserAndId(userId, activityId);
    if (!activity) {
      throw AppErrors.notFound('Activity not found');
    }

    // Verify commits belong to user
    const commits = await getDatabase()('commits')
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .whereIn('id', commitIds);

    if (commits.length !== commitIds.length) {
      throw AppErrors.badRequest('Some commits not found or do not belong to user');
    }

    // Update commits with activity link
    await getDatabase()('commits')
      .whereIn('id', commitIds)
      .update({ linked_code_activity_id: activityId });

    // Recalculate stats
    await this.updateActivityCommitStats(activityId);

    // Return updated activity
    const updated = await this.getActivityWithCommits(userId, activityId);
    return {
      linked_commits: commitIds.length,
      updated_stats: updated.stats,
    };
  }

  /**
   * Unlink commits from activity
   */
  static async unlinkCommits(
    userId: number,
    activityId: number,
    commitIds: number[]
  ): Promise<any> {
    const activity = await CodeActivityModel.findByUserAndId(userId, activityId);
    if (!activity) {
      throw AppErrors.notFound('Activity not found');
    }

    // Update commits to remove activity link
    await getDatabase()('commits')
      .whereIn('id', commitIds)
      .where({ linked_code_activity_id: activityId })
      .update({ linked_code_activity_id: null });

    // Recalculate stats
    await this.updateActivityCommitStats(activityId);

    // Return updated activity
    const updated = await this.getActivityWithCommits(userId, activityId);
    return {
      unlinked_commits: commitIds.length,
      updated_stats: updated.stats,
    };
  }

  /**
   * Recalculate denormalized commit stats for activity
   */
  private static async updateActivityCommitStats(activityId: number): Promise<void> {
    const stats = await getDatabase()('commits')
      .select(
        getDatabase().raw('COUNT(*) as total_commits'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as total_files_changed'),
        getDatabase().raw('COALESCE(SUM(additions), 0) as total_additions'),
        getDatabase().raw('COALESCE(SUM(deletions), 0) as total_deletions')
      )
      .from('commits')
      .where({ linked_code_activity_id: activityId })
      .first();

    if (stats) {
      const statsData = stats as Record<string, any>;
      await CodeActivityModel.updateWithStats(activityId, {
        linked_commits_count: (statsData.total_commits as number) || 0,
        total_files_changed: (statsData.total_files_changed as number) || 0,
        total_additions: (statsData.total_additions as number) || 0,
        total_deletions: (statsData.total_deletions as number) || 0,
      });
    }
  }
}
