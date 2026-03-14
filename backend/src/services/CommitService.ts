/**
 * Commit service
 * Business logic for commit syncing, storage, and auto-linking
 */

import { Commit } from '../types/index';
import { CommitModel } from '../models/Commit';
import { ProjectModel } from '../models/Project';
import { RepositoryModel } from '../models/Repository';
import { CodeActivityModel } from '../models/CodeActivity';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';

export class CommitService {
  /**
   * Sync repository - pull commits from git source and link to projects/activities
   */
  static async syncRepository(userId: number, repositoryId: number): Promise<any> {
    const repo = await RepositoryModel.findByUserAndId(userId, repositoryId);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    let newCommitsCount = 0;
    let linkedToProject = 0;
    let linkedToActivity = 0;
    const errors: string[] = [];

    try {
      // In production: fetch from git source (local, GitHub, GitLab, Bitbucket)
      // For MVP: return empty or mock data
      const fetchedCommits = await this.fetchCommitsFromSource(repo);

      for (const commitData of fetchedCommits) {
        try {
          // Check if commit already exists (by hash)
          const existing = await CommitModel.findByHash(commitData.commit_hash);
          if (existing) {
            continue; // Skip duplicates
          }

          // Create commit
          const commit = await CommitModel.create({
            user_id: userId,
            repository_id: repositoryId,
            ...commitData,
            project_id: null,
            linked_code_activity_id: null,
          });

          newCommitsCount++;

          // Auto-link to project by repo association
          const projectLink = await this.autoLinkToProject(userId, commit);
          if (projectLink) {
            linkedToProject++;
            // Update commit with project_id
            await CommitModel.update(commit.id, { project_id: projectLink.id });
          }

          // Auto-link to activity by time window
          const activityLink = await this.autoLinkToActivity(userId, commit);
          if (activityLink) {
            linkedToActivity++;
            // Update commit with activity_id
            await CommitModel.update(commit.id, { linked_code_activity_id: activityLink.id });
            // Update activity denormalized stats
            await this.updateActivityStats(activityLink.id);
          }
        } catch (err) {
          errors.push(`Failed to process commit ${commitData.commit_hash}: ${(err as any).message}`);
        }
      }

      // Update repository sync timestamp
      await RepositoryModel.updateSyncTimestamp(repositoryId);
    } catch (err) {
      errors.push(`Sync failed: ${(err as any).message}`);
    }

    return {
      repository_id: repositoryId,
      synced_at: new Date(),
      new_commits_count: newCommitsCount,
      commits_linked_to_project: linkedToProject,
      commits_linked_to_activities: linkedToActivity,
      errors,
    };
  }

  /**
   * Fetch commits from git source (local, GitHub, GitLab, Bitbucket)
   */
  private static async fetchCommitsFromSource(repo: any): Promise<any[]> {
    // Placeholder - in production, implement actual git/API calls
    // For MVP, return empty array
    return [];
  }

  /**
   * Auto-link commit to project by repo name matching
   */
  private static async autoLinkToProject(userId: number, commit: Commit): Promise<any | null> {
    const repo = await RepositoryModel.findById(commit.repository_id);
    if (!repo) return null;

    // Find projects where repo_name is in github_repos array
    const projects = await getDatabase()('projects')
      .select('*')
      .from('projects')
      .where({ user_id: userId })
      .whereRaw(`github_repos @> ?`, [JSON.stringify([repo.repo_name])]);

    return projects.length > 0 ? projects[0] : null;
  }

  /**
   * Auto-link commit to activity by time window (±30 min)
   */
  private static async autoLinkToActivity(userId: number, commit: Commit): Promise<any | null> {
    // Find activities where commit falls within time window
    const thirtyMinutes = 30 * 60 * 1000;
    const commitTime = new Date(commit.timestamp).getTime();
    const minTime = new Date(commitTime - thirtyMinutes);
    const maxTime = new Date(commitTime + thirtyMinutes);

    const activities = await getDatabase()('code_activities')
      .select('*')
      .from('code_activities')
      .where({ user_id: userId })
      .andWhere('start_time', '<=', maxTime)
      .andWhere('end_time', '>=', minTime);

    // Return closest match by comparing timestamps in memory
    if (activities.length === 0) return null;

    activities.sort((a: any, b: any) => {
      const aDiff = Math.abs(new Date(a.start_time).getTime() - commitTime);
      const bDiff = Math.abs(new Date(b.start_time).getTime() - commitTime);
      return aDiff - bDiff;
    });

    return activities[0];
  }

