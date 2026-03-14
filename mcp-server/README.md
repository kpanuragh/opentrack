# Activity Tracker MCP Server

The Activity Tracker MCP Server is a Model Context Protocol (MCP) server that enables Claude and other AI assistants to integrate with the Activity Tracker backend. It provides a unified interface for managing projects, tasks, activities, and repositories through a set of 14 carefully designed tools.

## Overview

The MCP server acts as a bridge between Claude and the Activity Tracker backend, allowing AI assistants to:
- Manage projects and tasks programmatically
- Track time spent on activities
- Link and monitor code repositories
- View current activity context and elapsed time
- Search for and create project resources

### Key Features

- **Project Management**: Create and retrieve projects with descriptions
- **Task Management**: Manage tasks within projects, check task existence
- **Activity Tracking**: Start, update, and end work activities with automatic timing
- **Repository Integration**: Link GitHub/GitLab repositories and retrieve recent commits
- **Real-time Context**: Get current activity status with elapsed time tracking
- **Error Handling**: Comprehensive error handling with clear, actionable messages
- **Timer Management**: Automatic timer tracking for activities with sequential support

## Installation

### Prerequisites
- Node.js 18.0.0 or higher
- npm or yarn
- Access to Activity Tracker backend API

### Setup

1. Clone the repository:
```bash
git clone https://github.com/yourusername/activity-tracker.git
cd activity-tracker/mcp-server
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

4. Edit `.env` with your configuration:
```env
BACKEND_URL=http://localhost:3000
BACKEND_API_TOKEN=your-api-token-here
NODE_ENV=development
LOG_LEVEL=info
```

## Running

### Development

Start the MCP server in development mode with auto-reloading:

```bash
npm run dev
```

The server will connect via stdio (standard input/output) and be ready to receive tool calls from Claude.

### Production

Build and run in production:

```bash
npm run build
npm start
```

### Testing

Run the full test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Available Tools

The MCP server provides 14 tools for managing activity tracking:

### Project Tools

#### `get_projects`
Retrieve all projects from the backend.

**Parameters**: None

**Returns**:
```json
{
  "projects": [
    {
      "id": "proj-1",
      "name": "My Project",
      "description": "Project description",
      "createdAt": "2026-03-14T10:00:00Z",
      "updatedAt": "2026-03-14T10:00:00Z"
    }
  ]
}
```

#### `create_project`
Create a new project.

**Parameters**:
- `name` (string, required): Project name (minimum 3 characters)
- `description` (string, optional): Project description

**Returns**:
```json
{
  "project": {
    "id": "proj-1",
    "name": "My Project",
    "description": "Project description",
    "createdAt": "2026-03-14T10:00:00Z",
    "updatedAt": "2026-03-14T10:00:00Z"
  }
}
```

#### `get_project_details`
Get detailed information about a specific project.

**Parameters**:
- `projectId` (string, required): Project ID

**Returns**:
```json
{
  "project": {
    "id": "proj-1",
    "name": "My Project",
    "description": "Project description",
    "createdAt": "2026-03-14T10:00:00Z",
    "updatedAt": "2026-03-14T10:00:00Z"
  }
}
```

### Task Tools

#### `get_tasks`
Get all tasks for a specific project.

**Parameters**:
- `projectId` (string, required): Project ID

**Returns**:
```json
{
  "tasks": [
    {
      "id": "task-1",
      "projectId": "proj-1",
      "title": "Task Title",
      "description": "Task description",
      "status": "todo",
      "priority": "high",
      "createdAt": "2026-03-14T10:00:00Z",
      "updatedAt": "2026-03-14T10:00:00Z"
    }
  ]
}
```

#### `task_exists`
Check if a task with a specific name exists in a project.

**Parameters**:
- `projectId` (string, required): Project ID
- `taskName` (string, required): Task name to search for

**Returns**:
```json
{
  "exists": true,
  "task": {
    "id": "task-1",
    "name": "Task Title"
  }
}
```

#### `create_task`
Create a new task in a project.

**Parameters**:
- `projectId` (string, required): Project ID
- `name` (string, required): Task name (minimum 3 characters)
- `description` (string, optional): Task description

**Returns**:
```json
{
  "task": {
    "id": "task-1",
    "projectId": "proj-1",
    "title": "Task Title",
    "description": "Task description",
    "status": "todo",
    "priority": "high",
    "createdAt": "2026-03-14T10:00:00Z",
    "updatedAt": "2026-03-14T10:00:00Z"
  }
}
```

#### `get_task_details`
Get detailed information about a specific task.

**Parameters**:
- `taskId` (string, required): Task ID

**Returns**:
```json
{
  "task": {
    "id": "task-1",
    "projectId": "proj-1",
    "title": "Task Title",
    "description": "Task description",
    "status": "todo",
    "priority": "high",
    "createdAt": "2026-03-14T10:00:00Z",
    "updatedAt": "2026-03-14T10:00:00Z"
  }
}
```

### Repository Tools

#### `get_project_repositories`
Get all repositories linked to a project.

**Parameters**:
- `projectId` (string, required): Project ID

**Returns**:
```json
{
  "repositories": [
    {
      "id": "repo-1",
      "name": "test-repo",
      "owner": "testowner",
      "url": "https://github.com/testowner/test-repo",
      "createdAt": "2026-03-14T09:00:00Z"
    }
  ]
}
```

#### `link_repository`
Link a GitHub or GitLab repository to a project.

**Parameters**:
- `projectId` (string, required): Project ID
- `repositoryUrl` (string, required): HTTPS URL of the repository (GitHub or GitLab)

**Returns**:
```json
{
  "repository": {
    "id": "repo-1",
    "name": "test-repo",
    "owner": "testowner",
    "url": "https://github.com/testowner/test-repo",
    "createdAt": "2026-03-14T09:00:00Z"
  }
}
```

#### `get_recent_commits`
Get recent commits from repositories linked to a project.

**Parameters**:
- `projectId` (string, required): Project ID
- `limit` (number, optional): Maximum commits to return (1-100, default 5)

**Returns**:
```json
{
  "commits": [
    {
      "id": "commit-1",
      "repositoryId": "repo-1",
      "hash": "abc123def456",
      "message": "Fix bug in header component",
      "author": "Test Author",
      "timestamp": "2026-03-14T11:30:00Z",
      "createdAt": "2026-03-14T11:30:00Z"
    }
  ]
}
```

### Activity Tools

#### `start_activity`
Start a new activity and begin automatic timing.

**Parameters**:
- `taskId` (string, required): Task ID to associate with the activity
- `description` (string, required): Description of the work being done

**Returns**:
```json
{
  "activity": {
    "id": "activity-1",
    "taskId": "task-1",
    "projectId": "proj-1",
    "type": "task_work",
    "startTime": "2026-03-14T12:00:00Z",
    "notes": "Working on task",
    "createdAt": "2026-03-14T12:00:00Z",
    "updatedAt": "2026-03-14T12:00:00Z"
  }
}
```

#### `log_activity_update`
Log an update or progress note to an ongoing activity.

**Parameters**:
- `activityId` (string, required): Activity ID
- `changes` (object, required): Changes object with progress information

**Returns**:
```json
{
  "activity": {
    "id": "activity-1",
    "taskId": "task-1",
    "projectId": "proj-1",
    "type": "task_work",
    "startTime": "2026-03-14T12:00:00Z",
    "notes": "Fixed header issue",
    "createdAt": "2026-03-14T12:00:00Z",
    "updatedAt": "2026-03-14T12:00:00Z"
  }
}
```

#### `end_activity`
End an activity and stop the timer.

**Parameters**:
- `activityId` (string, required): Activity ID to end
- `commitHashes` (string[], optional): Array of associated commit hashes
- `finalNotes` (string, optional): Final notes for the activity

**Returns**:
```json
{
  "activity": {
    "id": "activity-1",
    "taskId": "task-1",
    "projectId": "proj-1",
    "type": "task_work",
    "startTime": "2026-03-14T12:00:00Z",
    "endTime": "2026-03-14T12:30:00Z",
    "duration": 30,
    "notes": "Completed task",
    "createdAt": "2026-03-14T12:00:00Z",
    "updatedAt": "2026-03-14T12:00:00Z"
  }
}
```

### Context Tools

#### `get_current_context`
Get the current context including any active activity with elapsed time.

**Parameters**: None

**Returns**:
```json
{
  "context": {
    "active_activity": {
      "id": "activity-1",
      "start_time": "2026-03-14T12:00:00Z",
      "elapsed_minutes": 5.25
    }
  }
}
```

Or if no activity is active:
```json
{
  "context": {}
}
```

## Architecture

```
Claude (MCP Client)
    ↓ MCP Protocol (stdio)
