import { ContextTools } from '../../../src/tools/context';
import { TimerManager } from '../../../src/state/timer-manager';

describe('ContextTools', () => {
  let contextTools: ContextTools;
  let timerManager: TimerManager;

  beforeEach(() => {
    timerManager = new TimerManager();
    contextTools = new ContextTools(timerManager);
  });

  describe('getCurrentContext', () => {
    it('should return empty context when no activity is running', async () => {
      const result = await contextTools.getCurrentContext();

      expect(result).toEqual({ context: {} });
    });

    it('should return empty context initially', async () => {
      const context = await contextTools.getCurrentContext();

      expect(context.context).toEqual({});
      expect(context.context.active_activity).toBeUndefined();
    });

    it('should return active activity when one is running', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_activity).toBeDefined();
      expect(result.context.active_activity?.id).toBe('activity-1');
    });

    it('should return activity with start_time as ISO string', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_activity?.start_time).toBeDefined();
      expect(typeof result.context.active_activity?.start_time).toBe('string');
      // Verify it's a valid ISO string
      expect(() => new Date(result.context.active_activity?.start_time || '')).not.toThrow();
    });

    it('should return elapsed_minutes in active activity', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_activity?.elapsed_minutes).toBeDefined();
      expect(typeof result.context.active_activity?.elapsed_minutes).toBe('number');
    });

    it('should return elapsed_minutes >= 0', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_activity?.elapsed_minutes).toBeGreaterThanOrEqual(0);
    });

    it('should return correct activity id', async () => {
      timerManager.start('activity-123', 'task-456');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_activity?.id).toBe('activity-123');
    });

    it('should return no project or task in basic context', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_project).toBeUndefined();
      expect(result.context.active_task).toBeUndefined();
    });

    it('should return context with only active_activity when one is running', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(Object.keys(result.context)).toContain('active_activity');
      expect(Object.keys(result.context)).not.toContain('active_project');
      expect(Object.keys(result.context)).not.toContain('active_task');
    });

    it('should return elapsed_minutes close to 0 immediately after start', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result.context.active_activity?.elapsed_minutes).toBeLessThan(0.1);
    });

    it('should return different elapsed_minutes values over time', async () => {
      timerManager.start('activity-1', 'task-1');

      const result1 = await contextTools.getCurrentContext();
      const elapsed1 = result1.context.active_activity?.elapsed_minutes ?? 0;

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 500));

      const result2 = await contextTools.getCurrentContext();
      const elapsed2 = result2.context.active_activity?.elapsed_minutes ?? 0;

      expect(elapsed2).toBeGreaterThan(elapsed1);
    });

    it('should return accurate elapsed time after 1 second', async () => {
      timerManager.start('activity-1', 'task-1');

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const result = await contextTools.getCurrentContext();
      const elapsed = result.context.active_activity?.elapsed_minutes ?? 0;

      // 1 second = 0.01666... minutes, so should be close to 0.017
      expect(elapsed).toBeGreaterThanOrEqual(0.01);
      expect(elapsed).toBeLessThan(0.05);
    });

    it('should return accurate elapsed time after 2 seconds', async () => {
      timerManager.start('activity-1', 'task-1');

      await new Promise((resolve) => setTimeout(resolve, 2000));

      const result = await contextTools.getCurrentContext();
      const elapsed = result.context.active_activity?.elapsed_minutes ?? 0;

      // 2 seconds = 0.03333... minutes
      expect(elapsed).toBeGreaterThanOrEqual(0.03);
      expect(elapsed).toBeLessThan(0.1);
    });

    it('should return empty context after activity is stopped', async () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');

      const result = await contextTools.getCurrentContext();

      expect(result).toEqual({ context: {} });
      expect(result.context.active_activity).toBeUndefined();
    });

    it('should not affect timer state when getting context', async () => {
      timerManager.start('activity-1', 'task-1');

      const result1 = await contextTools.getCurrentContext();
      const result2 = await contextTools.getCurrentContext();

      expect(timerManager.isRunning('activity-1')).toBe(true);
      expect(result1.context.active_activity?.id).toBe(result2.context.active_activity?.id);
    });

    it('should return consistent activity id across multiple calls', async () => {
      timerManager.start('activity-xyz', 'task-abc');

      const result1 = await contextTools.getCurrentContext();
      const result2 = await contextTools.getCurrentContext();

      expect(result1.context.active_activity?.id).toBe('activity-xyz');
      expect(result2.context.active_activity?.id).toBe('activity-xyz');
      expect(result1.context.active_activity?.id).toBe(result2.context.active_activity?.id);
    });

    it('should return ISO string with proper date format', async () => {
      const now = new Date();
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();
      const startTime = result.context.active_activity?.start_time;

      expect(startTime).toBeDefined();
      const parsedDate = new Date(startTime || '');
      expect(parsedDate.getTime()).toBeGreaterThanOrEqual(now.getTime() - 100);
    });

    it('should handle rapid successive calls', async () => {
      timerManager.start('activity-1', 'task-1');

      const results = await Promise.all([
        contextTools.getCurrentContext(),
        contextTools.getCurrentContext(),
        contextTools.getCurrentContext(),
      ]);

      expect(results).toHaveLength(3);
      results.forEach((result) => {
        expect(result.context.active_activity?.id).toBe('activity-1');
      });
    });

    it('should return rounded elapsed_minutes', async () => {
      timerManager.start('activity-1', 'task-1');

      await new Promise((resolve) => setTimeout(resolve, 500));

      const result = await contextTools.getCurrentContext();
      const elapsed = result.context.active_activity?.elapsed_minutes ?? 0;

      const decimalPlaces = elapsed.toString().split('.')[1]?.length ?? 0;
      expect(decimalPlaces).toBeLessThanOrEqual(2);
    });

    it('should return valid structure with all required fields', async () => {
      timerManager.start('activity-1', 'task-1');

      const result = await contextTools.getCurrentContext();

      expect(result).toHaveProperty('context');
      expect(result.context).toHaveProperty('active_activity');
      expect(result.context.active_activity).toHaveProperty('id');
      expect(result.context.active_activity).toHaveProperty('start_time');
      expect(result.context.active_activity).toHaveProperty('elapsed_minutes');
    });

    it('should handle switching between activities', async () => {
      // Start activity 1
      timerManager.start('activity-1', 'task-1');
      const result1 = await contextTools.getCurrentContext();
      expect(result1.context.active_activity?.id).toBe('activity-1');

      // Switch to activity 2
      timerManager.start('activity-2', 'task-2');
      const result2 = await contextTools.getCurrentContext();
      expect(result2.context.active_activity?.id).toBe('activity-2');
    });

    it('should return consistent elapsed time increment', async () => {
      timerManager.start('activity-1', 'task-1');

      const result1 = await contextTools.getCurrentContext();
      const elapsed1 = result1.context.active_activity?.elapsed_minutes ?? 0;

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const result2 = await contextTools.getCurrentContext();
      const elapsed2 = result2.context.active_activity?.elapsed_minutes ?? 0;

      const increment = elapsed2 - elapsed1;
      // 1 second = ~0.0167 minutes
      expect(increment).toBeGreaterThanOrEqual(0.01);
      expect(increment).toBeLessThan(0.05);
    });
  });

  describe('integration scenarios', () => {
    it('should track activity lifecycle through context', async () => {
      // Initial: no activity
      let context = await contextTools.getCurrentContext();
      expect(context.context).toEqual({});

      // Start activity
      timerManager.start('activity-1', 'task-1');
      context = await contextTools.getCurrentContext();
      expect(context.context.active_activity?.id).toBe('activity-1');
      const elapsedAfterStart = context.context.active_activity?.elapsed_minutes ?? 0;

      // Wait
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check progress
      context = await contextTools.getCurrentContext();
      const elapsedAfterWait = context.context.active_activity?.elapsed_minutes ?? 0;
      expect(elapsedAfterWait).toBeGreaterThan(elapsedAfterStart);

      // Stop activity
      timerManager.stop('activity-1');
      context = await contextTools.getCurrentContext();
      expect(context.context).toEqual({});
    });

    it('should handle multiple sequential activities', async () => {
      // Activity 1
      timerManager.start('activity-1', 'task-1');
      let context = await contextTools.getCurrentContext();
      expect(context.context.active_activity?.id).toBe('activity-1');

      timerManager.stop('activity-1');
      context = await contextTools.getCurrentContext();
      expect(context.context).toEqual({});

      // Activity 2
      timerManager.start('activity-2', 'task-2');
      context = await contextTools.getCurrentContext();
      expect(context.context.active_activity?.id).toBe('activity-2');

      timerManager.stop('activity-2');
      context = await contextTools.getCurrentContext();
      expect(context.context).toEqual({});
    });

    it('should monitor time accumulation over activity duration', async () => {
      timerManager.start('activity-1', 'task-1');

      const measurements: number[] = [];

      for (let i = 0; i < 3; i++) {
        const result = await contextTools.getCurrentContext();
        measurements.push(result.context.active_activity?.elapsed_minutes ?? 0);
        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      // Verify time is increasing
      for (let i = 1; i < measurements.length; i++) {
        expect(measurements[i]).toBeGreaterThanOrEqual(measurements[i - 1]);
      }

      // Verify total elapsed time is significant
      expect(measurements[measurements.length - 1]).toBeGreaterThan(0.005);
    });
  });
});
