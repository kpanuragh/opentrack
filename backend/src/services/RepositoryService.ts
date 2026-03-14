/**
 * Repository service
 * Business logic for repository management, discovery, and integrations
 */

import { Repository } from '../types/index';
import { RepositoryModel } from '../models/Repository';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';
import * as fs from 'fs';
import * as path from 'path';

export class RepositoryService {
  /**
   * Create a new repository
   */
  static async create(
    userId: number,
    data: Omit<Repository, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Repository> {
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create repository for another user');
    }

    // Check for duplicate repo_name per user
    const existing = await RepositoryModel.findByUserAndRepoName(userId, data.repo_name);
    if (existing) {
      throw AppErrors.conflict(`Repository '${data.repo_name}' already exists for this user`);
    }

    return RepositoryModel.create(data);
  }

  /**
   * Get repository by ID (user-scoped)
   */
  static async getById(userId: number, id: number): Promise<Repository | undefined> {
    return RepositoryModel.findByUserAndId(userId, id);
  }

  /**
   * Get all repositories for user with filters
   */
  static async getByUser(
    userId: number,
    filters: {
      is_active?: boolean;
      provider?: string;
      project_id?: number;
    } = {},
    limit: number = 50,
    offset: number = 0
  ): Promise<Repository[]> {
    return RepositoryModel.findByUserWithFilters(userId, filters, limit, offset);
  }

  /**
   * Update repository
   */
  static async update(
    userId: number,
    id: number,
    data: Partial<Omit<Repository, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Repository | undefined> {
    // Verify user owns this repository
    const existing = await this.getById(userId, id);
    if (!existing) return undefined;

    // Prevent changing user_id
    if (data.user_id && data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot change repository owner');
    }

    return RepositoryModel.update(id, data);
  }

  /**
   * Delete repository (soft delete)
   */
  static async delete(userId: number, id: number): Promise<boolean> {
    const existing = await this.getById(userId, id);
    if (!existing) return false;

    // Soft delete by setting is_active=false
    const updated = await RepositoryModel.update(id, { is_active: false });
    return !!updated;
  }

  /**
   * Discover local git repositories by scanning directory
   */
  static async discoverLocal(scanPath: string = process.env.HOME || '/home'): Promise<Array<{
    repo_name: string;
    local_path: string;
    provider: string;
    commit_count: number;
  }>> {
    const discovered = [];

    try {
      // Recursively scan for .git directories (limit depth to 3 levels)
      const findGitRepos = (dir: string, depth: number = 0, maxDepth: number = 3): string[] => {
        const repos: string[] = [];

        if (depth > maxDepth || !fs.existsSync(dir)) {
          return repos;
        }

        try {
          const items = fs.readdirSync(dir);
          for (const item of items) {
            if (item === '.git') {
              repos.push(dir);
            } else if (!item.startsWith('.')) {
              const fullPath = path.join(dir, item);
              const stat = fs.statSync(fullPath, { throwIfNoEntry: false });
              if (stat?.isDirectory()) {
                repos.push(...findGitRepos(fullPath, depth + 1, maxDepth));
              }
            }
          }
        } catch (err) {
          // Skip directories without read permission
        }

        return repos;
      };

      const gitDirs = findGitRepos(scanPath);

      // Extract repo info from each directory
      for (const gitDir of gitDirs) {
        const repoPath = path.dirname(gitDir);
        const repoName = path.basename(repoPath);

        // Get commit count using git rev-list
        try {
          const commitCount = await this.getCommitCount(repoPath);
          discovered.push({
            repo_name: repoName,
            local_path: repoPath,
            provider: 'local',
            commit_count: commitCount,
          });
        } catch (err) {
          // Skip if unable to read repo
        }
      }
    } catch (err) {
      throw AppErrors.internalServer('Failed to discover repositories');
    }

    return discovered;
  }

  /**
   * Get commit count from a git repository
   */
  private static async getCommitCount(repoPath: string): Promise<number> {
    // Note: In production, use proper git library (simple-git)
    // For MVP, return estimate based on .git/objects size
    const gitDir = path.join(repoPath, '.git');
    if (!fs.existsSync(gitDir)) return 0;

    const objectsDir = path.join(gitDir, 'objects');
    if (!fs.existsSync(objectsDir)) return 0;

    let count = 0;
    const dirs = fs.readdirSync(objectsDir);
    for (const dir of dirs) {
      if (dir.length === 2 && /^[0-9a-f]{2}$/.test(dir)) {
        const objectPath = path.join(objectsDir, dir);
        const objects = fs.readdirSync(objectPath);
        count += objects.length;
      }
    }

    return count;
  }

  /**
   * Get available git integrations
   */
  static getAvailableIntegrations(): Array<{
    provider: string;
    name: string;
    auth_url?: string;
    is_connected: boolean;
  }> {
    return [
      {
        provider: 'github',
        name: 'GitHub',
        auth_url: `https://github.com/login/oauth/authorize?client_id=${process.env.GITHUB_CLIENT_ID || 'demo'}&scope=repo`,
        is_connected: false,
      },
      {
        provider: 'gitlab',
        name: 'GitLab',
        auth_url: `https://gitlab.com/oauth/authorize?client_id=${process.env.GITLAB_CLIENT_ID || 'demo'}&response_type=code&scope=api`,
        is_connected: false,
      },
      {
        provider: 'bitbucket',
        name: 'Bitbucket',
        auth_url: `https://bitbucket.org/site/oauth2/authorize?client_id=${process.env.BITBUCKET_CLIENT_ID || 'demo'}&response_type=code`,
        is_connected: false,
      },
    ];
  }

  /**
   * Connect to a git provider (OAuth callback handler)
   */
  static async connectIntegration(
    userId: number,
    provider: string,
    authCode: string
  ): Promise<{
    provider: string;
    connected: boolean;
    repositories?: Array<{ name: string; url: string }>;
  }> {
    // In production, exchange auth_code for access_token
    // Then fetch repositories from provider API
    // For MVP, return mock data

    if (provider === 'github') {
      return {
        provider: 'github',
        connected: true,
        repositories: [
          { name: 'sample-repo-1', url: 'https://github.com/user/sample-repo-1' },
          { name: 'sample-repo-2', url: 'https://github.com/user/sample-repo-2' },
        ],
      };
    } else if (provider === 'gitlab') {
      return {
        provider: 'gitlab',
        connected: true,
        repositories: [
          { name: 'gitlab-project-1', url: 'https://gitlab.com/user/gitlab-project-1' },
        ],
      };
    } else if (provider === 'bitbucket') {
      return {
        provider: 'bitbucket',
        connected: true,
        repositories: [
          { name: 'bitbucket-repo-1', url: 'https://bitbucket.org/user/bitbucket-repo-1' },
        ],
      };
    }

    throw AppErrors.badRequest(`Unsupported provider: ${provider}`);
  }

  /**
   * Sync repository (placeholder for CommitService)
   * Returns sync summary (actual sync handled by CommitService)
   */
  static async getSyncSummary(userId: number, repositoryId: number) {
    const repo = await this.getById(userId, repositoryId);
    if (!repo) return null;

    // Placeholder - actual implementation in CommitService
    return {
      repository_id: repositoryId,
      synced_at: new Date(),
      new_commits_count: 0,
      commits_linked_to_project: 0,
      commits_linked_to_activities: 0,
      errors: [],
    };
  }
}
