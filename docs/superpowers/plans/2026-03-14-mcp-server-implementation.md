# MCP Server Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan.

**Goal:** Build an MCP server that enables Claude to interactively manage tasks, projects, and log activities with time tracking and commit integration.

**Architecture:** Node.js + TypeScript MCP server that wraps Activity Tracker backend API. Implements 14 tools across 5 categories (projects, tasks, repositories, activities, context) with in-memory timer state management.

**Tech Stack:** Node.js 18+, TypeScript 5+, `@modelcontextprotocol/sdk`, axios for HTTP client, Jest for testing

---

## Implementation Phases

### Phase 1: Project Setup & Infrastructure
- Initialize Node.js project with TypeScript
- Set up configuration and environment variables
- Create type definitions and error handling utilities

### Phase 2: API Client & State Management
- Implement HTTP API client with authentication
- Create timer manager for activity time tracking
- Add validation and error response formatting

### Phase 3: Tool Handlers - Part 1
- Implement project management tools (get, create, details)
- Implement task management tools (get, create, check existence)
- Implement repository tools (get, link, fetch commits)

### Phase 4: Tool Handlers - Part 2
- Implement activity logging tools (start, update, end)
- Implement context tool (get current state)
- Add comprehensive error handling

### Phase 5: MCP Server Integration & Testing
- Create main MCP server with tool registration
- Implement tool call handlers and routing
- Add integration tests and E2E workflow tests
- Create documentation and deployment guide

### Phase 6: Build & Deployment
- Build TypeScript to JavaScript
- Create startup scripts
- Document configuration and usage

---

## Files to Create

**Project Setup:**
- `mcp-server/package.json` - npm project file
- `mcp-server/tsconfig.json` - TypeScript configuration
- `mcp-server/jest.config.js` - Test configuration
- `mcp-server/.env.example` - Environment template

**Source Code:**
- `mcp-server/src/index.ts` - Main MCP server
- `mcp-server/src/types.ts` - TypeScript interfaces
- `mcp-server/src/config.ts` - Configuration loader
- `mcp-server/src/client/api-client.ts` - HTTP API client
- `mcp-server/src/state/timer-manager.ts` - Timer state management
- `mcp-server/src/tools/projects.ts` - Project tools
- `mcp-server/src/tools/tasks.ts` - Task tools
- `mcp-server/src/tools/repositories.ts` - Repository tools
- `mcp-server/src/tools/activities.ts` - Activity tools
- `mcp-server/src/tools/context.ts` - Context tool
- `mcp-server/src/utils/errors.ts` - Error handling
- `mcp-server/src/utils/validation.ts` - Input validation

**Tests:**
- `mcp-server/tests/unit/config.test.ts`
- `mcp-server/tests/unit/api-client.test.ts`
- `mcp-server/tests/unit/timer-manager.test.ts`
- `mcp-server/tests/unit/tools/projects.test.ts`
- `mcp-server/tests/unit/tools/tasks.test.ts`
- `mcp-server/tests/unit/tools/repositories.test.ts`
- `mcp-server/tests/unit/tools/activities.test.ts`
- `mcp-server/tests/unit/tools/context.test.ts`
- `mcp-server/tests/integration/end-to-end.test.ts`

**Documentation:**
- `mcp-server/README.md` - Project documentation

---

## Key Implementation Details

### 14 MCP Tools to Implement

**Project Management (3):**
- `get_projects()` - List all projects
- `create_project(name, description)` - Create new project
- `get_project_details(projectId)` - Get project info

**Task Management (4):**
- `get_tasks(projectId)` - List tasks
- `task_exists(projectId, taskName)` - Check if task exists
- `create_task(projectId, name, description)` - Create task
- `get_task_details(taskId)` - Get task info

**Repository & Commits (3):**
- `get_project_repositories(projectId)` - List linked repos
- `link_repository(projectId, repositoryUrl)` - Link repo
- `get_recent_commits(projectId, limit)` - Get commits

**Activity Logging (3):**
- `start_activity(taskId, description)` - Start timer
- `log_activity_update(activityId, changes)` - Log changes
- `end_activity(activityId, commitHashes, finalNotes)` - End timer

**Context (1):**
- `get_current_context()` - Get active project/task/activity

### Authentication
- User provides API token via environment variable
- Token included in every API request header
- Backend validates token and returns 401 on invalid token

### Timer Management
- In-memory timer state (JavaScript Date objects)
- Start timer when activity begins
- Calculate elapsed minutes on demand
- Stop timer and calculate total duration on activity end

### Error Handling
- Input validation for all parameters
- HTTP error mapping (400, 401, 404, 409, 500)
- Graceful error responses with code and message
- Claude gets clear error messages to guide user

---

## Development Approach

**TDD (Test-Driven Development):**
1. Write failing test first (RED)
2. Implement minimal code to pass test (GREEN)
3. Refactor if needed (IMPROVE)
4. Commit after each passing test

**Frequent Commits:**
- Commit after each tool implementation
- Commit after test suite passes
- Commit documentation changes separately

**Testing:**
- Unit tests for each tool handler
- Unit tests for API client, timer manager, validation
- Integration E2E test for full workflow
- All tests must pass before merging

---

## Expected Outcomes

✅ Fully functional MCP server with 14 tools
✅ All tools tested with unit + integration tests
✅ Proper error handling and validation
✅ Timer-based activity tracking
✅ Repository linking and commit tracking
✅ Claude can interactively manage projects, tasks, and activities
✅ Complete documentation and README

---

## Success Criteria

- [ ] All 14 tools implemented and tested
- [ ] Build passes with no errors
- [ ] All tests passing (unit + integration)
- [ ] Can start MCP server successfully
- [ ] Can connect Claude to server
- [ ] Full interactive workflow works with Claude
- [ ] Documentation complete and accurate
