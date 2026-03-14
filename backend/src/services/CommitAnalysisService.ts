/**
 * Service for analyzing commit messages and categorizing commits
 * Detects work type from message patterns and applies heuristic tags
 */

import { getDatabase } from '../config/database';
import { Commit } from '../types/index';
import { CommitModel } from '../models/Commit';

export class CommitAnalysisService {
  // Pattern matchers for detecting commit types from message prefixes
  private static readonly TYPE_PATTERNS = {
    feature: [/^feat:?/, /^feature:/, /^add:/, /^new:/i],
    bugfix: [/^fix:?/, /^bug:?/, /^hotfix:/, /^patch:/i],
    refactor: [/^refactor:/, /^refactoring:/, /^cleanup:/, /^reorg:/i],
    docs: [/^docs:/, /^doc:/, /^documentation:/i],
    test: [/^test:/, /^tests:/, /^testing:/i],
    chore: [/^chore:/, /^build:/, /^ci:/, /^deps:/i],
  };

  /**
   * Analyze a single commit and return its type and tags
   */
  static async analyzeCommit(commit: Commit): Promise<{
    commit_type: string;
    commit_tags: string[];
  }> {
    if (!commit.message) {
      return {
        commit_type: 'other',
        commit_tags: [],
      };
    }

    const message = commit.message.toLowerCase();
    let commitType = 'other';
    const tags: Set<string> = new Set();

    // Detect type from message patterns
    for (const [type, patterns] of Object.entries(this.TYPE_PATTERNS)) {
      if (patterns.some((p) => p.test(message))) {
        commitType = type;
        break;
      }
    }

    // Add tags based on heuristics
    if (commit.files_changed && commit.files_changed > 50) {
      tags.add('large-change');
    }
    if (commit.additions && commit.additions > 500) {
      tags.add('major-additions');
    }
    if (commit.deletions && commit.deletions > 500) {
      tags.add('major-deletions');
    }

    return {
      commit_type: commitType,
      commit_tags: Array.from(tags),
    };
  }

  /**
   * Analyze all unanalyzed commits for a user
   * Returns the count of analyzed commits
   */
  static async analyzeUserCommits(userId: number, limit: number = 100): Promise<number> {
    const commits = await CommitModel.findUnanalyzed(userId, limit);
    let analyzed = 0;

    for (const commit of commits) {
      const analysis = await this.analyzeCommit(commit);
      await CommitModel.updateAnalysis(commit.id, {
        commit_type: analysis.commit_type,
        commit_tags: analysis.commit_tags,
        analyzed_at: new Date(),
      });
      analyzed++;
    }

    return analyzed;
  }

  /**
   * Get statistics about analyzed commits for a user
   * Optionally filtered by date range
   */
  static async getAnalysisStats(
    userId: number,
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    byType: Record<string, number>;
    byTag: Record<string, number>;
    totalAnalyzed: number;
  }> {
    let query = getDatabase()('commits')
      .select('commit_type', 'commit_tags')
      .where({ user_id: userId })
      .whereNotNull('analyzed_at');

    if (startDate) {
      query = query.andWhere('timestamp', '>=', startDate);
    }
    if (endDate) {
      query = query.andWhere('timestamp', '<=', endDate);
    }

    const commits = await query;

    const byType: Record<string, number> = {};
    const byTag: Record<string, number> = {};

    for (const commit of commits) {
      const type = commit.commit_type || 'other';
      byType[type] = (byType[type] || 0) + 1;

      if (commit.commit_tags && Array.isArray(commit.commit_tags)) {
        for (const tag of commit.commit_tags) {
          byTag[tag] = (byTag[tag] || 0) + 1;
        }
      }
    }

    return {
      byType,
      byTag,
      totalAnalyzed: commits.length,
    };
  }
}
