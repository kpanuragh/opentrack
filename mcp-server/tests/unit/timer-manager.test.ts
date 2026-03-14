import { TimerManager, TimerData } from '../../src/state/timer-manager';

describe('TimerManager', () => {
  let timerManager: TimerManager;

  beforeEach(() => {
    timerManager = new TimerManager();
  });

  describe('start', () => {
    it('should start a timer and return TimerData', () => {
      const result = timerManager.start('activity-1', 'task-1');

      expect(result).toBeDefined();
      expect(result.activity_id).toBe('activity-1');
      expect(result.task_id).toBe('task-1');
      expect(result.start_time).toBeInstanceOf(Date);
      expect(result.elapsed_minutes).toBe(0);
    });

    it('should update activeTimer property', () => {
      timerManager.start('activity-1', 'task-1');

      const activeTimer = (timerManager as any).activeTimer;
      expect(activeTimer).toBeDefined();
      expect(activeTimer.activity_id).toBe('activity-1');
      expect(activeTimer.task_id).toBe('task-1');
    });

    it('should stop previous timer if one is active', () => {
      timerManager.start('activity-1', 'task-1');
      const firstTimer = timerManager.start('activity-2', 'task-2');

      expect(timerManager.isRunning('activity-1')).toBe(false);
      expect(timerManager.isRunning('activity-2')).toBe(true);
    });

    it('should store stopped timer in history', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.start('activity-2', 'task-2');

      const history = (timerManager as any).history;
      expect(history.has('activity-1')).toBe(true);
    });
  });

  describe('stop', () => {
    it('should stop running timer and return elapsed minutes', () => {
      timerManager.start('activity-1', 'task-1');
      const result = timerManager.stop('activity-1');

      expect(result).toBeDefined();
      expect(result?.elapsed_minutes).toBeGreaterThanOrEqual(0);
      expect(typeof result?.elapsed_minutes).toBe('number');
    });

    it('should return null if no timer is running', () => {
      const result = timerManager.stop('activity-1');

      expect(result).toBeNull();
    });

    it('should return null if stopping different activity than running', () => {
      timerManager.start('activity-1', 'task-1');
      const result = timerManager.stop('activity-2');

      expect(result).toBeNull();
    });

    it('should clear activeTimer after stop', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');

      const activeTimer = (timerManager as any).activeTimer;
      expect(activeTimer).toBeNull();
    });

    it('should add stopped timer to history', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');

      const history = (timerManager as any).history;
      expect(history.has('activity-1')).toBe(true);
    });

    it('should calculate elapsed time correctly', async () => {
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const result = timerManager.stop('activity-1');

      expect(result?.elapsed_minutes).toBeGreaterThanOrEqual(0.01);
    });

    it('should round elapsed minutes to 2 decimal places', async () => {
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const result = timerManager.stop('activity-1');

      const decimalPlaces = (result?.elapsed_minutes?.toString() ?? '').split('.')[1]?.length ?? 0;
      expect(decimalPlaces).toBeLessThanOrEqual(2);
    });
  });

  describe('getElapsedMinutes', () => {
    it('should return elapsed time without stopping timer', async () => {
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const elapsed = timerManager.getElapsedMinutes('activity-1');

      expect(elapsed).toBeGreaterThanOrEqual(0.01);
    });

    it('should return 0 if no timer is running', () => {
      const elapsed = timerManager.getElapsedMinutes('activity-1');

      expect(elapsed).toBe(0);
    });

    it('should return 0 if different activity than running', () => {
      timerManager.start('activity-1', 'task-1');
      const elapsed = timerManager.getElapsedMinutes('activity-2');

      expect(elapsed).toBe(0);
    });

    it('should not affect active timer', async () => {
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 500));
      timerManager.getElapsedMinutes('activity-1');

      expect(timerManager.isRunning('activity-1')).toBe(true);
    });

    it('should return value rounded to 2 decimal places', async () => {
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const elapsed = timerManager.getElapsedMinutes('activity-1');

      const decimalPlaces = elapsed.toString().split('.')[1]?.length ?? 0;
      expect(decimalPlaces).toBeLessThanOrEqual(2);
    });
  });

  describe('isRunning', () => {
    it('should return true if timer is running', () => {
      timerManager.start('activity-1', 'task-1');

      expect(timerManager.isRunning('activity-1')).toBe(true);
    });

    it('should return false if no timer is running', () => {
      expect(timerManager.isRunning('activity-1')).toBe(false);
    });

    it('should return false if different activity than running', () => {
      timerManager.start('activity-1', 'task-1');

      expect(timerManager.isRunning('activity-2')).toBe(false);
    });

    it('should return false after timer is stopped', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');

      expect(timerManager.isRunning('activity-1')).toBe(false);
    });
  });

  describe('getActiveActivity', () => {
    it('should return active timer data', () => {
      timerManager.start('activity-1', 'task-1');
      const active = timerManager.getActiveActivity();

      expect(active).toBeDefined();
      expect(active?.activity_id).toBe('activity-1');
      expect(active?.task_id).toBe('task-1');
    });

    it('should return null if no timer is active', () => {
      const active = timerManager.getActiveActivity();

      expect(active).toBeNull();
    });

    it('should return current elapsed minutes', async () => {
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const active = timerManager.getActiveActivity();

      expect(active?.elapsed_minutes).toBeGreaterThanOrEqual(0.01);
    });
  });

  describe('clear', () => {
    it('should clear active timer', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.clear();

      expect(timerManager.getActiveActivity()).toBeNull();
    });

    it('should clear history', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');
      timerManager.start('activity-2', 'task-2');
      timerManager.stop('activity-2');

      timerManager.clear();

      const history = (timerManager as any).history;
      expect(history.size).toBe(0);
    });

    it('should reset state completely', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.clear();

      expect(timerManager.isRunning('activity-1')).toBe(false);
      expect(timerManager.getActiveActivity()).toBeNull();
      expect(timerManager.getElapsedMinutes('activity-1')).toBe(0);
    });
  });

  describe('integration scenarios', () => {
    it('should handle multiple sequential timers', async () => {
      // Start first activity
      timerManager.start('activity-1', 'task-1');
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Switch to second activity
      timerManager.start('activity-2', 'task-2');
      const result1 = (timerManager as any).history.get('activity-1');

      expect(result1).toBeDefined();
      expect(result1.elapsed_minutes).toBeGreaterThanOrEqual(0.005);
      expect(timerManager.isRunning('activity-2')).toBe(true);
    });

    it('should track multiple completed timers in history', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');

      timerManager.start('activity-2', 'task-2');
      timerManager.stop('activity-2');

      const history = (timerManager as any).history;
      expect(history.size).toBe(2);
      expect(history.has('activity-1')).toBe(true);
      expect(history.has('activity-2')).toBe(true);
    });

    it('should maintain separate timers in history and active state', () => {
      timerManager.start('activity-1', 'task-1');
      timerManager.stop('activity-1');

      timerManager.start('activity-2', 'task-2');

      const active = timerManager.getActiveActivity();
      const history = (timerManager as any).history;

      expect(active?.activity_id).toBe('activity-2');
      expect(history.get('activity-1')).toBeDefined();
      expect(history.get('activity-2')).toBeUndefined();
    });
  });
});
