import { ActivityTools } from '../../../src/tools/activities';
import { APIClient } from '../../../src/client/api-client';
import { TimerManager } from '../../../src/state/timer-manager';
import { ValidationError } from '../../../src/utils/errors';
import { Activity } from '../../../src/types';

// Mock the APIClient
jest.mock('../../../src/client/api-client');

describe('ActivityTools', () => {
  let activityTools: ActivityTools;
  let mockApiClient: jest.Mocked<APIClient>;
  let timerManager: TimerManager;

  const mockActivity: Activity = {
    id: 'activity-1',
    taskId: 'task-1',
    type: 'task_work',
    startTime: '2026-03-14T10:00:00Z',
    notes: 'Implementing feature',
    createdAt: '2026-03-14T10:00:00Z',
    updatedAt: '2026-03-14T10:00:00Z',
  };

  const mockActivity2: Activity = {
    id: 'activity-2',
    taskId: 'task-1',
    type: 'task_work',
    startTime: '2026-03-14T11:00:00Z',
    endTime: '2026-03-14T12:00:00Z',
    duration: 60,
    createdAt: '2026-03-14T11:00:00Z',
    updatedAt: '2026-03-14T12:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    timerManager = new TimerManager();
    mockApiClient = new APIClient({
      baseURL: 'http://localhost:3000',
      token: 'test-token',
      timeout: 5000,
    }) as jest.Mocked<APIClient>;
    activityTools = new ActivityTools(mockApiClient, timerManager);
  });

  describe('startActivity', () => {
    it('should create activity and start timer successfully', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await activityTools.startActivity('task-1', 'Working on feature');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/tasks/task-1/activities',
        { description: 'Working on feature' },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
      expect(result.activity.id).toBe('activity-1');
    });

    it('should start timer with activity ID and task ID', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await activityTools.startActivity('task-1', 'Working on feature');

      expect(timerManager.isRunning('activity-1')).toBe(true);
      const activeActivity = timerManager.getActiveActivity();
      expect(activeActivity?.activity_id).toBe('activity-1');
      expect(activeActivity?.task_id).toBe('task-1');
    });

    it('should trim whitespace from taskId and description', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await activityTools.startActivity('  task-1  ', '  Working on feature  ');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/tasks/task-1/activities',
        { description: 'Working on feature' },
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if taskId is not a string', async () => {
      await expect(
        activityTools.startActivity(123 as unknown, 'Working')
      ).rejects.toThrow('Task ID must be a non-empty string');
    });

    it('should throw ValidationError if taskId is null', async () => {
      await expect(
        activityTools.startActivity(null as unknown, 'Working')
      ).rejects.toThrow('Task ID must be a non-empty string');
    });

    it('should throw ValidationError if taskId is empty', async () => {
      await expect(
        activityTools.startActivity('', 'Working')
      ).rejects.toThrow('Task ID must be a non-empty string');
    });

    it('should throw ValidationError if taskId is whitespace only', async () => {
      await expect(
        activityTools.startActivity('   ', 'Working')
      ).rejects.toThrow('Task ID must be a non-empty string');
    });

    it('should throw ValidationError if description is not a string', async () => {
      await expect(
        activityTools.startActivity('task-1', 123 as unknown)
      ).rejects.toThrow('Description must be a non-empty string');
    });

    it('should throw ValidationError if description is null', async () => {
      await expect(
        activityTools.startActivity('task-1', null as unknown)
      ).rejects.toThrow('Description must be a non-empty string');
    });

    it('should throw ValidationError if description is empty', async () => {
      await expect(
        activityTools.startActivity('task-1', '')
      ).rejects.toThrow('Description must be a non-empty string');
    });

    it('should throw ValidationError if description is whitespace only', async () => {
      await expect(
        activityTools.startActivity('task-1', '   ')
      ).rejects.toThrow('Description must be a non-empty string');
    });

    it('should not start timer if API call fails', async () => {
      (mockApiClient.post as jest.Mock).mockRejectedValueOnce(
        new ValidationError('API error')
      );

      await expect(
        activityTools.startActivity('task-1', 'Working')
      ).rejects.toThrow('API error');

      expect(timerManager.isRunning('activity-1')).toBe(false);
    });

    it('should only start timer after successful API call', async () => {
      expect(timerManager.isRunning('activity-1')).toBe(false);

      const mockResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await activityTools.startActivity('task-1', 'Working');

      expect(result.activity.id).toBe('activity-1');
      expect(timerManager.isRunning('activity-1')).toBe(true);
    });
  });

  describe('logActivityUpdate', () => {
    it('should log update successfully', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.patch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const changes = { status: 'in-progress' };
      const result = await activityTools.logActivityUpdate('activity-1', changes);

      expect(mockApiClient.patch).toHaveBeenCalledWith(
        '/activities/activity-1',
        { updates: [changes] },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should keep timer running after update', async () => {
      // First start an activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      expect(timerManager.isRunning('activity-1')).toBe(true);

      // Then log an update
      const mockUpdateResponse = { activity: mockActivity };
      (mockApiClient.patch as jest.Mock).mockResolvedValueOnce(mockUpdateResponse);

      await activityTools.logActivityUpdate('activity-1', { status: 'in-progress' });

      // Timer should still be running
      expect(timerManager.isRunning('activity-1')).toBe(true);
    });

    it('should trim whitespace from activityId', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.patch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const changes = { status: 'in-progress' };
      await activityTools.logActivityUpdate('  activity-1  ', changes);

      expect(mockApiClient.patch).toHaveBeenCalledWith(
        '/activities/activity-1',
        { updates: [changes] },
        { mapErrors: true }
      );
    });

    it('should wrap changes in updates array', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.patch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const changes = { status: 'in-progress', notes: 'Updated notes' };
      await activityTools.logActivityUpdate('activity-1', changes);

      expect(mockApiClient.patch).toHaveBeenCalledWith(
        '/activities/activity-1',
        { updates: [changes] },
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if activityId is not a string', async () => {
      await expect(
        activityTools.logActivityUpdate(123 as unknown, { status: 'active' })
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if activityId is null', async () => {
      await expect(
        activityTools.logActivityUpdate(null as unknown, { status: 'active' })
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if activityId is empty', async () => {
      await expect(
        activityTools.logActivityUpdate('', { status: 'active' })
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if activityId is whitespace only', async () => {
      await expect(
        activityTools.logActivityUpdate('   ', { status: 'active' })
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if changes is not an object', async () => {
      await expect(
        activityTools.logActivityUpdate('activity-1', 'not an object' as unknown)
      ).rejects.toThrow('Changes must be an object');
    });

    it('should throw ValidationError if changes is null', async () => {
      await expect(
        activityTools.logActivityUpdate('activity-1', null as unknown)
      ).rejects.toThrow('Changes must be an object');
    });

    it('should throw ValidationError if changes is undefined', async () => {
      await expect(
        activityTools.logActivityUpdate('activity-1', undefined as unknown)
      ).rejects.toThrow('Changes must be an object');
    });

    it('should accept empty object as changes', async () => {
      const mockResponse = { activity: mockActivity };
      (mockApiClient.patch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await activityTools.logActivityUpdate('activity-1', {});

      expect(mockApiClient.patch).toHaveBeenCalledWith(
        '/activities/activity-1',
        { updates: [{}] },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('endActivity', () => {
    it('should end activity and stop timer successfully', async () => {
      // First start an activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      expect(timerManager.isRunning('activity-1')).toBe(true);

      // Then end the activity
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      const result = await activityTools.endActivity('activity-1');

      expect(result).toEqual(mockEndResponse);
      expect(timerManager.isRunning('activity-1')).toBe(false);
    });

    it('should send elapsed_minutes in request', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // Wait a bit so elapsed time is measurable
      await new Promise((resolve) => setTimeout(resolve, 500));

      // End activity
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      await activityTools.endActivity('activity-1');

      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      const payload = callArgs[1];

      expect(payload.duration_minutes).toBeDefined();
      expect(typeof payload.duration_minutes).toBe('number');
      expect(payload.duration_minutes).toBeGreaterThanOrEqual(0);
    });

    it('should throw ValidationError if timer is not running', async () => {
      await expect(
        activityTools.endActivity('activity-1')
      ).rejects.toThrow('Activity activity-1 is not currently running or timer not found');
    });

    it('should throw ValidationError if trying to end different activity', async () => {
      // Start activity-1
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // Try to end activity-2
      await expect(
        activityTools.endActivity('activity-2')
      ).rejects.toThrow('Activity activity-2 is not currently running or timer not found');
    });

    it('should include commit hashes if provided', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // End with commits
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      const commits = ['abc123', 'def456'];
      await activityTools.endActivity('activity-1', commits);

      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      const payload = callArgs[1];

      expect(payload.commits).toEqual(commits);
    });

    it('should filter out empty commit hashes', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // End with some empty commits
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      const commits = ['abc123', '', '   ', 'def456'];
      await activityTools.endActivity('activity-1', commits);

      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      const payload = callArgs[1];

      expect(payload.commits).toEqual(['abc123', 'def456']);
    });

    it('should include final notes if provided', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // End with notes
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      const notes = 'Completed feature implementation';
      await activityTools.endActivity('activity-1', undefined, notes);

      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      const payload = callArgs[1];

      expect(payload.notes).toBe(notes);
    });

    it('should not include notes if empty string', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // End with empty notes
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      await activityTools.endActivity('activity-1', undefined, '   ');

      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      const payload = callArgs[1];

      expect(payload.notes).toBeUndefined();
    });

    it('should throw ValidationError if commitHashes is not an array', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      await expect(
        activityTools.endActivity('activity-1', 'not an array' as unknown)
      ).rejects.toThrow('Commit hashes must be an array of strings');
    });

    it('should throw ValidationError if finalNotes is not a string', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      await expect(
        activityTools.endActivity('activity-1', undefined, 123 as unknown)
      ).rejects.toThrow('Final notes must be a string');
    });

    it('should trim whitespace from activityId', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Working');

      // End with whitespace in ID
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);

      await activityTools.endActivity('  activity-1  ');

      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      expect(callArgs[0]).toBe('/activities/activity-1/end');
    });

    it('should throw ValidationError if activityId is not a string', async () => {
      await expect(
        activityTools.endActivity(123 as unknown)
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if activityId is null', async () => {
      await expect(
        activityTools.endActivity(null as unknown)
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if activityId is empty', async () => {
      await expect(
        activityTools.endActivity('')
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should throw ValidationError if activityId is whitespace only', async () => {
      await expect(
        activityTools.endActivity('   ')
      ).rejects.toThrow('Activity ID must be a non-empty string');
    });

    it('should handle multiple activities sequentially', async () => {
      // Start and end first activity
      const mockStartResponse1 = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse1);
      await activityTools.startActivity('task-1', 'Working on feature 1');

      const mockEndResponse1 = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse1);
      await activityTools.endActivity('activity-1');

      expect(timerManager.isRunning('activity-1')).toBe(false);

      // Start second activity
      const mockActivity3: Activity = {
        id: 'activity-3',
        taskId: 'task-2',
        type: 'task_work',
        startTime: '2026-03-14T13:00:00Z',
        createdAt: '2026-03-14T13:00:00Z',
        updatedAt: '2026-03-14T13:00:00Z',
      };

      const mockStartResponse2 = { activity: mockActivity3 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse2);
      await activityTools.startActivity('task-2', 'Working on feature 2');

      expect(timerManager.isRunning('activity-3')).toBe(true);
      expect(timerManager.isRunning('activity-1')).toBe(false);
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete activity lifecycle', async () => {
      // 1. Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      const startResult = await activityTools.startActivity('task-1', 'Implementation work');

      expect(startResult.activity.id).toBe('activity-1');
      expect(timerManager.isRunning('activity-1')).toBe(true);

      // 2. Log update
      const mockUpdateResponse = { activity: mockActivity };
      (mockApiClient.patch as jest.Mock).mockResolvedValueOnce(mockUpdateResponse);
      const updateResult = await activityTools.logActivityUpdate('activity-1', {
        status: 'in-progress',
      });

      expect(timerManager.isRunning('activity-1')).toBe(true);

      // 3. End activity
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);
      const endResult = await activityTools.endActivity(
        'activity-1',
        ['abc123', 'def456'],
        'Completed implementation'
      );

      expect(timerManager.isRunning('activity-1')).toBe(false);
    });

    it('should maintain timer accuracy during activity lifecycle', async () => {
      // Start activity
      const mockStartResponse = { activity: mockActivity };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockStartResponse);
      await activityTools.startActivity('task-1', 'Work');

      // Wait for some time
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check elapsed time before ending
      const elapsedBefore = timerManager.getElapsedMinutes('activity-1');
      expect(elapsedBefore).toBeGreaterThanOrEqual(0.01);

      // End activity
      const mockEndResponse = { activity: mockActivity2 };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockEndResponse);
      await activityTools.endActivity('activity-1');

      // Check that elapsed time from timer was sent to API
      const callArgs = (mockApiClient.post as jest.Mock).mock.calls[1];
      const payload = callArgs[1];
      expect(payload.duration_minutes).toBeGreaterThanOrEqual(0.01);
    });
  });
});
