/// <reference types="jest" />

/**
 * Unit tests for CommitAnalysisService
 * Tests pattern matching, type detection, and statistics generation
 */

import { CommitAnalysisService } from '../../../src/services/CommitAnalysisService';
import { CommitModel } from '../../../src/models/Commit';
import { Commit } from '../../../src/types/index';

jest.mock('../../../src/models/Commit');

// Mock database module
const mockQueryBuilder = {
  select: jest.fn(function () {
    return this;
  }),
  where: jest.fn(function () {
    return this;
  }),
  andWhere: jest.fn(function () {
    return this;
  }),
  whereNotNull: jest.fn(function () {
    return this;
  }),
};

jest.mock('../../../src/config/database', () => ({
  getDatabase: jest.fn(() => {
    return jest.fn(() => mockQueryBuilder);
  }),
}));

describe('CommitAnalysisService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('analyzeCommit', () => {
    it('should detect feature commits from "feat:" prefix', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'feat: add new user authentication',
        files_changed: 5,
        additions: 100,
        deletions: 10,
        author_name: 'John',
        author_email: 'john@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('feature');
      expect(result.commit_tags).toEqual([]);
    });

    it('should detect bugfix commits from "fix:" prefix', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'fix: resolve user login issue',
        files_changed: 2,
        additions: 20,
        deletions: 5,
        author_name: 'Jane',
        author_email: 'jane@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('bugfix');
      expect(result.commit_tags).toEqual([]);
    });

    it('should detect refactor commits', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'refactor: simplify auth module',
        files_changed: 10,
        additions: 50,
        deletions: 60,
        author_name: 'Bob',
        author_email: 'bob@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('refactor');
      expect(result.commit_tags).toEqual([]);
    });

    it('should detect docs commits', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'docs: update README',
        files_changed: 1,
        additions: 50,
        deletions: 10,
        author_name: 'Carol',
        author_email: 'carol@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('docs');
      expect(result.commit_tags).toEqual([]);
    });

    it('should detect test commits', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'test: add unit tests for auth',
        files_changed: 3,
        additions: 150,
        deletions: 0,
        author_name: 'Dave',
        author_email: 'dave@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('test');
      expect(result.commit_tags).toEqual([]);
    });

    it('should detect chore commits', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'chore: update dependencies',
        files_changed: 2,
        additions: 10,
        deletions: 5,
        author_name: 'Eve',
        author_email: 'eve@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('chore');
      expect(result.commit_tags).toEqual([]);
    });

    it('should classify messages without recognized prefixes as "other"', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'made some changes',
        files_changed: 5,
        additions: 100,
        deletions: 20,
        author_name: 'Frank',
        author_email: 'frank@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('other');
      expect(result.commit_tags).toEqual([]);
    });

    it('should handle null message gracefully', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: null,
        files_changed: 5,
        additions: 100,
        deletions: 20,
        author_name: 'George',
        author_email: 'george@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('other');
      expect(result.commit_tags).toEqual([]);
    });

    it('should add "large-change" tag when files_changed > 50', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'feat: large refactoring',
        files_changed: 75,
        additions: 100,
        deletions: 50,
        author_name: 'Henry',
        author_email: 'henry@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('feature');
      expect(result.commit_tags).toContain('large-change');
    });

    it('should add "major-additions" tag when additions > 500', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'feat: add large feature',
        files_changed: 20,
        additions: 750,
        deletions: 50,
        author_name: 'Ivy',
        author_email: 'ivy@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('feature');
      expect(result.commit_tags).toContain('major-additions');
    });

    it('should add "major-deletions" tag when deletions > 500', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'refactor: remove deprecated code',
        files_changed: 30,
        additions: 50,
        deletions: 800,
        author_name: 'Jack',
        author_email: 'jack@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('refactor');
      expect(result.commit_tags).toContain('major-deletions');
    });

    it('should apply multiple tags when appropriate', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'feat: complete rewrite',
        files_changed: 100,
        additions: 1000,
        deletions: 600,
        author_name: 'Kate',
        author_email: 'kate@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('feature');
      expect(result.commit_tags).toContain('large-change');
      expect(result.commit_tags).toContain('major-additions');
      expect(result.commit_tags).toContain('major-deletions');
      expect(result.commit_tags.length).toBe(3);
    });

    it('should be case-insensitive for message detection', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'FEAT: uppercase feature',
        files_changed: 5,
        additions: 100,
        deletions: 20,
        author_name: 'Leo',
        author_email: 'leo@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('feature');
      expect(result.commit_tags).toEqual([]);
    });

    it('should detect "hotfix:" prefix as bugfix', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'hotfix: critical database issue',
        files_changed: 1,
        additions: 5,
        deletions: 2,
        author_name: 'Mike',
        author_email: 'mike@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('bugfix');
    });

    it('should detect "build:" prefix as chore', async () => {
      const commit: Commit = {
        id: 1,
        user_id: 1,
        project_id: null,
        repository_id: 1,
        commit_hash: 'abc123',
        branch: 'main',
        message: 'build: update webpack config',
        files_changed: 2,
        additions: 30,
        deletions: 10,
        author_name: 'Nina',
        author_email: 'nina@example.com',
        timestamp: new Date(),
        linked_code_activity_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await CommitAnalysisService.analyzeCommit(commit);

      expect(result.commit_type).toBe('chore');
    });
  });

  describe('analyzeUserCommits', () => {
    it('should analyze all unanalyzed commits for user', async () => {
      const mockCommits: Commit[] = [
        {
          id: 1,
          user_id: 1,
          project_id: null,
          repository_id: 1,
          commit_hash: 'abc123',
          branch: 'main',
          message: 'feat: feature 1',
          files_changed: 5,
          additions: 100,
          deletions: 10,
          author_name: 'John',
          author_email: 'john@example.com',
          timestamp: new Date(),
          linked_code_activity_id: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: 2,
          user_id: 1,
          project_id: null,
          repository_id: 1,
          commit_hash: 'def456',
          branch: 'main',
          message: 'fix: bug fix',
          files_changed: 2,
          additions: 20,
          deletions: 5,
          author_name: 'Jane',
          author_email: 'jane@example.com',
          timestamp: new Date(),
          linked_code_activity_id: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (CommitModel.findUnanalyzed as jest.Mock).mockResolvedValue(mockCommits);
      (CommitModel.updateAnalysis as jest.Mock).mockResolvedValue({});

      const analyzed = await CommitAnalysisService.analyzeUserCommits(1, 100);

      expect(analyzed).toBe(2);
      expect(CommitModel.findUnanalyzed).toHaveBeenCalledWith(1, 100);
      expect(CommitModel.updateAnalysis).toHaveBeenCalledTimes(2);
    });

    it('should use custom limit when provided', async () => {
      (CommitModel.findUnanalyzed as jest.Mock).mockResolvedValue([]);
      (CommitModel.updateAnalysis as jest.Mock).mockResolvedValue({});

      await CommitAnalysisService.analyzeUserCommits(1, 50);

      expect(CommitModel.findUnanalyzed).toHaveBeenCalledWith(1, 50);
    });

    it('should handle empty commit list', async () => {
      (CommitModel.findUnanalyzed as jest.Mock).mockResolvedValue([]);

      const analyzed = await CommitAnalysisService.analyzeUserCommits(1, 100);

      expect(analyzed).toBe(0);
      expect(CommitModel.updateAnalysis).not.toHaveBeenCalled();
    });
  });

  describe('getAnalysisStats', () => {
    it('should calculate statistics for analyzed commits', async () => {
      // Create a mock query builder that returns commits when awaited
      const mockQuery = {
        select: jest.fn(function () {
          return this;
        }),
        where: jest.fn(function () {
          return this;
        }),
        andWhere: jest.fn(function () {
          return this;
        }),
        whereNotNull: jest.fn(function () {
          return this;
        }),
        // Make it thenable/awaitable
        then: jest.fn((onFulfilled: any) => {
          const commits = [
            { commit_type: 'feature', commit_tags: [] },
            { commit_type: 'feature', commit_tags: [] },
            { commit_type: 'bugfix', commit_tags: ['major-additions'] },
            { commit_type: 'other', commit_tags: ['large-change'] },
          ];
          return Promise.resolve(onFulfilled ? onFulfilled(commits) : commits);
        }),
      };

      // Update the mock to use this query builder
      const { getDatabase } = require('../../../src/config/database');
      (getDatabase as jest.Mock).mockReturnValue(() => mockQuery);

      const stats = await CommitAnalysisService.getAnalysisStats(1);

      expect(stats).toHaveProperty('byType');
      expect(stats).toHaveProperty('byTag');
      expect(stats).toHaveProperty('totalAnalyzed');
      expect(stats.byType['feature']).toBe(2);
      expect(stats.byType['bugfix']).toBe(1);
      expect(stats.byType['other']).toBe(1);
      expect(stats.byTag['major-additions']).toBe(1);
      expect(stats.byTag['large-change']).toBe(1);
      expect(stats.totalAnalyzed).toBe(4);
    });

    it('should handle date range filtering', async () => {
      const mockQuery = {
        select: jest.fn(function () {
          return this;
        }),
        where: jest.fn(function () {
          return this;
        }),
        andWhere: jest.fn(function () {
          return this;
        }),
        whereNotNull: jest.fn(function () {
          return this;
        }),
        then: jest.fn((onFulfilled: any) => {
          return Promise.resolve(onFulfilled ? onFulfilled([]) : []);
        }),
      };

      const { getDatabase } = require('../../../src/config/database');
      (getDatabase as jest.Mock).mockReturnValue(() => mockQuery);

      const startDate = new Date('2026-01-01');
      const endDate = new Date('2026-12-31');

      const stats = await CommitAnalysisService.getAnalysisStats(1, startDate, endDate);

      expect(stats.totalAnalyzed).toBe(0);
      expect(mockQuery.andWhere).toHaveBeenCalled();
    });
  });
});
