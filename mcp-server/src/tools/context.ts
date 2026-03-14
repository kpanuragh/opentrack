import { TimerManager } from '../state/timer-manager';

export interface CurrentContext {
  context: {
    active_project?: { id: string; name: string };
    active_task?: { id: string; name: string };
    active_activity?: {
      id: string;
      start_time: string;
      elapsed_minutes: number;
    };
  };
}

export class ContextTools {
  constructor(private timerManager: TimerManager) {}

  /**
   * Get the current context including any active activity
   * @returns Current context with active activity information
   */
  async getCurrentContext(): Promise<CurrentContext> {
    const activeActivity = this.timerManager.getActiveActivity();

    if (!activeActivity) {
      return { context: {} };
    }

    return {
      context: {
        active_activity: {
          id: activeActivity.activity_id,
          start_time: activeActivity.start_time.toISOString(),
          elapsed_minutes: activeActivity.elapsed_minutes,
        },
      },
    };
  }
}
