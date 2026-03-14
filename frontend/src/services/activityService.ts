/**
 * Activity service
 * Handles activity CRUD operations
 */

import api from './api';
import type { Activity, CodeActivity, ApiResponse } from '../types';

interface ActivityFilters {
  category?: string;
  limit?: number;
  offset?: number;
  start_date?: string;
  end_date?: string;
}

interface CodeActivityFilters {
  project_id?: number;
  status?: string;
  limit?: number;
  offset?: number;
}

class ActivityService {
  /**
   * Get all activities
   */
  async getActivities(filters: ActivityFilters = {}): Promise<Activity[]> {
    try {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      params.append('limit', String(filters.limit || 50));
      params.append('offset', String(filters.offset || 0));

      const response = await api.get<ApiResponse<Activity[]>>(
        `/activities?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch activities');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch activities'
      );
    }
  }

  /**
   * Get activity by ID
   */
  async getActivity(activityId: number): Promise<Activity> {
    try {
      const response = await api.get<ApiResponse<Activity>>(
        `/activities/${activityId}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch activity');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch activity'
      );
    }
  }

  /**
   * Create new activity
   */
  async createActivity(activityData: Partial<Activity>): Promise<Activity> {
    try {
      const response = await api.post<ApiResponse<Activity>>('/activities', activityData);

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create activity');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to create activity'
      );
    }
  }

  /**
   * Update activity
   */
  async updateActivity(activityId: number, activityData: Partial<Activity>): Promise<Activity> {
    try {
      const response = await api.put<ApiResponse<Activity>>(
        `/activities/${activityId}`,
        activityData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update activity');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to update activity'
      );
    }
  }

  /**
   * Delete activity
   */
  async deleteActivity(activityId: number): Promise<void> {
    try {
      const response = await api.delete<ApiResponse<null>>(
        `/activities/${activityId}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete activity');
      }
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to delete activity'
      );
    }
  }

  /**
   * Get all code activities
   */
  async getCodeActivities(filters: CodeActivityFilters = {}): Promise<CodeActivity[]> {
    try {
      const params = new URLSearchParams();
      if (filters.project_id) params.append('project_id', String(filters.project_id));
      if (filters.status) params.append('status', filters.status);
      params.append('limit', String(filters.limit || 50));
      params.append('offset', String(filters.offset || 0));

      const response = await api.get<ApiResponse<CodeActivity[]>>(
        `/code-activities?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch code activities');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch code activities'
      );
    }
  }

  /**
   * Get code activity by ID
   */
  async getCodeActivity(activityId: number): Promise<CodeActivity> {
    try {
      const response = await api.get<ApiResponse<CodeActivity>>(
        `/code-activities/${activityId}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch code activity');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch code activity'
      );
    }
  }

  /**
   * Create new code activity
   */
  async createCodeActivity(activityData: Partial<CodeActivity>): Promise<CodeActivity> {
    try {
      const response = await api.post<ApiResponse<CodeActivity>>(
        '/code-activities',
        activityData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create code activity');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to create code activity'
      );
    }
  }

  /**
   * Update code activity
   */
  async updateCodeActivity(
    activityId: number,
    activityData: Partial<CodeActivity>
  ): Promise<CodeActivity> {
    try {
      const response = await api.put<ApiResponse<CodeActivity>>(
        `/code-activities/${activityId}`,
        activityData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update code activity');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to update code activity'
      );
    }
  }

  /**
   * Delete code activity
   */
  async deleteCodeActivity(activityId: number): Promise<void> {
    try {
      const response = await api.delete<ApiResponse<null>>(
        `/code-activities/${activityId}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete code activity');
      }
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to delete code activity'
      );
    }
  }
}

export default new ActivityService();
