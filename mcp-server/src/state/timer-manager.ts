export interface TimerData {
  activity_id: string;
  task_id?: string;
  start_time: Date;
  elapsed_minutes: number;
}

export class TimerManager {
  private activeTimer: TimerData | null = null;
  private history: Map<string, TimerData> = new Map();

  start(activityId: string, taskId?: string): TimerData {
    // Stop previous timer if one is active
    if (this.activeTimer) {
      this.stop(this.activeTimer.activity_id);
    }

    // Create new timer
    this.activeTimer = {
      activity_id: activityId,
      task_id: taskId,
      start_time: new Date(),
      elapsed_minutes: 0,
    };

    return { ...this.activeTimer };
  }

  stop(activityId: string): { elapsed_minutes: number } | null {
    // Check if the active timer matches the activity ID
    if (!this.activeTimer || this.activeTimer.activity_id !== activityId) {
      return null;
    }

    const elapsed = this.getElapsedMinutes(activityId);
    const stoppedTimer: TimerData = {
      ...this.activeTimer,
      elapsed_minutes: elapsed,
    };

    // Store in history
    this.history.set(activityId, stoppedTimer);

    // Clear active timer
    this.activeTimer = null;

    return { elapsed_minutes: elapsed };
  }

  getElapsedMinutes(activityId: string): number {
    if (!this.activeTimer || this.activeTimer.activity_id !== activityId) {
      return 0;
    }

    const now = new Date();
    const elapsedMs = now.getTime() - this.activeTimer.start_time.getTime();
    const elapsedMinutes = elapsedMs / 1000 / 60;

    // Round to 2 decimal places
    return Math.round(elapsedMinutes * 100) / 100;
  }

  isRunning(activityId: string): boolean {
    return this.activeTimer?.activity_id === activityId;
  }

  getActiveActivity(): TimerData | null {
    if (!this.activeTimer) {
      return null;
    }

    return {
      ...this.activeTimer,
      elapsed_minutes: this.getElapsedMinutes(this.activeTimer.activity_id),
    };
  }

  clear(): void {
    this.activeTimer = null;
    this.history.clear();
  }
}
