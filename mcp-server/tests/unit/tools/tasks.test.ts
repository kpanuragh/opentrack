import { TaskTools } from '../../../src/tools/tasks';
import { APIClient } from '../../../src/client/api-client';
import { ValidationError } from '../../../src/utils/errors';
import { Task } from '../../../src/types';

// Mock the APIClient
jest.mock('../../../src/client/api-client');

describe('TaskTools', () => {
  let taskTools: TaskTools;
  let mockApiClient: jest.Mocked<APIClient>;

  const mockTask: Task = {
    id: 'task-1',
    projectId: 'proj-1',
    title: 'Test Task',
    description: 'A test task',
    status: 'todo',
    priority: 'medium',
    createdAt: '2026-03-14T10:00:00Z',
    updatedAt: '2026-03-14T10:00:00Z',
  };

  const mockTask2: Task = {
    id: 'task-2',
    projectId: 'proj-1',
    title: 'Another Task',
    status: 'in-progress',
    priority: 'high',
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
    taskTools = new TaskTools(mockApiClient);
  });

  describe('getTasks', () => {
    it('should fetch tasks for a project successfully', async () => {
      const mockResponse = {
        tasks: [mockTask, mockTask2],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.getTasks('proj-1');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        undefined,
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
      expect(result.tasks).toHaveLength(2);
    });

    it('should return empty list when no tasks exist', async () => {
      const mockResponse = {
        tasks: [],
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.getTasks('proj-1');

      expect(result.tasks).toHaveLength(0);
    });

    it('should trim whitespace from projectId', async () => {
      const mockResponse = { tasks: [] };
      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await taskTools.getTasks('  proj-1  ');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        undefined,
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(taskTools.getTasks(123 as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is null', async () => {
      await expect(taskTools.getTasks(null as unknown)).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is empty', async () => {
      await expect(taskTools.getTasks('  ')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });
  });

  describe('taskExists', () => {
    it('should check if task exists and return true with task details', async () => {
      const mockResponse = {
        exists: true,
        task: { id: 'task-1', name: 'Test Task' },
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.taskExists('proj-1', 'Test Task');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/tasks/search',
        { name: 'Test Task' },
        { mapErrors: true }
      );
      expect(result.exists).toBe(true);
      expect(result.task).toBeDefined();
      expect(result.task?.name).toBe('Test Task');
    });

    it('should return false when task does not exist', async () => {
      const mockResponse = {
        exists: false,
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.taskExists('proj-1', 'Nonexistent Task');

      expect(result.exists).toBe(false);
      expect(result.task).toBeUndefined();
    });

    it('should trim whitespace from projectId and taskName', async () => {
      const mockResponse = { exists: false };
      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await taskTools.taskExists('  proj-1  ', '  Test Task  ');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/projects/proj-1/tasks/search',
        { name: 'Test Task' },
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(taskTools.taskExists(123 as unknown, 'Task')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is empty', async () => {
      await expect(taskTools.taskExists('  ', 'Task')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if taskName is not a string', async () => {
      await expect(taskTools.taskExists('proj-1', 123 as unknown)).rejects.toThrow(
        'Task name must be a string'
      );
    });

    it('should throw ValidationError if taskName is null', async () => {
      await expect(taskTools.taskExists('proj-1', null as unknown)).rejects.toThrow(
        'Task name must be a string'
      );
    });
  });

  describe('createTask', () => {
    it('should create a task with name only', async () => {
      const mockResponse = {
        task: mockTask,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.createTask('proj-1', 'Test Task');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        { name: 'Test Task' },
        { mapErrors: true }
      );
      expect(result.task).toEqual(mockTask);
    });

    it('should create a task with name and description', async () => {
      const mockResponse = {
        task: mockTask,
      };

      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.createTask('proj-1', 'Test Task', 'A test task');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        { name: 'Test Task', description: 'A test task' },
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should trim whitespace from projectId, name and description', async () => {
      const mockResponse = { task: mockTask };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await taskTools.createTask('  proj-1  ', '  Test Task  ', '  A test task  ');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        { name: 'Test Task', description: 'A test task' },
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if projectId is not a string', async () => {
      await expect(taskTools.createTask(123 as unknown, 'Task')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if projectId is empty', async () => {
      await expect(taskTools.createTask('  ', 'Task')).rejects.toThrow(
        'Project ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if name is not a string', async () => {
      await expect(taskTools.createTask('proj-1', 123 as unknown)).rejects.toThrow(
        'Task name must be a string'
      );
    });

    it('should throw ValidationError if name is less than 3 characters', async () => {
      await expect(taskTools.createTask('proj-1', 'ab')).rejects.toThrow(
        'Task name must be at least 3 characters long'
      );
    });

    it('should throw ValidationError if description is not a string', async () => {
      await expect(taskTools.createTask('proj-1', 'Valid Task', 123 as unknown)).rejects.toThrow(
        'Task description must be a string'
      );
    });

    it('should accept null description', async () => {
      const mockResponse = { task: mockTask };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await taskTools.createTask('proj-1', 'Test Task', null as unknown);

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        { name: 'Test Task' },
        { mapErrors: true }
      );
    });

    it('should accept undefined description', async () => {
      const mockResponse = { task: mockTask };
      (mockApiClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      await taskTools.createTask('proj-1', 'Test Task');

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/projects/proj-1/tasks',
        { name: 'Test Task' },
        { mapErrors: true }
      );
    });
  });

  describe('getTaskDetails', () => {
    it('should fetch task details successfully', async () => {
      const mockResponse = {
        task: mockTask,
      };

      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await taskTools.getTaskDetails('task-1');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/tasks/task-1',
        undefined,
        { mapErrors: true }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should trim whitespace from taskId', async () => {
      const mockResponse = { task: mockTask };
      (mockApiClient.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      await taskTools.getTaskDetails('  task-1  ');

      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/tasks/task-1',
        undefined,
        { mapErrors: true }
      );
    });

    it('should throw ValidationError if taskId is not a string', async () => {
      await expect(taskTools.getTaskDetails(123 as unknown)).rejects.toThrow(
        'Task ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if taskId is null', async () => {
      await expect(taskTools.getTaskDetails(null as unknown)).rejects.toThrow(
        'Task ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if taskId is empty', async () => {
      await expect(taskTools.getTaskDetails('  ')).rejects.toThrow(
        'Task ID must be a non-empty string'
      );
    });

    it('should throw ValidationError if taskId is undefined', async () => {
      await expect(taskTools.getTaskDetails(undefined as unknown)).rejects.toThrow(
        'Task ID must be a non-empty string'
      );
    });
  });
});
