/**
 * Analytics service
 * Handles analytics and insights API calls
 */

import api from './api';
import type { ApiResponse } from '../types';

class AnalyticsService {
  /**
   * Get contribution heatmap data
   */
  async getContributionHeatmap(startDate?: string, endDate?: string): Promise<any> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const response = await api.get<ApiResponse<any>>(
        `/analytics/heatmap?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch heatmap data');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch heatmap data'
      );
    }
  }

  /**
   * Get commits by day of week
   */
  async getCommitsByDayOfWeek(): Promise<any> {
    try {
      const response = await api.get<ApiResponse<any>>(
        '/analytics/commits-by-day-of-week'
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch commits by day');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch commits by day'
      );
    }
  }

  /**
   * Get commits by hour of day
   */
  async getCommitsByHourOfDay(): Promise<any> {
    try {
      const response = await api.get<ApiResponse<any>>(
        '/analytics/commits-by-hour-of-day'
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch commits by hour');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch commits by hour'
      );
    }
  }

  /**
   * Get work sessions
   */
  async getWorkSessions(startDate?: string, endDate?: string): Promise<any> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const response = await api.get<ApiResponse<any>>(
        `/analytics/work-sessions?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch work sessions');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch work sessions'
      );
    }
  }

  /**
   * Get commit analysis
   */
  async getCommitAnalysis(startDate?: string, endDate?: string): Promise<any> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const response = await api.get<ApiResponse<any>>(
        `/analysis/commit-analysis?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch commit analysis');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch commit analysis'
      );
    }
  }

  /**
   * Get dashboard stats
   */
  async getDashboardStats(): Promise<any> {
    try {
      const response = await api.get<ApiResponse<any>>(
        '/analytics/dashboard-stats'
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch dashboard stats');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch dashboard stats'
      );
    }
  }
}

export default new AnalyticsService();