┌─────────────────────────────────────────────┐
│   Activity Tracker MCP Server               │
├─────────────────────────────────────────────┤
│  Tool Handlers:                             │
│  ├── ProjectTools                           │
│  ├── TaskTools                              │
│  ├── RepositoryTools                        │
│  ├── ActivityTools                          │
│  └── ContextTools                           │
├─────────────────────────────────────────────┤
│  State Management:                          │
│  └── TimerManager                           │
├─────────────────────────────────────────────┤
│  API Client:                                │
│  ├── HTTP Requests (axios)                  │
│  ├── Error Mapping                          │
│  └── Authentication                         │
└─────────────────────────────────────────────┘
    ↓ REST API
┌─────────────────────────────────────────────┐
│   Activity Tracker Backend                  │
│   (Node.js Express API)                     │
└─────────────────────────────────────────────┘
```

## Configuration

### Environment Variables

- **BACKEND_URL** (required): Base URL of the Activity Tracker backend
  - Example: `http://localhost:3000`

- **BACKEND_API_TOKEN** (required): API token for authentication
  - Example: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

- **NODE_ENV** (optional): Runtime environment
  - Values: `development`, `production`, `test`
  - Default: `development`

- **LOG_LEVEL** (optional): Logging verbosity
  - Values: `debug`, `info`, `warn`, `error`
  - Default: `info`

