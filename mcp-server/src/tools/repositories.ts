import { APIClient } from '../client/api-client';
import { Repository, Commit } from '../types';
import { ValidationError } from '../utils/errors';

export interface GetProjectRepositoriesResponse {
  repositories: Repository[];
}

export interface LinkRepositoryResponse {
  repository: Repository;
}

export interface GetRecentCommitsResponse {
  commits: Commit[];
}

export class RepositoryTools {
  // Regex pattern for validating GitHub and GitLab URLs
  private readonly VALID_REPO_URL_PATTERN = /^https:\/\/(github\.com|gitlab\.com)\/[\w-]+\/[\w.-]+\/?$/;

  constructor(private apiClient: APIClient) {}

  /**
   * Get all repositories for a project
   * @param projectId - Project ID
   * @returns List of repositories linked to the project
   */
  async getProjectRepositories(projectId: unknown): Promise<GetProjectRepositoriesResponse> {
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    const response = await this.apiClient.get<GetProjectRepositoriesResponse>(
      `/projects/${projectId.trim()}/repositories`,
      undefined,
      { mapErrors: true }
    );

    return response;
  }

  /**
   * Link a repository to a project
   * @param projectId - Project ID
   * @param repositoryUrl - Repository URL (GitHub or GitLab HTTPS URL)
   * @returns Linked repository
   */
  async linkRepository(
    projectId: unknown,
    repositoryUrl: unknown
  ): Promise<LinkRepositoryResponse> {
    // Validate projectId
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    // Validate repositoryUrl
    if (!repositoryUrl || typeof repositoryUrl !== 'string') {
      throw new ValidationError('Repository URL must be a string');
    }

    const urlTrimmed = repositoryUrl.trim();

    // Validate URL format
    if (!this.VALID_REPO_URL_PATTERN.test(urlTrimmed)) {
      throw new ValidationError(
        'Repository URL must be a valid GitHub or GitLab HTTPS URL (e.g., https://github.com/owner/repo)'
      );
    }

    const payload = {
      url: urlTrimmed,
    };

    const response = await this.apiClient.post<LinkRepositoryResponse>(
      `/projects/${projectId.trim()}/repositories`,
      payload,
      { mapErrors: true }
    );

    return response;
  }

  /**
   * Get recent commits for a project
   * @param projectId - Project ID
   * @param limit - Maximum number of commits to return (1-100, default 5)
   * @returns List of recent commits
   */
  async getRecentCommits(
    projectId: unknown,
    limit: unknown = 5
  ): Promise<GetRecentCommitsResponse> {
    // Validate projectId
    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      throw new ValidationError('Project ID must be a non-empty string');
    }

    // Validate limit
    if (typeof limit !== 'number') {
      throw new ValidationError('Limit must be a number');
    }

    if (!Number.isInteger(limit)) {
      throw new ValidationError('Limit must be an integer');
    }

    if (limit < 1 || limit > 100) {
      throw new ValidationError('Limit must be between 1 and 100');
    }

    const response = await this.apiClient.get<GetRecentCommitsResponse>(
      `/projects/${projectId.trim()}/commits`,
      { limit },
      { mapErrors: true }
    );

    return response;
  }
}
