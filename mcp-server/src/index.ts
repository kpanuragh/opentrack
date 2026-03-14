import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import config, { APIClientConfig } from './config.js';
import { APIClient } from './client/api-client.js';
import { TimerManager } from './state/timer-manager.js';
import { ProjectTools } from './tools/projects.js';
import { TaskTools } from './tools/tasks.js';
import { RepositoryTools } from './tools/repositories.js';
import { ActivityTools } from './tools/activities.js';
import { ContextTools } from './tools/context.js';
import { formatError } from './utils/errors.js';

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
}

export class ActivityTrackerMCPServer {
  private server: Server;
  private apiClient: APIClient;
  private timerManager: TimerManager;
  private projectTools: ProjectTools;
  private taskTools: TaskTools;
  private repositoryTools: RepositoryTools;
  private activityTools: ActivityTools;
  private contextTools: ContextTools;

  constructor(apiConfig?: APIClientConfig) {
    // Create server instance
    this.server = new Server(
      {
        name: 'activity-tracker-mcp',
        version: '0.1.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // Initialize API client with provided config or from environment
    const finalApiConfig: APIClientConfig = apiConfig || {
      baseURL: config.backend.url,
      token: config.backend.apiToken,
      timeout: 30000,
    };

    this.apiClient = new APIClient(finalApiConfig);
    this.timerManager = new TimerManager();

    // Initialize tool handlers
    this.projectTools = new ProjectTools(this.apiClient);
    this.taskTools = new TaskTools(this.apiClient);
    this.repositoryTools = new RepositoryTools(this.apiClient);
    this.activityTools = new ActivityTools(this.apiClient, this.timerManager);
    this.contextTools = new ContextTools(this.timerManager);

    // Register tool handler for all tools/call requests
    this.server.setRequestHandler(
      CallToolRequestSchema,
      this.handleToolCall.bind(this)
    );
  }

  /**
   * Define all 14 MCP tools
   */
  private getToolDefinitions(): ToolDefinition[] {
    return [
      {
        name: 'get_projects',
        description: 'Get all projects',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'create_project',
        description: 'Create a new project with the given name and optional description',
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Project name (must be at least 3 characters)',
            },
            description: {
              type: 'string',
              description: 'Optional project description',
            },
          },
          required: ['name'],
        },
      },
      {
        name: 'get_project_details',
        description: 'Get details for a specific project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
          },
          required: ['projectId'],
        },
      },
      {
        name: 'get_tasks',
        description: 'Get all tasks for a project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
          },
          required: ['projectId'],
        },
      },
      {
        name: 'task_exists',
        description: 'Check if a task exists by name in a project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            taskName: {
              type: 'string',
              description: 'Task name to search for',
            },
          },
          required: ['projectId', 'taskName'],
        },
      },
      {
        name: 'create_task',
        description: 'Create a new task in a project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            name: {
              type: 'string',
              description: 'Task name (must be at least 3 characters)',
            },
            description: {
              type: 'string',
              description: 'Optional task description',
            },
          },
          required: ['projectId', 'name'],
        },
      },
      {
        name: 'get_task_details',
        description: 'Get details for a specific task',
        inputSchema: {
          type: 'object',
          properties: {
            taskId: {
              type: 'string',
              description: 'Task ID',
            },
          },
          required: ['taskId'],
        },
      },
      {
        name: 'get_project_repositories',
        description: 'Get all repositories linked to a project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
          },
          required: ['projectId'],
        },
      },
      {
        name: 'link_repository',
        description: 'Link a repository to a project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            repositoryUrl: {
              type: 'string',
              description: 'Repository URL (GitHub or GitLab HTTPS URL)',
            },
          },
          required: ['projectId', 'repositoryUrl'],
        },
      },
      {
        name: 'get_recent_commits',
        description: 'Get recent commits for a project',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            limit: {
              type: 'number',
              description: 'Maximum number of commits to return (1-100, default 5)',
            },
          },
          required: ['projectId'],
        },
      },
      {
        name: 'start_activity',
        description: 'Start a new activity and begin timing',
        inputSchema: {
          type: 'object',
          properties: {
            taskId: {
              type: 'string',
              description: 'Task ID to associate with the activity',
            },
            description: {
              type: 'string',
              description: 'Description of the activity',
            },
          },
          required: ['taskId', 'description'],
        },
      },
      {
        name: 'log_activity_update',
        description: 'Log an update to an ongoing activity',
        inputSchema: {
          type: 'object',
          properties: {
            activityId: {
              type: 'string',
              description: 'Activity ID',
            },
            changes: {
              type: 'object',
              description: 'Object containing changes to log',
            },
          },
          required: ['activityId', 'changes'],
        },
      },
      {
        name: 'end_activity',
        description: 'End an activity and stop timing',
        inputSchema: {
          type: 'object',
          properties: {
            activityId: {
              type: 'string',
              description: 'Activity ID to end',
            },
            commitHashes: {
              type: 'array',
              items: {
                type: 'string',
              },
              description: 'Optional array of commit hashes',
            },
            finalNotes: {
              type: 'string',
              description: 'Optional final notes',
            },
          },
          required: ['activityId'],
        },
      },
      {
        name: 'get_current_context',
        description: 'Get the current context including any active activity',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    ];
  }

  /**
   * Handle tool calls from MCP client
   */
  private async handleToolCall(request: any): Promise<any> {
    const { params } = request;
    const name = params.name;
    const args = params.arguments || {};

    try {
      let result: any;

      switch (name) {
        case 'get_projects':
          result = await this.projectTools.getProjects();
          break;

        case 'create_project':
          result = await this.projectTools.createProject(args.name, args.description);
          break;

        case 'get_project_details':
          result = await this.projectTools.getProjectDetails(args.projectId);
          break;

        case 'get_tasks':
          result = await this.taskTools.getTasks(args.projectId);
          break;

        case 'task_exists':
          result = await this.taskTools.taskExists(args.projectId, args.taskName);
          break;

        case 'create_task':
          result = await this.taskTools.createTask(
            args.projectId,
            args.name,
            args.description
          );
          break;

        case 'get_task_details':
          result = await this.taskTools.getTaskDetails(args.taskId);
          break;

        case 'get_project_repositories':
          result = await this.repositoryTools.getProjectRepositories(args.projectId);
          break;

        case 'link_repository':
          result = await this.repositoryTools.linkRepository(
            args.projectId,
            args.repositoryUrl
          );
          break;

        case 'get_recent_commits':
          result = await this.repositoryTools.getRecentCommits(
            args.projectId,
            args.limit
          );
          break;

        case 'start_activity':
          result = await this.activityTools.startActivity(
            args.taskId,
            args.description
          );
          break;

        case 'log_activity_update':
          result = await this.activityTools.logActivityUpdate(
            args.activityId,
            args.changes
          );
          break;

        case 'end_activity':
          result = await this.activityTools.endActivity(
            args.activityId,
            args.commitHashes,
            args.finalNotes
          );
          break;

        case 'get_current_context':
          result = await this.contextTools.getCurrentContext();
          break;

        default:
          throw new Error(`Unknown tool: ${name}`);
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      const formattedError = formatError(error);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(formattedError, null, 2),
            isError: true,
          },
        ],
      };
    }
  }

  /**
   * Get array of all tool names
   */
  getToolNames(): string[] {
    return this.getToolDefinitions().map((tool) => tool.name);
  }

  /**
   * Start the MCP server
   */
  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.log('Activity Tracker MCP Server started');
    console.log(`Environment: ${config.server.env}`);
    console.log(`Backend URL: ${config.backend.url}`);
    console.log(`Tools available: ${this.getToolNames().join(', ')}`);
  }
}

// Main execution
async function main() {
  try {
    const server = new ActivityTrackerMCPServer();
    await server.start();
  } catch (error) {
    console.error('Failed to start MCP server:', error);
    process.exit(1);
  }
}

main().catch(console.error);
