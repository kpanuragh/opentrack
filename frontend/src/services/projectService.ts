/**
 * Project service
 * Handles project CRUD operations
 */

import api from './api';
import type { Project, ApiResponse } from '../types';

interface ProjectFilters {
  status?: string;
  is_billable?: boolean;
  limit?: number;
  offset?: number;
}

class ProjectService {
  /**
   * Get all projects for current user
   */
  async getProjects(filters: ProjectFilters = {}): Promise<Project[]> {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.is_billable !== undefined) params.append('is_billable', String(filters.is_billable));
      params.append('limit', String(filters.limit || 50));
      params.append('offset', String(filters.offset || 0));

      const response = await api.get<ApiResponse<Project[]>>(
        `/projects?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch projects');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch projects'
      );
    }
  }

  /**
   * Get project by ID
   */
  async getProject(projectId: number): Promise<Project> {
    try {
      const response = await api.get<ApiResponse<Project>>(
        `/projects/${projectId}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch project');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch project'
      );
    }
  }

  /**
   * Create new project
   */
  async createProject(projectData: Partial<Project>): Promise<Project> {
    try {
      const response = await api.post<ApiResponse<Project>>('/projects', projectData);

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create project');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to create project'
      );
    }
  }

  /**
   * Update project
   */
  async updateProject(projectId: number, projectData: Partial<Project>): Promise<Project> {
    try {
      const response = await api.put<ApiResponse<Project>>(
        `/projects/${projectId}`,
        projectData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update project');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to update project'
      );
    }
  }

  /**
   * Delete project
   */
  async deleteProject(projectId: number): Promise<void> {
    try {
      const response = await api.delete<ApiResponse<null>>(
        `/projects/${projectId}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete project');
      }
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to delete project'
      );
    }
  }

  /**
   * Get project expenses
   */
  async getProjectExpenses(projectId: number): Promise<any> {
    try {
      const response = await api.get<ApiResponse<any>>(
        `/projects/${projectId}/expenses`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch expenses');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch expenses'
      );
    }
  }

  /**
   * Get project budget summary
   */
  async getProjectBudgetSummary(projectId: number): Promise<any> {
    try {
      const response = await api.get<ApiResponse<any>>(
        `/projects/${projectId}/budget-summary`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch budget summary');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch budget summary'
      );
    }
  }
}

export default new ProjectService();
