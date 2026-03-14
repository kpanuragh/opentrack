// Backend API Types

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  taskId?: string;
  projectId?: string;
  type: 'task_work' | 'learning' | 'break' | 'meeting' | 'other';
  startTime: string;
  endTime?: string;
  duration?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Repository {
  id: string;
  name: string;
  owner: string;
  url: string;
  createdAt: string;
}

export interface Commit {
  id: string;
  repositoryId: string;
  hash: string;
  message: string;
  author: string;
  timestamp: string;
  createdAt: string;
}

// Generic MCP Response Type

export interface MCPResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

// Timer State

export interface TimerState {
  isRunning: boolean;
  currentActivityId?: string;
  startTime?: string;
  activityType?: Activity['type'];
  taskId?: string;
  projectId?: string;
}

// Tool Parameter Interfaces

export interface StartActivityParams {
  type: Activity['type'];
  taskId?: string;
  projectId?: string;
  notes?: string;
}

export interface EndActivityParams {
  notes?: string;
}

export interface CreateProjectParams {
  name: string;
  description?: string;
}

export interface CreateTaskParams {
  projectId: string;
  title: string;
  description?: string;
  priority?: Task['priority'];
}

export interface UpdateTaskParams {
  taskId: string;
  status?: Task['status'];
  priority?: Task['priority'];
  description?: string;
}

export interface GetProjectParams {
  projectId: string;
}

export interface ListProjectsParams {
  page?: number;
  limit?: number;
}

export interface ListTasksParams {
  projectId: string;
  status?: Task['status'];
  page?: number;
  limit?: number;
}

export interface GetActivityParams {
  activityId: string;
}

export interface ListActivitiesParams {
  taskId?: string;
  projectId?: string;
  page?: number;
  limit?: number;
}

export interface LinkRepositoryParams {
  projectId: string;
  repositoryUrl: string;
}

export interface GetRepositoryCommitsParams {
  repositoryId: string;
  limit?: number;
}
