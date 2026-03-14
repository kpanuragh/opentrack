/**
 * Finance service
 * Handles finance CRUD operations and summaries
 */

import api from './api';
import type { Finance, ApiResponse } from '../types';

interface FinanceFilters {
  type?: 'expense' | 'income';
  category?: string;
  limit?: number;
  offset?: number;
  start_date?: string;
  end_date?: string;
}

class FinanceService {
  /**
   * Get all finances
   */
  async getFinances(filters: FinanceFilters = {}): Promise<Finance[]> {
    try {
      const params = new URLSearchParams();
      if (filters.type) params.append('type', filters.type);
      if (filters.category) params.append('category', filters.category);
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      params.append('limit', String(filters.limit || 50));
      params.append('offset', String(filters.offset || 0));

      const response = await api.get<ApiResponse<Finance[]>>(
        `/finances?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch finances');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch finances'
      );
    }
  }

  /**
   * Get finance by ID
   */
  async getFinance(financeId: number): Promise<Finance> {
    try {
      const response = await api.get<ApiResponse<Finance>>(
        `/finances/${financeId}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch finance');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch finance'
      );
    }
  }

  /**
   * Create new finance entry
   */
  async createFinance(financeData: Partial<Finance>): Promise<Finance> {
    try {
      const response = await api.post<ApiResponse<Finance>>('/finances', financeData);

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create finance entry');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to create finance entry'
      );
    }
  }

  /**
   * Update finance entry
   */
  async updateFinance(financeId: number, financeData: Partial<Finance>): Promise<Finance> {
    try {
      const response = await api.put<ApiResponse<Finance>>(
        `/finances/${financeId}`,
        financeData
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update finance entry');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to update finance entry'
      );
    }
  }

  /**
   * Delete finance entry
   */
  async deleteFinance(financeId: number): Promise<void> {
    try {
      const response = await api.delete<ApiResponse<null>>(
        `/finances/${financeId}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete finance entry');
      }
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to delete finance entry'
      );
    }
  }

  /**
   * Get finance summary
   */
  async getSummary(startDate?: string, endDate?: string): Promise<any> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const response = await api.get<ApiResponse<any>>(
        `/finances/summary?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch summary');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch summary'
      );
    }
  }

  /**
   * Get daily summary
   */
  async getDailySummary(date: string): Promise<any> {
    try {
      const response = await api.get<ApiResponse<any>>(
        `/finances/daily-summary?date=${date}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch daily summary');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch daily summary'
      );
    }
  }

  /**
   * Get category breakdown
   */
  async getCategoryBreakdown(startDate?: string, endDate?: string): Promise<any> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const response = await api.get<ApiResponse<any>>(
        `/finances/category-breakdown?${params.toString()}`
      );

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch category breakdown');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Failed to fetch category breakdown'
      );
    }
  }
}

export default new FinanceService();