## Development

### Project Structure

```
mcp-server/
├── src/
│   ├── index.ts              # Main MCP server entry point
│   ├── config.ts             # Configuration management
│   ├── types.ts              # TypeScript type definitions
│   ├── client/
│   │   └── api-client.ts     # HTTP client with error handling
│   ├── state/
│   │   └── timer-manager.ts  # Activity timer state management
│   ├── tools/
│   │   ├── projects.ts       # Project management tools
│   │   ├── tasks.ts          # Task management tools
│   │   ├── repositories.ts   # Repository integration tools
│   │   ├── activities.ts     # Activity tracking tools
│   │   └── context.ts        # Context and status tools
│   └── utils/
│       ├── errors.ts         # Custom error classes
│       └── validation.ts     # Input validation utilities
├── tests/
│   ├── unit/                 # Unit tests for individual components
│   ├── integration/          # Integration tests for tool workflows
│   └── setup.ts              # Test configuration
├── dist/                     # Compiled JavaScript output
├── package.json              # Project dependencies
├── tsconfig.json             # TypeScript configuration
└── jest.config.js            # Jest testing configuration
```

### Building

Compile TypeScript to JavaScript:

```bash
npm run build
```

Output is generated in the `dist/` directory.

### Type Checking

Check for TypeScript errors without compiling:

```bash
npx tsc --noEmit
```

## Usage Examples

### Example 1: Create a Project and Task

```
User: Create a project called "Website Redesign" and add a task "Update homepage"

Claude would call:
1. create_project(name: "Website Redesign", description: "Redesign the company website")
2. get_projects() - to get the new project ID
3. create_task(projectId: "proj-123", name: "Update homepage", description: "Redesign the homepage")
```

### Example 2: Start and End an Activity

```
User: I'm starting work on updating the homepage

Claude would call:
1. start_activity(taskId: "task-456", description: "Updating homepage design")
   - Server automatically starts a timer
2. [User works for 30 minutes]
3. log_activity_update(activityId: "activity-789", changes: {progress: "50% complete"})
4. get_current_context() - to show elapsed time
5. end_activity(activityId: "activity-789", commitHashes: ["abc123"], finalNotes: "Homepage updated and merged")
   - Server automatically stops the timer and calculates elapsed time
```

### Example 3: Track Commits During Project Work

```
User: What commits have we made recently on this project?

Claude would call:
1. get_recent_commits(projectId: "proj-123", limit: 10)
   - Returns 10 most recent commits from all linked repositories
```

## Error Handling

The MCP server implements comprehensive error handling with the following error types:

- **ValidationError (400)**: Invalid input parameters or schema violations
- **AuthenticationError (401)**: Invalid or missing authentication credentials
- **NotFoundError (404)**: Requested resource does not exist
- **ConflictError (409)**: Resource conflict (e.g., duplicate project name)
- **InternalError (500)**: Unexpected server errors

All errors are returned in a consistent format:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Project name must be at least 3 characters long"
}
```

## Testing

### Unit Tests

Test individual tool handlers and components:

```bash
npm test -- tests/unit/
```

### Integration Tests

Test tool workflows and interactions:

```bash
npm test -- tests/integration/
```

### Test Coverage

Check test coverage:

```bash
npm test -- --coverage
```

Target coverage: 80%+ across all modules

## Integration with Claude

To use this MCP server with Claude:

1. Ensure the server is running on stdio
2. Configure Claude's MCP client settings to point to this server
3. Claude will automatically discover and use the 14 available tools
4. Tools are called naturally through conversation

Example interaction:

```
User: Create a project called "Mobile App" and start tracking work on the home screen

Claude: I'll help you create the project and start tracking work.

[Claude calls create_project("Mobile App")]
[Claude calls create_task(projectId, "Home screen design")]
[Claude calls start_activity(taskId, "Designing home screen")]

Now tracking your work on the home screen. You can tell me when you've made progress or when you're done!
```

## Troubleshooting

### Connection Issues

If the server fails to connect:
1. Verify `BACKEND_URL` and `BACKEND_API_TOKEN` are correct
2. Ensure the backend service is running and accessible
3. Check network connectivity and firewall settings

### Authentication Errors

If you receive authentication errors:
1. Verify the `BACKEND_API_TOKEN` is valid
2. Check that the token hasn't expired
3. Ensure the token has the necessary permissions

### Timer Issues

If the timer isn't working:
1. Verify that `start_activity` is called before `end_activity`
2. Ensure activities are ended before starting new ones
3. Check that the timer isn't being reset unexpectedly

## Support

For issues, questions, or contributions:
- File an issue on GitHub
- Check existing documentation
- Review test cases for examples

## License

MIT License - See LICENSE file for details
