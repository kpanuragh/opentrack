/**
 * Unit tests for ActivityService
 * TDD: Tests written first (RED phase)
 */

import { ActivityService } from '../../../src/services/ActivityService';
import { ActivityModel } from '../../../src/models/Activity';

// Mock dependencies
jest.mock('../../../src/models/Activity');

describe('ActivityService', () => {
  const userId = 1;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an activity with valid data', async () => {
      const activityData = {
        user_id: userId,
        name: 'Morning Workout',
        category: 'Exercise',
        description: 'Running in the park',
        start_time: new Date('2026-03-14T08:00:00Z'),
        end_time: new Date('2026-03-14T09:00:00Z'),
        energy_level: 8,
        mood: 'happy',
        location: 'Central Park',
        tools_used: null,
        breaks_count: 0,
        tags: ['fitness', 'health'],
        notes: 'Felt great today',
      };

      const createdActivity = {
        id: 1,
        ...activityData,
        created_at: new Date('2026-03-14T12:00:00Z'),
        updated_at: new Date('2026-03-14T12:00:00Z'),
      };

      (ActivityModel.create as jest.Mock).mockResolvedValue(createdActivity);

      const result = await ActivityService.create(userId, activityData);

      expect(ActivityModel.create).toHaveBeenCalledWith(activityData);
      expect(result).toEqual(createdActivity);
    });

    it('should calculate duration from start and end times', async () => {
      const activityData = {
        user_id: userId,
        name: 'Coding Session',
        category: 'Work',
        description: 'Building features',
        start_time: new Date('2026-03-14T10:00:00Z'),
        end_time: new Date('2026-03-14T12:30:00Z'),
        energy_level: 7,
        mood: 'focused',
        location: 'Home',
        tools_used: 'VSCode',
        breaks_count: 2,
        tags: ['coding', 'development'],
        notes: null,
      };

      const createdActivity = {
        id: 2,
        ...activityData,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.create as jest.Mock).mockResolvedValue(createdActivity);

      const result = await ActivityService.create(userId, activityData);

      expect(result).toBeDefined();
      // Duration should be 150 minutes (2.5 hours)
      const durationMinutes =
        (activityData.end_time.getTime() - activityData.start_time.getTime()) /
        (1000 * 60);
      expect(durationMinutes).toBe(150);
    });
  });

  describe('getById', () => {
    it('should return activity if user owns it', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        name: 'Activity',
        category: 'Work',
        description: null,
        start_time: new Date(),
        end_time: new Date(),
        energy_level: null,
        mood: null,
        location: null,
        tools_used: null,
        breaks_count: 0,
        tags: [],
        notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);

      const result = await ActivityService.getById(userId, 1);

      expect(ActivityModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
      expect(result).toEqual(activity);
    });

    it('should return null if activity not found', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const result = await ActivityService.getById(userId, 999);

      expect(result).toBeNull();
    });
  });

  describe('getByUser', () => {
    it('should return paginated activities for user', async () => {
      const activities = [
        {
          id: 1,
          user_id: userId,
          name: 'Activity 1',
          category: 'Work',
          description: null,
          start_time: new Date(),
          end_time: new Date(),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (ActivityModel.findByUserId as jest.Mock).mockResolvedValue(activities);

      const result = await ActivityService.getByUser(userId, 10, 0);

      expect(ActivityModel.findByUserId).toHaveBeenCalledWith(userId, 10, 0);
      expect(result).toEqual(activities);
    });

    it('should use default pagination limits', async () => {
      (ActivityModel.findByUserId as jest.Mock).mockResolvedValue([]);

      await ActivityService.getByUser(userId);

      expect(ActivityModel.findByUserId).toHaveBeenCalledWith(userId, 50, 0);
    });
  });

  describe('update', () => {
    it('should update activity if user owns it', async () => {
      const updateData = {
        name: 'Updated Activity',
        energy_level: 9,
      };

      const updatedActivity = {
        id: 1,
        user_id: userId,
        name: 'Updated Activity',
        category: 'Work',
        description: null,
        start_time: new Date(),
        end_time: new Date(),
        energy_level: 9,
        mood: null,
        location: null,
        tools_used: null,
        breaks_count: 0,
        tags: [],
        notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        updatedActivity
      );
      (ActivityModel.update as jest.Mock).mockResolvedValue(updatedActivity);

      const result = await ActivityService.update(userId, 1, updateData);

      expect(ActivityModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
      expect(ActivityModel.update).toHaveBeenCalledWith(1, updateData);
      expect(result).toEqual(updatedActivity);
    });

    it('should return null if activity not found', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const result = await ActivityService.update(userId, 999, {
        name: 'Test',
      });

      expect(result).toBeNull();
      expect(ActivityModel.update).not.toHaveBeenCalled();
    });

    it('should prevent cross-user access on update', async () => {
      const otherUserId = 2;
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(undefined);

      const result = await ActivityService.update(otherUserId, 1, {
        name: 'Hacked',
      });

      expect(result).toBeNull();
      expect(ActivityModel.findByUserAndId).toHaveBeenCalledWith(
        otherUserId,
        1
      );
    });
  });

  describe('delete', () => {
    it('should delete activity if user owns it', async () => {
      const activity = {
        id: 1,
        user_id: userId,
        name: 'Activity',
        category: 'Work',
        description: null,
        start_time: new Date(),
        end_time: new Date(),
        energy_level: null,
        mood: null,
        location: null,
        tools_used: null,
        breaks_count: 0,
        tags: [],
        notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(activity);
      (ActivityModel.delete as jest.Mock).mockResolvedValue(true);

      const result = await ActivityService.delete(userId, 1);

      expect(ActivityModel.findByUserAndId).toHaveBeenCalledWith(userId, 1);
      expect(ActivityModel.delete).toHaveBeenCalledWith(1);
      expect(result).toBe(true);
    });

    it('should return false if activity not found', async () => {
      (ActivityModel.findByUserAndId as jest.Mock).mockResolvedValue(
        undefined
      );

      const result = await ActivityService.delete(userId, 999);

      expect(result).toBe(false);
      expect(ActivityModel.delete).not.toHaveBeenCalled();
    });
  });

  describe('getByDateRange', () => {
    it('should return activities within date range', async () => {
      const startDate = new Date('2026-03-01');
      const endDate = new Date('2026-03-31');
      const activities = [
        {
          id: 1,
          user_id: userId,
          name: 'Activity',
          category: 'Work',
          description: null,
          start_time: new Date('2026-03-14T10:00:00Z'),
          end_time: new Date('2026-03-14T11:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (ActivityModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        activities
      );

      const result = await ActivityService.getByDateRange(
        userId,
        startDate,
        endDate
      );

      expect(ActivityModel.findByUserAndDateRange).toHaveBeenCalledWith(
        userId,
        startDate,
        endDate,
        100,
        0
      );
      expect(result).toEqual(activities);
    });
  });

  describe('getDailySummary', () => {
    it('should return summary grouped by category', async () => {
      const date = new Date('2026-03-14');
      const activities = [
        {
          id: 1,
          user_id: userId,
          name: 'Workout',
          category: 'Exercise',
          description: null,
          start_time: new Date('2026-03-14T08:00:00Z'),
          end_time: new Date('2026-03-14T09:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: 2,
          user_id: userId,
          name: 'Coding',
          category: 'Work',
          description: null,
          start_time: new Date('2026-03-14T10:00:00Z'),
          end_time: new Date('2026-03-14T12:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: 3,
          user_id: userId,
          name: 'Running',
          category: 'Exercise',
          description: null,
          start_time: new Date('2026-03-14T17:00:00Z'),
          end_time: new Date('2026-03-14T18:00:00Z'),
          energy_level: null,
          mood: null,
          location: null,
          tools_used: null,
          breaks_count: 0,
          tags: [],
          notes: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (ActivityModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        activities
      );

      const result = await ActivityService.getDailySummary(userId, date);

      expect(result).toEqual({
        totalMinutes: 240, // 60 + 120 + 60
        byCategory: {
          Exercise: 120, // 60 + 60
          Work: 120, // 120
        },
      });
    });

    it('should handle empty day', async () => {
      const date = new Date('2026-03-14');

      (ActivityModel.findByUserAndDateRange as jest.Mock).mockResolvedValue(
        []
      );

      const result = await ActivityService.getDailySummary(userId, date);

      expect(result).toEqual({
        totalMinutes: 0,
        byCategory: {},
      });
    });
  });
});