  /**
   * Update activity denormalized commit stats
   */
  private static async updateActivityStats(activityId: number): Promise<void> {
    // Calculate commit stats for activity
    const stats = await getDatabase()
      .select(
        getDatabase().raw('COUNT(*) as total_commits'),
        getDatabase().raw('COALESCE(SUM(files_changed), 0) as total_files_changed'),
        getDatabase().raw('COALESCE(SUM(additions), 0) as total_additions'),
        getDatabase().raw('COALESCE(SUM(deletions), 0) as total_deletions')
      )
      .from('commits')
      .where({ linked_code_activity_id: activityId })
      .first();

    // Update activity with denormalized stats
    if (stats) {
      const statsData: any = {};
      if (stats.total_commits !== undefined) {
        statsData.linked_commits_count = stats.total_commits || 0;
      }
      if (stats.total_files_changed !== undefined) {
        statsData.total_files_changed = stats.total_files_changed || 0;
      }
      if (stats.total_additions !== undefined) {
        statsData.total_additions = stats.total_additions || 0;
      }
      if (stats.total_deletions !== undefined) {
        statsData.total_deletions = stats.total_deletions || 0;
      }
      await CodeActivityModel.update(activityId, statsData);
    }
  }

  /**
   * Get commits with optional filtering
   */
  static async getCommits(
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
    let query = getDatabase()('commits')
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
   * Get commits for a specific repository
   */
  static async getByRepository(
    userId: number,
    repositoryId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Commit[]> {
    return CommitModel.findByUserAndRepositoryId(userId, repositoryId, limit, offset);
  }

  /**
   * Get commits for a specific project
   */
  static async getByProject(
    userId: number,
    projectId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Commit[]> {
    return CommitModel.findByUserAndProjectId(userId, projectId, limit, offset);
  }

  /**
   * Get commits linked to an activity with statistics
   */
  static async getByActivityWithStats(userId: number, activityId: number): Promise<{
    activity: any;
    commits: Commit[];
    stats: {
      total_commits: number;
      total_files_changed: number;
      total_additions: number;
      total_deletions: number;
      branches_touched: string[];
    };
  }> {
    const activity = await CodeActivityModel.findById(activityId);
    if (!activity || activity.user_id !== userId) {
      throw AppErrors.notFound('Activity not found');
    }

    const commits = await CommitModel.findByActivityId(activityId);

    const stats = {
      total_commits: commits.length,
      total_files_changed: commits.reduce((sum, c) => sum + (c.files_changed || 0), 0),
      total_additions: commits.reduce((sum, c) => sum + (c.additions || 0), 0),
      total_deletions: commits.reduce((sum, c) => sum + (c.deletions || 0), 0),
      branches_touched: [...new Set(commits.map(c => c.branch))],
    };

    return { activity, commits, stats };
  }

  /**
   * Get analytics dashboard data
   */
  static async getAnalytics(
    userId: number,
    filters: {
      from?: Date;
      to?: Date;
      project_id?: number;
      granularity?: 'daily' | 'weekly' | 'monthly';
    } = {}
  ): Promise<any> {
    const from = filters.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const to = filters.to || new Date();

    let baseQuery = getDatabase()
      .select('*')
      .from('commits')
      .where({ user_id: userId })
      .andWhere('timestamp', '>=', from)
      .andWhere('timestamp', '<=', to);

    if (filters.project_id) {
      baseQuery = baseQuery.andWhere('project_id', filters.project_id);
    }

    // Fetch all commits in range
    const allCommits: any[] = await baseQuery.clone();

    // Summary statistics - computed from all commits
    const uniqueRepos = new Set(allCommits.map(c => c.repository_id));
    const summary = {
      total_commits: allCommits.length,
      total_repositories: uniqueRepos.size,
      total_files_changed: allCommits.reduce((sum, c) => sum + (c.files_changed || 0), 0),
      total_additions: allCommits.reduce((sum, c) => sum + (c.additions || 0), 0),
      total_deletions: allCommits.reduce((sum, c) => sum + (c.deletions || 0), 0),
      average_commits_per_day: 0,
    };

    const daysDiff = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    summary.average_commits_per_day = daysDiff > 0 ? parseFloat((summary.total_commits / daysDiff).toFixed(1)) : 0;

    // By date - aggregate in memory
    const byDateMap: Record<string, any> = {};
    allCommits.forEach(c => {
      const dateKey = new Date(c.timestamp).toISOString().split('T')[0];
      if (!byDateMap[dateKey]) {
        byDateMap[dateKey] = {
          date: dateKey,
          commits: 0,
          files_changed: 0,
          additions: 0,
          deletions: 0,
        };
      }
      byDateMap[dateKey].commits++;
      byDateMap[dateKey].files_changed += c.files_changed || 0;
      byDateMap[dateKey].additions += c.additions || 0;
      byDateMap[dateKey].deletions += c.deletions || 0;
    });
    const byDate = Object.values(byDateMap).sort((a: any, b: any) => b.date.localeCompare(a.date));

    // By repository
    const byRepoMap: Record<number, any> = {};
    allCommits.forEach(c => {
      if (!byRepoMap[c.repository_id]) {
        byRepoMap[c.repository_id] = {
          repository_id: c.repository_id,
          repo_name: c.repo_name || 'Unknown',
          commits: 0,
          files_changed: 0,
        };
      }
      byRepoMap[c.repository_id].commits++;
      byRepoMap[c.repository_id].files_changed += c.files_changed || 0;
    });
    const byRepository = Object.values(byRepoMap);

    // By project
    const byProjectMap: Record<number | string, any> = {};
    allCommits.forEach(c => {
      if (c.project_id) {
        const key = c.project_id;
        if (!byProjectMap[key]) {
          byProjectMap[key] = {
            project_id: c.project_id,
            project_name: 'Unknown',
            commits: 0,
            repositories: new Set(),
          };
        }
        byProjectMap[key].commits++;
        byProjectMap[key].repositories.add(c.repository_id);
      }
    });
    const byProject = Object.values(byProjectMap).map((p: any) => ({
      ...p,
      repositories: p.repositories.size,
    }));

    // By branch
    const byBranchMap: Record<string, any> = {};
    allCommits.forEach(c => {
      if (!byBranchMap[c.branch]) {
        byBranchMap[c.branch] = {
          branch: c.branch,
          commits: 0,
          files_changed: 0,
        };
      }
      byBranchMap[c.branch].commits++;
      byBranchMap[c.branch].files_changed += c.files_changed || 0;
    });
    const byBranch = Object.values(byBranchMap)
      .sort((a: any, b: any) => b.commits - a.commits);

    // Linked to activities
    const linkedCommits = allCommits.filter(c => c.linked_code_activity_id !== null);
    const linkedStats = {
      total_commits: allCommits.length,
      linked: linkedCommits.length,
      unlinked: allCommits.length - linkedCommits.length,
    };

    return {
      period: { from, to },
      summary,
      by_date: byDate,
      by_repository: byRepository,
      by_project: byProject,
      by_branch: byBranch,
      linked_to_activities: {
        total_commits: linkedStats.total_commits,
        percentage: linkedStats.total_commits > 0
          ? parseFloat(((linkedStats.linked / linkedStats.total_commits) * 100).toFixed(1))
          : 0,
        unlinked_commits: linkedStats.unlinked,
      },
    };
  }

  /**
   * Get single commit
   */
  static async getById(userId: number, commitId: number): Promise<Commit | null> {
    const commit = await CommitModel.findByUserAndId(userId, commitId);
    return commit || null;
  }
}
