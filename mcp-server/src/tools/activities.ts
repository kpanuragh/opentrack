import { APIClient } from '../client/api-client';
import { TimerManager } from '../state/timer-manager';
import { Activity } from '../types';
import { ValidationError } from '../utils/errors';

export interface StartActivityResponse {
  activity: Activity;
}

export interface LogActivityUpdateResponse {
  activity: Activity;
}

export interface EndActivityResponse {
  activity: Activity;
}

export class ActivityTools {
  constructor(private apiClient: APIClient, private timerManager: TimerManager) {}

  /**
   * Start a new activity and begin timing
   * @param taskId - Task ID to associate with the activity
   * @param description - Description of the activity
   * @returns Newly created activity
   */
  async startActivity(
    taskId: unknown,
    description: unknown
  ): Promise<StartActivityResponse> {
    // Validate taskId
    if (!taskId || typeof taskId !== 'string' || taskId.trim() === '') {
      throw new ValidationError('Task ID must be a non-empty string');
    }

    // Validate description
    if (!description || typeof description !== 'string' || description.trim() === '') {
      throw new ValidationError('Description must be a non-empty string');
    }

    const payload = {
      description: description.trim(),
    };

    const response = await this.apiClient.post<StartActivityResponse>(
      `/tasks/${taskId.trim()}/activities`,
      payload,
      { mapErrors: true }
    );

    // Start timer AFTER successful API call with activity ID
    this.timerManager.start(response.activity.id, taskId.trim());

    return response;
  }

  /**
   * Log an update to an ongoing activity
   * @param activityId - Activity ID
   * @param changes - Object containing changes to log
   * @returns Updated activity
   */
  async logActivityUpdate(
    activityId: unknown,
    changes: unknown
  ): Promise<LogActivityUpdateResponse> {
    // Validate activityId
    if (!activityId || typeof activityId !== 'string' || activityId.trim() === '') {
      throw new ValidationError('Activity ID must be a non-empty string');
    }

    // Validate changes
    if (!changes || typeof changes !== 'object') {
      throw new ValidationError('Changes must be an object');
    }

    const payload = {
      updates: [changes],
    };

    const response = await this.apiClient.patch<LogActivityUpdateResponse>(
      `/activities/${activityId.trim()}`,
      payload,
      { mapErrors: true }
    );

    // Timer continues running - do NOT stop it
    return response;
  }

  /**
   * End an activity and stop timing
   * @param activityId - Activity ID to end
   * @param commitHashes - Optional array of commit hashes
   * @param finalNotes - Optional final notes
   * @returns Ended activity
   */
  async endActivity(
    activityId: unknown,
    commitHashes?: unknown,
    finalNotes?: unknown
  ): Promise<EndActivityResponse> {
    // Validate activityId
    if (!activityId || typeof activityId !== 'string' || activityId.trim() === '') {
      throw new ValidationError('Activity ID must be a non-empty string');
    }

    const trimmedActivityId = activityId.trim();

    // Stop timer and get elapsed time
    const timerResult = this.timerManager.stop(trimmedActivityId);

    // If timer is not running, throw error
    if (!timerResult) {
      throw new ValidationError(
        `Activity ${trimmedActivityId} is not currently running or timer not found`
      );
    }

    // Validate and sanitize optional parameters
    let validatedCommits: string[] = [];
    if (commitHashes !== undefined && commitHashes !== null) {
      if (Array.isArray(commitHashes)) {
        validatedCommits = commitHashes.filter(
          (hash) => typeof hash === 'string' && hash.trim() !== ''
        );
      } else {
        throw new ValidationError('Commit hashes must be an array of strings');
      }
    }

    let validatedNotes: string | undefined = undefined;
    if (finalNotes !== undefined && finalNotes !== null) {
      if (typeof finalNotes !== 'string') {
        throw new ValidationError('Final notes must be a string');
      }
      validatedNotes = finalNotes.trim() || undefined;
    }

    const payload: Record<string, any> = {
      commits: validatedCommits,
      duration_minutes: timerResult.elapsed_minutes,
    };

    if (validatedNotes) {
      payload.notes = validatedNotes;
    }

    const response = await this.apiClient.post<EndActivityResponse>(
      `/activities/${trimmedActivityId}/end`,
      payload,
      { mapErrors: true }
    );

    return response;
  }
}
