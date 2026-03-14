/**
 * Commit service
 * Handles commit-related API calls
 */

import api from './api';
import type { Commit, Repository, ApiResponse } from '../types';

interface CommitFilters {
  repository_id?: number;
  branch?: string;
  limit?: number;
  offset?: number;
  start_date?: string;
  end_date?: string;
}

class CommitService {
  /**
   * Get all commits
   */
  async getCommits(filters: CommitFilters = {}): Promise<Commit[]> {
    try {
      const params = new URLSearchParams();
      if (filters.repository_id) params.append('repository_id', String(filters.repository_id));
      if (filters.branch) params.append('branch', filters.branch);
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      params.append('limit', String(filters.limit || 50));
      params.append('offset', String(filters.offset || 0));

      const response = await api.get<ApiResponse<Commit[]>>(
        `/commits?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch commits');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch commits'
      );
    }
  }

  /**
   * Get commit by ID
   */
  async getCommit(commitId: number): Promise<Commit> {
    try {
      const response = await api.get<ApiResponse<Commit>>(
        `/commits/${commitId}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch commit');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch commit'
      );
    }
  }

  /**
   * Get all repositories
   */
  async getRepositories(): Promise<Repository[]> {
    try {
      const response = await api.get<ApiResponse<Repository[]>>(
        '/repositories'
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch repositories');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch repositories'
      );
    }
  }

  /**
   * Get repository by ID
   */
  async getRepository(repositoryId: number): Promise<Repository> {
    try {
      const response = await api.get<ApiResponse<Repository>>(
        `/repositories/${repositoryId}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch repository');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch repository'
      );
    }
  }

  /**
   * Create new repository
   */
  async createRepository(repoData: Partial<Repository>): Promise<Repository> {
    try {
      const response = await api.post<ApiResponse<Repository>>(
        '/repositories',
        repoData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create repository');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to create repository'
      );
    }
  }

  /**
   * Update repository
   */
  async updateRepository(
    repositoryId: number,
    repoData: Partial<Repository>
  ): Promise<Repository> {
    try {
      const response = await api.put<ApiResponse<Repository>>(
        `/repositories/${repositoryId}`,
        repoData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update repository');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to update repository'
      );
    }
  }

  /**
   * Delete repository
   */
  async deleteRepository(repositoryId: number): Promise<void> {
    try {
      const response = await api.delete<ApiResponse<null>>(
        `/repositories/${repositoryId}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete repository');
      }
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to delete repository'
      );
    }
  }
}

export default new CommitService();
