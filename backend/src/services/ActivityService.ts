/**
 * Activity service
 * Business logic for activity CRUD operations and analytics
 */

import { Activity } from '../types/index';
import { ActivityModel } from '../models/Activity';
import { AppErrors } from '../utils/AppError';

export interface DailySummary {
  totalMinutes: number;
  byCategory: Record<string, number>;
}

/**
 * ActivityService - Handles all activity business logic
 */
export class ActivityService {
  /**
   * Create a new activity
   * @param userId - ID of the user creating the activity
   * @param data - Activity data (without id, created_at, updated_at)
   * @returns Created activity
   * @throws AppError if creation fails
   */
  static async create(
    userId: number,
    data: Omit<Activity, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Activity> {
    // Validate that user_id matches
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create activity for another user');
    }

    // Create activity in database
    const activity = await ActivityModel.create(data);

    return activity;
  }

  /**
   * Get activity by ID (user-scoped)
   * @param userId - ID of the user requesting the activity
   * @param id - ID of the activity to retrieve
   * @returns Activity if found and belongs to user, null otherwise
   */
  static async getById(userId: number, id: number): Promise<Activity | null> {
    const activity = await ActivityModel.findByUserAndId(userId, id);
    return activity || null;
  }

  /**
   * Get all activities for a user with pagination
   * @param userId - ID of the user
   * @param limit - Number of activities to return (default 50)
   * @param offset - Number of activities to skip (default 0)
   * @returns Array of activities
   */
  static async getByUser(
    userId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Activity[]> {
    return ActivityModel.findByUserId(userId, limit, offset);
  }

  /**
   * Get activities by category for a user
   * @param userId - ID of the user
   * @param category - Activity category to filter by
   * @param limit - Number of activities to return (default 50)
   * @param offset - Number of activities to skip (default 0)
   * @returns Array of activities
   */
  static async getByCategory(
    userId: number,
    category: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Activity[]> {
    return ActivityModel.findByUserAndCategory(userId, category, limit, offset);
  }

  /**
   * Get activities within a date range for a user
   * @param userId - ID of the user
   * @param startDate - Start of date range
   * @param endDate - End of date range
   * @param limit - Number of activities to return (default 100)
   * @param offset - Number of activities to skip (default 0)
   * @returns Array of activities
   */
  static async getByDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Activity[]> {
    return ActivityModel.findByUserAndDateRange(
      userId,
      startDate,
      endDate,
      limit,
      offset
    );
  }

  /**
   * Get activities by category and date range
   * @param userId - ID of the user
   * @param category - Activity category to filter by
   * @param startDate - Start of date range
   * @param endDate - End of date range
   * @param limit - Number of activities to return (default 100)
   * @param offset - Number of activities to skip (default 0)
   * @returns Array of activities
   */
  static async getByCategoryAndDateRange(
    userId: number,
    category: string,
    startDate: Date,
    endDate: Date,
    limit: number = 100,
    offset: number = 0
  ): Promise<Activity[]> {
    return ActivityModel.findByUserCategoryAndDateRange(
      userId,
      category,
      startDate,
      endDate,
      limit,
      offset
    );
  }

  /**
   * Update an activity (user-scoped)
   * @param userId - ID of the user updating the activity
   * @param id - ID of the activity to update
   * @param data - Partial activity data to update
   * @returns Updated activity if found and belongs to user, null otherwise
   */
  static async update(
    userId: number,
    id: number,
    data: Partial<Omit<Activity, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Activity | null> {
    // Verify user owns this activity
    const existing = await ActivityModel.findByUserAndId(userId, id);
    if (!existing) {
      return null;
    }

    // Prevent user from changing another user's activity
    if (data.user_id && data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot change activity owner');
    }

    // Update activity
    const updated = await ActivityModel.update(id, data);
    return updated || null;
  }

  /**
   * Delete an activity (user-scoped)
   * @param userId - ID of the user deleting the activity
   * @param id - ID of the activity to delete
   * @returns true if deleted, false if not found or not owned by user
   */
  static async delete(userId: number, id: number): Promise<boolean> {
    // Verify user owns this activity
    const existing = await ActivityModel.findByUserAndId(userId, id);
    if (!existing) {
      return false;
    }

    // Delete activity
    return ActivityModel.delete(id);
  }

  /**
   * Get daily summary of activities grouped by category
   * @param userId - ID of the user
   * @param date - Date to get summary for (defaults to today)
   * @returns Object with totalMinutes and breakdown by category
   */
  static async getDailySummary(
    userId: number,
    date: Date
  ): Promise<DailySummary> {
    // Calculate start and end of day in UTC
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Get all activities for this day
    const activities = await ActivityModel.findByUserAndDateRange(
      userId,
      startOfDay,
      endOfDay,
      1000,
      0
    );

    // Calculate total minutes and group by category
    let totalMinutes = 0;
    const byCategory: Record<string, number> = {};

    for (const activity of activities) {
      const durationMs =
        new Date(activity.end_time).getTime() -
        new Date(activity.start_time).getTime();
      const durationMinutes = Math.round(durationMs / (1000 * 60));

      totalMinutes += durationMinutes;

      if (!byCategory[activity.category]) {
        byCategory[activity.category] = 0;
      }
      byCategory[activity.category] += durationMinutes;
    }

    return {
      totalMinutes,
      byCategory,
    };
  }
}
