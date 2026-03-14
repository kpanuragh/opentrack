import { APIClient } from '../client/api-client';
import { Task } from '../types';
import { ValidationError } from '../utils/errors';

export interface GetTasksResponse {
  tasks: Task[];
}

export interface TaskExistsResponse {
  exists: boolean;
  task?: {
    id: string;
    name: string;
  };
}

export interface CreateTaskResponse {
  task: Task;
}

export interface GetTaskDetailsResponse {
  task: Task;
}

export class TaskTools {
  constructor(private apiClient: APIClient) {}

  /**
   * Get all tasks for a project
   * @param projectId - Project ID
   * @returns List of tasks in the project
   */
  async getTasks(projectId: unknown): Promise<GetTasksResponse> {
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    const response = await this.apiClient.get<GetTasksResponse>(
      `/projects/${projectId.trim()}/tasks`,
      undefined,
      { mapErrors: true }
    );

    return response;
  }

  /**
   * Check if a task exists by name in a project
   * @param projectId - Project ID
   * @param taskName - Task name to search for
   * @returns Object indicating if task exists and task details if found
   */
  async taskExists(
    projectId: unknown,
    taskName: unknown
  ): Promise<TaskExistsResponse> {
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    if (!taskName || typeof taskName !== 'string') {
      throw new ValidationError('Task name must be a string');
    }

    const response = await this.apiClient.get<TaskExistsResponse>(
      `/projects/${projectId.trim()}/tasks/search`,
      { name: taskName.trim() },
      { mapErrors: true }
    );

    return response;
  }

  /**
   * Create a new task in a project
   * @param projectId - Project ID
   * @param name - Task name (must be 3+ characters)
   * @param description - Optional task description
   * @returns Newly created task
   */
  async createTask(
    projectId: unknown,
    name: unknown,
    description?: unknown
  ): Promise<CreateTaskResponse> {
    // Validate projectId
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    // Validate name
    if (!name || typeof name !== 'string') {
      throw new ValidationError('Task name must be a string');
    }

    if (name.length < 3) {
      throw new ValidationError('Task name must be at least 3 characters long');
    }

    // Validate description if provided
    let validatedDescription: string | undefined = undefined;
    if (description !== undefined && description !== null) {
      if (typeof description !== 'string') {
        throw new ValidationError('Task description must be a string');
      }
      validatedDescription = description;
    }

    const payload: Record<string, any> = {
      name: name.trim(),
    };

    if (validatedDescription) {
      payload.description = validatedDescription.trim();
    }

    const response = await this.apiClient.post<CreateTaskResponse>(
      `/projects/${projectId.trim()}/tasks`,
      payload,
      { mapErrors: true }
    );

    return response;
  }

  /**
   * Get task details by ID
   * @param taskId - Task ID
   * @returns Task details
   */
  async getTaskDetails(taskId: unknown): Promise<GetTaskDetailsResponse> {
    if (!taskId || typeof taskId !== 'string' || taskId.trim() === '') {
      throw new ValidationError('Task ID must be a non-empty string');
    }

    const response = await this.apiClient.get<GetTaskDetailsResponse>(
      `/tasks/${taskId.trim()}`,
      undefined,
      { mapErrors: true }
    );

    return response;
  }
}
