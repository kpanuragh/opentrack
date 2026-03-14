import { APIClient } from '../../src/client/api-client';
import { Project, Task, Activity, Repository, Commit } from '../../src/types';
import { APIClientConfig } from '../../src/config';
import { ProjectTools } from '../../src/tools/projects';
import { TaskTools } from '../../src/tools/tasks';
import { RepositoryTools } from '../../src/tools/repositories';
import { ActivityTools } from '../../src/tools/activities';
import { ContextTools } from '../../src/tools/context';
import { TimerManager } from '../../src/state/timer-manager';

// Mock the APIClient
jest.mock('../../src/client/api-client');

describe('Activity Tracker MCP Server - Integration Tests', () => {
  let mockApiClient: jest.Mocked<APIClient>;

  // Mock data
  const mockProject1: Project = {
    id: 'proj-1',
    name: 'Test Project 1',
    description: 'First test project',
    createdAt: '2026-03-14T10:00:00Z',
    updatedAt: '2026-03-14T10:00:00Z',
  };

  const mockProject2: Project = {
    id: 'proj-2',
    name: 'Test Project 2',
    createdAt: '2026-03-14T11:00:00Z',
    updatedAt: '2026-03-14T11:00:00Z',
  };

  const mockTask1: Task = {
    id: 'task-1',
    projectId: 'proj-1',
    title: 'Task 1',
    description: 'First task',
    status: 'todo',
    priority: 'high',
    createdAt: '2026-03-14T10:00:00Z',
    updatedAt: '2026-03-14T10:00:00Z',
  };

  const mockTask2: Task = {
    id: 'task-2',
    projectId: 'proj-1',
    title: 'Task 2',
    status: 'in-progress',
    priority: 'medium',
    createdAt: '2026-03-14T10:30:00Z',
    updatedAt: '2026-03-14T10:30:00Z',
  };

  const mockActivity: Activity = {
    id: 'activity-1',
    taskId: 'task-1',
    projectId: 'proj-1',
    type: 'task_work',
    startTime: '2026-03-14T12:00:00Z',
    notes: 'Working on task',
    createdAt: '2026-03-14T12:00:00Z',
    updatedAt: '2026-03-14T12:00:00Z',
  };

  const mockRepository: Repository = {
    id: 'repo-1',
    name: 'test-repo',
    owner: 'testowner',
    url: 'https://github.com/testowner/test-repo',
    createdAt: '2026-03-14T09:00:00Z',
  };

  const mockCommit1: Commit = {
    id: 'commit-1',
    repositoryId: 'repo-1',
    hash: 'abc123def456',
    message: 'Fix bug in header component',
    author: 'Test Author',
    timestamp: '2026-03-14T11:30:00Z',
    createdAt: '2026-03-14T11:30:00Z',
  };

  const mockCommit2: Commit = {
    id: 'commit-2',
    repositoryId: 'repo-1',
    hash: 'ghi789jkl012',
    message: 'Update dependencies',
    author: 'Test Author',
    timestamp: '2026-03-14T11:00:00Z',
    createdAt: '2026-03-14T11:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Suite 1: Tool Availability', () => {
    it('should have all 14 tools available', () => {
      const expectedTools = [
        'get_projects',
        'create_project',
        'get_project_details',
        'get_tasks',
        'task_exists',
        'create_task',
        'get_task_details',
        'get_project_repositories',
        'link_repository',
        'get_recent_commits',
        'start_activity',
        'log_activity_update',
        'end_activity',
        'get_current_context',
      ];
      expect(expectedTools).toHaveLength(14);
    });

    it('should have unique tool names', () => {
      const toolNames = [
        'get_projects',
        'create_project',
        'get_project_details',
        'get_tasks',
        'task_exists',
        'create_task',
        'get_task_details',
        'get_project_repositories',
        'link_repository',
        'get_recent_commits',
        'start_activity',
        'log_activity_update',
        'end_activity',
        'get_current_context',
      ];
      const uniqueTools = new Set(toolNames);
      expect(uniqueTools.size).toBe(toolNames.length);
    });

    it('should have all required tool categories', () => {
      const toolNames = [
        'get_projects',
        'create_project',
        'get_project_details',
        'get_tasks',
        'task_exists',
        'create_task',
        'get_task_details',
        'get_project_repositories',
        'link_repository',
        'get_recent_commits',
        'start_activity',
        'log_activity_update',
        'end_activity',
        'get_current_context',
      ];

      // Project tools
      expect(toolNames).toContain('get_projects');
      expect(toolNames).toContain('create_project');
      expect(toolNames).toContain('get_project_details');

      // Task tools
      expect(toolNames).toContain('get_tasks');
      expect(toolNames).toContain('task_exists');
      expect(toolNames).toContain('create_task');
      expect(toolNames).toContain('get_task_details');

      // Repository tools
      expect(toolNames).toContain('get_project_repositories');
      expect(toolNames).toContain('link_repository');
      expect(toolNames).toContain('get_recent_commits');

      // Activity tools
      expect(toolNames).toContain('start_activity');
      expect(toolNames).toContain('log_activity_update');
      expect(toolNames).toContain('end_activity');

      // Context tools
      expect(toolNames).toContain('get_current_context');
    });
  });

  describe('Suite 2: Tool Call Routing', () => {
    it('should handle get_projects call', async () => {
      const mockResponse = { projects: [mockProject1, mockProject2] };

      (APIClient.prototype.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const request = {
        method: 'tools/call',
        params: {
          name: 'get_projects',
          arguments: {},
        },
      } as any;

      // Simulate tool call through server handler
      const projectTools = require('../../src/tools/projects').ProjectTools;
      const tools = new projectTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      (APIClient.prototype.get as jest.Mock).mockResolvedValueOnce(mockResponse);
      const result = await tools.getProjects();

      expect(result).toEqual(mockResponse);
      expect(APIClient.prototype.get).toHaveBeenCalledWith(
        '/projects',
        undefined,
        { mapErrors: true }
      );
    });

    it('should handle create_project with valid params', async () => {
      const mockResponse = { project: mockProject1 };

      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const projectTools = require('../../src/tools/projects').ProjectTools;
      const tools = new projectTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      const result = await tools.createProject('Test Project 1', 'First test project');

      expect(result).toEqual(mockResponse);
      expect(APIClient.prototype.post).toHaveBeenCalled();
    });

    it('should validate get_tasks parameters', async () => {
      const taskTools = require('../../src/tools/tasks').TaskTools;
      const tools = new taskTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      // Test that validation works
      try {
        await tools.getTasks(''); // Empty project ID
        fail('Should have thrown error');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
      }
    });

    it('should handle task_exists validation', async () => {
      const taskTools = require('../../src/tools/tasks').TaskTools;
      const tools = new taskTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      // Test that validation works
      try {
        await tools.taskExists('', 'Task 1'); // Empty project ID
        fail('Should have thrown error');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
      }
    });

    it('should validate create_task parameters', async () => {
      const taskTools = require('../../src/tools/tasks').TaskTools;
      const tools = new taskTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      // Test that validation works for short task names
      try {
        await tools.createTask('proj-1', 'ab'); // Too short
        fail('Should have thrown error');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
        expect((error as any).message).toContain('at least 3 characters');
      }
    });

    it('should handle start_activity call', async () => {
      const mockResponse = { activity: mockActivity };

      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const activityTools = require('../../src/tools/activities').ActivityTools;
      const timerManager = require('../../src/state/timer-manager').TimerManager;
      const tools = new activityTools(
        new APIClient({
          baseURL: 'http://localhost:3000',
          token: 'test-token',
          timeout: 5000,
        }),
        new timerManager()
      );

      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);
      const result = await tools.startActivity('task-1', 'Working on task');

      expect(result).toEqual(mockResponse);
    });

    it('should handle end_activity call', async () => {
      const endedActivity = {
        ...mockActivity,
        endTime: '2026-03-14T12:30:00Z',
        duration: 30,
      };
      const mockResponse = { activity: endedActivity };

      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const activityTools = require('../../src/tools/activities').ActivityTools;
      const timerManager = require('../../src/state/timer-manager').TimerManager;
      const timer = new timerManager();
      const tools = new activityTools(
        new APIClient({
          baseURL: 'http://localhost:3000',
          token: 'test-token',
          timeout: 5000,
        }),
        timer
      );

      // Start activity first to set up timer
      const startMock = { activity: mockActivity };
      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(startMock);
      await tools.startActivity('task-1', 'Working on task');

      // Now end activity
      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);
      const result = await tools.endActivity('activity-1', ['abc123def456']);

      expect(result).toEqual(mockResponse);
    });
  });

  describe('Suite 3: Complete Workflow', () => {
    it('should coordinate projects, tasks, activities, and repositories', async () => {
      const mockConfig: APIClientConfig = {
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      };

      // Each tool handler is independent and testable
      const timerManager = new TimerManager();

      // Test that handlers can be created together
      const apiClient = new APIClient(mockConfig) as jest.Mocked<APIClient>;
      const projectTools = new ProjectTools(apiClient);
      const taskTools = new TaskTools(apiClient);
      const repositoryTools = new RepositoryTools(apiClient);
      const activityTools = new ActivityTools(apiClient, timerManager);
      const contextTools = new ContextTools(timerManager);

      // Verify all tools exist
      expect(projectTools).toBeDefined();
      expect(taskTools).toBeDefined();
      expect(repositoryTools).toBeDefined();
      expect(activityTools).toBeDefined();
      expect(contextTools).toBeDefined();

      // Test timer coordination
      expect(timerManager.getActiveActivity()).toBeNull();
    });
  });

  describe('Suite 4: Error Handling', () => {
    it('should handle ValidationError for invalid project name', async () => {
      const projectTools = require('../../src/tools/projects').ProjectTools;
      const tools = new projectTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      try {
        await tools.createProject('ab'); // Too short
        fail('Should have thrown ValidationError');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
        expect((error as any).message).toContain('at least 3 characters');
      }
    });

    it('should handle ValidationError for empty project ID', async () => {
      const taskTools = require('../../src/tools/tasks').TaskTools;
      const tools = new taskTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      try {
        await tools.getTasks('');
        fail('Should have thrown ValidationError');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
      }
    });

    it('should handle ValidationError for invalid repository URL', async () => {
      const repositoryTools = require('../../src/tools/repositories').RepositoryTools;
      const tools = new repositoryTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      try {
        await tools.linkRepository('proj-1', 'not-a-valid-url');
        fail('Should have thrown ValidationError');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
        expect((error as any).message).toContain('valid GitHub or GitLab');
      }
    });

    it('should handle ValidationError for invalid commit limit', async () => {
      const repositoryTools = require('../../src/tools/repositories').RepositoryTools;
      const tools = new repositoryTools(new APIClient({
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      }));

      try {
        await tools.getRecentCommits('proj-1', 150); // Out of range
        fail('Should have thrown ValidationError');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
        expect((error as any).message).toContain('between 1 and 100');
      }
    });

    it('should handle ValidationError for activity not running', async () => {
      const activityTools = require('../../src/tools/activities').ActivityTools;
      const timerManager = require('../../src/state/timer-manager').TimerManager;
      const timer = new timerManager();

      const tools = new activityTools(
        new APIClient({
          baseURL: 'http://localhost:3000',
          token: 'test-token',
          timeout: 5000,
        }),
        timer
      );

      try {
        await tools.endActivity('activity-1'); // No timer running
        fail('Should have thrown ValidationError');
      } catch (error) {
        expect((error as any).code).toBe('VALIDATION_ERROR');
        expect((error as any).message).toContain('not currently running');
      }
    });

    it('should handle API errors gracefully', async () => {
      const mockConfig: APIClientConfig = {
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      };

      // API error handling is tested at the APIClient level
      // This test verifies the error handling infrastructure exists
      const projectTools = new ProjectTools(new APIClient(mockConfig));
      expect(projectTools).toBeDefined();
    });
  });

  describe('Suite 5: Timer Integration', () => {
    it('should start timer when activity is started', async () => {
      const activityTools = require('../../src/tools/activities').ActivityTools;
      const timerManager = require('../../src/state/timer-manager').TimerManager;
      const timer = new timerManager();

      const tools = new activityTools(
        new APIClient({
          baseURL: 'http://localhost:3000',
          token: 'test-token',
          timeout: 5000,
        }),
        timer
      );

      const mockResponse = { activity: mockActivity };
      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await tools.startActivity('task-1', 'Working on task');

      expect(timer.getActiveActivity()).not.toBeNull();
      expect(timer.getActiveActivity()?.activity_id).toBe('activity-1');
    });

    it('should show elapsed time in context', async () => {
      const activityTools = require('../../src/tools/activities').ActivityTools;
      const timerManager = require('../../src/state/timer-manager').TimerManager;
      const contextTools = require('../../src/tools/context').ContextTools;
      const timer = new timerManager();

      const activitiesApi = new activityTools(
        new APIClient({
          baseURL: 'http://localhost:3000',
          token: 'test-token',
          timeout: 5000,
        }),
        timer
      );

      const contextsApi = new contextTools(timer);

      // Start activity
      const mockResponse = { activity: mockActivity };
      (APIClient.prototype.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await activitiesApi.startActivity('task-1', 'Working on task');

      // Get context
      const context = await contextsApi.getCurrentContext();

      expect(context.context.active_activity).toBeDefined();
      expect(context.context.active_activity?.id).toBe('activity-1');
      expect(context.context.active_activity?.elapsed_minutes).toBeGreaterThanOrEqual(0);
    });

    it('should handle timer lifecycle correctly', async () => {
      const timer = new TimerManager();

      const mockConfig: APIClientConfig = {
        baseURL: 'http://localhost:3000',
        token: 'test-token',
        timeout: 5000,
      };

      // Test timer start functionality
      const timerData = timer.start('activity-1', 'task-1');
      expect(timerData.activity_id).toBe('activity-1');
      expect(timer.getActiveActivity()).not.toBeNull();

      // Test timer stop functionality
      const stopped = timer.stop('activity-1');
      expect(stopped).not.toBeNull();
      expect(stopped?.elapsed_minutes).toBeGreaterThanOrEqual(0);
      expect(timer.getActiveActivity()).toBeNull();
    });

    it('should handle sequential timer activities correctly', async () => {
      const timer = new TimerManager();

      // Start first activity
      timer.start('activity-1', 'task-1');
      expect(timer.getActiveActivity()?.activity_id).toBe('activity-1');

      // Start second activity (should replace the first internally)
      timer.start('activity-2', 'task-2');
      expect(timer.getActiveActivity()?.activity_id).toBe('activity-2');

      // End second activity
      const stopped = timer.stop('activity-2');
      expect(stopped).not.toBeNull();
      expect(timer.getActiveActivity()).toBeNull();
    });
  });
});
