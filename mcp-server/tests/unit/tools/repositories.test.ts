import { RepositoryTools } from '../../../src/tools/repositories';
import { APIClient } from '../../../src/client/api-client';
import { ValidationError } from '../../../src/utils/errors';
import { Repository, Commit } from '../../../src/types';

// Mock the APIClient
jest.mock('../../../src/client/api-client');

describe('RepositoryTools', () => {
  let repositoryTools: RepositoryTools;
  let mockApiClient: jest.Mocked<APIClient>;

  const mockRepository: Repository = {
    id: 'repo-1',
    name: 'my-repo',
    owner: 'johndoe',
    url: 'https://github.com/johndoe/my-repo',
    createdAt: '2026-03-14T10:00:00Z',
  };

  const mockRepository2: Repository = {
    id: 'repo-2',
    name: 'another-repo',
    owner: 'janedoe',
    url: 'https://gitlab.com/janedoe/another-repo',
    createdAt: '2026-03-14T11:00:00Z',
  };

  const mockCommit: Commit = {
    id: 'commit-1',
    repositoryId: 'repo-1',
    hash: 'abc123def456',
    message: 'Fix bug in feature X',
    author: 'John Doe',
    timestamp: '2026-03-14T10:30:00Z',
    createdAt: '2026-03-14T10:30:00Z',
  };

  const mockCommit2: Commit = {
    id: 'commit-2',
    repositoryId: 'repo-1',
    hash: 'def456ghi789',
    message: 'Add new feature Y',
    author: 'Jane Doe',
    timestamp: '2026-03-14T09:30:00Z',
    createdAt: '2026-03-14T09:30:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockApiClient = new APIClient({
      baseURL: 'http://localhost:3000',
      token: 'test-token',
      timeout: 5000,
    }) as jest.Mocked<APIClient>;
    repositoryTools = new RepositoryTools(mockApiClient);
  });

  describe('getProjectRepositories', () => {
    it('should fetch repositories for a project successfully', async () => {
      const mockResponse = {
        repositories: [mockRepository, mockRepository2],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.getProjectRepositories('proj-1');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/repositories',
        undefined,
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
      expect(result.repositories).toHaveLength(2);
    });

    it('should return empty list when no repositories exist', async () => {
      const mockResponse = {
        repositories: [],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.getProjectRepositories('proj-1');

      expect(result.repositories).toHaveLength(0);
    });

    it('should trim whitespace from projectId', async () => {
      const mockResponse = { repositories: [] };
      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await repositoryTools.getProjectRepositories('  proj-1  ');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/repositories',
        undefined,
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(repositoryTools.getProjectRepositories(123 as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is null', async () => {
      await expect(repositoryTools.getProjectRepositories(null as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is empty', async () => {
      await expect(repositoryTools.getProjectRepositories('  ')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });
  });

  describe('linkRepository', () => {
    it('should link a GitHub repository successfully', async () => {
      const mockResponse = {
        repository: mockRepository,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.linkRepository(
        'proj-1',
        'https://github.com/johndoe/my-repo'
      );

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/repositories',
        { url: 'https://github.com/johndoe/my-repo' },
        { mapErrors: true }
      );
      expect(result.repository).toEqual(mockRepository);
    });

    it('should link a GitLab repository successfully', async () => {
      const mockResponse = {
        repository: mockRepository2,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.linkRepository(
        'proj-1',
        'https://gitlab.com/janedoe/another-repo'
      );

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/repositories',
        { url: 'https://gitlab.com/janedoe/another-repo' },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should trim whitespace from projectId and URL', async () => {
      const mockResponse = { repository: mockRepository };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await repositoryTools.linkRepository(
        '  proj-1  ',
        '  https://github.com/johndoe/my-repo  '
      );

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/repositories',
        { url: 'https://github.com/johndoe/my-repo' },
        { mapErrors: true }
      );
    });

    it('should accept trailing slash in repository URL', async () => {
      const mockResponse = { repository: mockRepository };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.linkRepository(
        'proj-1',
        'https://github.com/johndoe/my-repo/'
      );

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/repositories',
        { url: 'https://github.com/johndoe/my-repo/' },
        { mapErrors: true }
      );
      expect(result).toBeDefined();
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(
        repositoryTools.linkRepository(123 as unknown, 'https://github.com/owner/repo')
      ).rejects.toThrow('Project ID must be a non-empty string');
    });

    it('should throw ValidationError if projectId is empty', async () => {
      await expect(
        repositoryTools.linkRepository('  ', 'https://github.com/owner/repo')
      ).rejects.toThrow('Project ID must be a non-empty string');
    });

    it('should throw ValidationError if URL is not a string', async () => {
      await expect(repositoryTools.linkRepository('proj-1', 123 as unknown)).rejects.toThrow(
        'Repository URL must be a string'
      );
    });

    it('should throw ValidationError if URL is null', async () => {
      await expect(repositoryTools.linkRepository('proj-1', null as unknown)).rejects.toThrow(
        'Repository URL must be a string'
      );
    });

    it('should throw ValidationError if URL is not HTTPS', async () => {
      await expect(
        repositoryTools.linkRepository('proj-1', 'http://github.com/owner/repo')
      ).rejects.toThrow('Repository URL must be a valid GitHub or GitLab HTTPS URL');
    });

    it('should throw ValidationError if URL is not GitHub or GitLab', async () => {
      await expect(
        repositoryTools.linkRepository('proj-1', 'https://bitbucket.org/owner/repo')
      ).rejects.toThrow('Repository URL must be a valid GitHub or GitLab HTTPS URL');
    });

    it('should throw ValidationError if URL has invalid format', async () => {
      await expect(
        repositoryTools.linkRepository('proj-1', 'https://github.com/owner')
      ).rejects.toThrow('Repository URL must be a valid GitHub or GitLab HTTPS URL');
    });

    it('should throw ValidationError if URL uses git@ format', async () => {
      await expect(
        repositoryTools.linkRepository('proj-1', 'git@github.com:owner/repo.git')
      ).rejects.toThrow('Repository URL must be a valid GitHub or GitLab HTTPS URL');
    });
  });

  describe('getRecentCommits', () => {
    it('should fetch recent commits with default limit', async () => {
      const mockResponse = {
        commits: [mockCommit, mockCommit2],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.getRecentCommits('proj-1');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/commits',
        { limit: 5 },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
      expect(result.commits).toHaveLength(2);
    });

    it('should fetch recent commits with custom limit', async () => {
      const mockResponse = {
        commits: [mockCommit],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await repositoryTools.getRecentCommits('proj-1', 1);

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/commits',
        { limit: 1 },
        { mapErrors: true }
      );
      expect(result.commits).toHaveLength(1);
    });

    it('should fetch commits with limit of 100', async () => {
      const mockResponse = {
        commits: [],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await repositoryTools.getRecentCommits('proj-1', 100);

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/commits',
        { limit: 100 },
        { mapErrors: true }
      );
    });

    it('should trim whitespace from projectId', async () => {
      const mockResponse = { commits: [] };
      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await repositoryTools.getRecentCommits('  proj-1  ', 5);

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/commits',
        { limit: 5 },
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(repositoryTools.getRecentCommits(123 as unknown, 5)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is empty', async () => {
      await expect(repositoryTools.getRecentCommits('  ', 5)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if limit is not a number', async () => {
      await expect(repositoryTools.getRecentCommits('proj-1', '5' as unknown)).rejects.toThrow(
        'Limit must be a number'
      );
    });

    it('should throw ValidationError if limit is not an integer', async () => {
      await expect(repositoryTools.getRecentCommits('proj-1', 5.5)).rejects.toThrow(
        'Limit must be an integer'
      );
    });

    it('should throw ValidationError if limit is less than 1', async () => {
      await expect(repositoryTools.getRecentCommits('proj-1', 0)).rejects.toThrow(
        'Limit must be between 1 and 100'
      );
    });

    it('should throw ValidationError if limit is greater than 100', async () => {
      await expect(repositoryTools.getRecentCommits('proj-1', 101)).rejects.toThrow(
        'Limit must be between 1 and 100'
      );
    });

    it('should throw ValidationError if limit is negative', async () => {
      await expect(repositoryTools.getRecentCommits('proj-1', -5)).rejects.toThrow(
        'Limit must be between 1 and 100'
      );
    });
  });
});
