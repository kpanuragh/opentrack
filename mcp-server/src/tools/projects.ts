import { APIClient } from '../client/api-client';
import { Project } from '../types';
import { ValidationError } from '../utils/errors';

export interface GetProjectsResponse {
  projects: Project[];
}

export interface CreateProjectResponse {
  project: Project;
}

export interface GetProjectDetailsResponse {
  project: Project;
}

export class ProjectTools {
  constructor(private apiClient: APIClient) {}

  /**
   * Get all projects
   * @returns List of all projects
   */
  async getProjects(): Promise<GetProjectsResponse> {
    const response = await this.apiClient.get<GetProjectsResponse>(
      '/projects',
      undefined,
      { mapErrors: true }
    );
    return response;
  }

  /**
   * Create a new project
   * @param name - Project name (must be 3+ characters)
   * @param description - Optional project description
   * @returns Newly created project
   */
  async createProject(
    name: unknown,
    description?: unknown
  ): Promise<CreateProjectResponse> {
    // Validate name
    if (!name || typeof name !== 'string') {
      throw new ValidationError('Project name must be a string');
    }

    if (name.length < 3) {
      throw new ValidationError('Project name must be at least 3 characters long');
    }

    // Validate description if provided
    let validatedDescription: string | undefined = undefined;
    if (description !== undefined && description !== null) {
      if (typeof description !== 'string') {
        throw new ValidationError('Project description must be a string');
      }
      validatedDescription = description;
    }

    const payload: Record<string, any> = {
      name: name.trim(),
    };

    if (validatedDescription) {
      payload.description = validatedDescription.trim();
    }

    const response = await this.apiClient.post<CreateProjectResponse>(
      '/projects',
      payload,
      { mapErrors: true }
    );

    return response;
  }

  /**
   * Get project details by ID
   * @param projectId - Project ID
   * @returns Project details
   */
  async getProjectDetails(projectId: unknown): Promise<GetProjectDetailsResponse> {
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    const response = await this.apiClient.get<GetProjectDetailsResponse>(
      `/projects/${projectId.trim()}`,
      undefined,
      { mapErrors: true }
    );

    return response;
  }
}
