import { ProjectTools } from '../../../src/tools/projects';
import { APIClient } from '../../../src/client/api-client';
import { ValidationError } from '../../../src/utils/errors';
import { Project } from '../../../src/types';

// Mock the APIClient
jest.mock('../../../src/client/api-client');

describe('ProjectTools', () => {
  let projectTools: ProjectTools;
  let mockApiClient: jest.Mocked<APIClient>;

  const mockProject: Project = {
    id: 'proj-1',
    name: 'Test Project',
    description: 'A test project',
    createdAt: '2026-03-14T10:00:00Z',
    updatedAt: '2026-03-14T10:00:00Z',
  };

  const mockProject2: Project = {
    id: 'proj-2',
    name: 'Another Project',
    createdAt: '2026-03-14T11:00:00Z',
    updatedAt: '2026-03-14T11:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockApiClient = new APIClient({
      baseURL: 'http://localhost:3000',
      token: 'test-token',
      timeout: 5000,
    }) as jest.Mocked<APIClient>;
    projectTools = new ProjectTools(mockApiClient);
  });

  describe('getProjects', () => {
    it('should fetch all projects successfully', async () => {
      const mockResponse = {
        projects: [mockProject, mockProject2],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await projectTools.getProjects();

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects',
        undefined,
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
      expect(result.projects).toHaveLength(2);
    });

    it('should return empty list when no projects exist', async () => {
      const mockResponse = {
        projects: [],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await projectTools.getProjects();

      expect(result.projects).toHaveLength(0);
    });

    it('should propagate API errors', async () => {
      const error = new ValidationError('API error');
      (mockApiClient.get as jest.Mock).mockRejectedValueOnce(error);

      await expect(projectTools.getProjects()).rejects.toThrow(error);
    });
  });

  describe('createProject', () => {
    it('should create a project with name only', async () => {
      const mockResponse = {
        project: mockProject,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await projectTools.createProject('Test Project');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects',
        { name: 'Test Project' },
        { mapErrors: true }
      );
      expect(result.project).toEqual(mockProject);
    });

    it('should create a project with name and description', async () => {
      const mockResponse = {
        project: mockProject,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await projectTools.createProject('Test Project', 'A test project');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects',
        { name: 'Test Project', description: 'A test project' },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should trim whitespace from name and description', async () => {
      const mockResponse = {
        project: mockProject,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await projectTools.createProject('  Test Project  ', '  A test project  ');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects',
        { name: 'Test Project', description: 'A test project' },
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if name is not a string', async () => {
      await expect(projectTools.createProject(123 as unknown)).rejects.toThrow(
        'Project name must be a string'
      );
    });

    it('should throw ValidationError if name is null', async () => {
      await expect(projectTools.createProject(null as unknown)).rejects.toThrow(
        'Project name must be a string'
      );
    });

    it('should throw ValidationError if name is empty string', async () => {
      await expect(projectTools.createProject('  ')).rejects.toThrow(
        'Project name must be at least 3 characters long'
      );
    });

    it('should throw ValidationError if name is less than 3 characters', async () => {
      await expect(projectTools.createProject('ab')).rejects.toThrow(
        'Project name must be at least 3 characters long'
      );
    });

    it('should throw ValidationError if description is not a string', async () => {
      await expect(projectTools.createProject('Valid Name', 123 as unknown)).rejects.toThrow(
        'Project description must be a string'
      );
    });

    it('should accept null description', async () => {
      const mockResponse = {
        project: mockProject2,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await projectTools.createProject('Test Project', null as unknown);

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects',
        { name: 'Test Project' },
        { mapErrors: true }
      );
    });

    it('should accept undefined description', async () => {
      const mockResponse = {
        project: mockProject2,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await projectTools.createProject('Test Project');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects',
        { name: 'Test Project' },
        { mapErrors: true }
      );
    });
  });

  describe('getProjectDetails', () => {
    it('should fetch project details successfully', async () => {
      const mockResponse = {
        project: mockProject,
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await projectTools.getProjectDetails('proj-1');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1',
        undefined,
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should trim whitespace from projectId', async () => {
      const mockResponse = {
        project: mockProject,
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await projectTools.getProjectDetails('  proj-1  ');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1',
        undefined,
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(projectTools.getProjectDetails(123 as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is null', async () => {
      await expect(projectTools.getProjectDetails(null as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is empty string', async () => {
      await expect(projectTools.getProjectDetails('  ')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is undefined', async () => {
      await expect(projectTools.getProjectDetails(undefined as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });
  });
});
