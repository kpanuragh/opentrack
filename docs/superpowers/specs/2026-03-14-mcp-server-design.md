# Activity Tracker MCP Server Design

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan.

**Goal:** Build an MCP server that enables Claude to help you interactively manage tasks, projects, and log activities while tracking time and commits.

**Architecture:** Hybrid stateless MCP server between Claude and Activity Tracker backend. Claude drives conversational flow; server manages business logic (timers, data persistence, API calls to backend).

**Tech Stack:** Node.js + TypeScript, MCP SDK (`@modelcontextprotocol/sdk`), REST API client for Activity Tracker backend

---

## System Architecture

### Component Overview

```
Claude Desktop/API
    ↓ (MCP Protocol)
MCP Server (Node.js + TypeScript)
├── Tool Handlers
│   ├── Project Management
│   ├── Task Management
│   ├── Repository Tracking
│   ├── Activity Logging
│   └── Timer Management
├── API Client (calls backend)
└── State Management (active timers, sessions)
    ↓ (REST API)
Activity Tracker Backend
├── ProjectService
├── ActivityService
├── RepositoryService
└── CommitService
```

### Data Flow

1. **Claude asks user a question** (e.g., "Which project?")
2. **User responds** with choice or instruction
3. **Claude calls MCP tool** (e.g., `get_projects()`)
4. **MCP server calls backend API** with authenticated request
5. **Backend processes request** and returns data
6. **MCP server returns result to Claude**
7. **Claude presents data/next question to user**
8. Loop continues until activity is complete

### Authentication

- User provides API token/credentials once to Claude
- MCP server receives token in environment or Claude context
- Every API call includes `Authorization: Bearer <token>`
- Token validation happens on backend
- If 401 response: Claude prompts user to re-authenticate

---

## MCP Tools Specification

### Project Management Tools

**`get_projects()`**
- Returns: `{ projects: [{ id, name, description, status, created_at }] }`
- Purpose: Claude shows list to user and asks "which project?"
- Error: 401 if auth invalid, 500 if backend error

**`create_project(name: string, description: string)`**
- Params: `name` (required, 3+ chars), `description` (optional)
- Returns: `{ project: { id, name, description, status: 'active', created_at } }`
- Purpose: Create new project if user says "new project"
- Error: 400 if validation fails, 409 if duplicate

**`get_project_details(projectId: string)`**
- Returns: `{ project: { id, name, description, status, created_at, repository_count, task_count } }`
- Purpose: Get full project info for context
- Error: 404 if not found, 401 if unauthorized

### Task Management Tools

**`get_tasks(projectId: string)`**
- Returns: `{ tasks: [{ id, name, description, status, created_at }] }`
- Purpose: Show available tasks; Claude asks "which task?"
- Error: 404 if project not found

**`task_exists(projectId: string, taskName: string)`**
- Returns: `{ exists: boolean, task?: { id, name } }`
- Purpose: Check before creating; avoid duplicates
- Error: 404 if project not found

**`create_task(projectId: string, name: string, description: string)`**
- Params: `projectId`, `name` (3+ chars), `description` (optional)
- Returns: `{ task: { id, name, description, status: 'open', created_at, project_id } }`
- Purpose: Create task if doesn't exist
- Error: 400 validation, 404 project not found, 409 duplicate

**`get_task_details(taskId: string)`**
- Returns: `{ task: { id, name, description, status, created_at, project_id } }`
- Purpose: Get full task info
- Error: 404 if not found

### Repository & Commit Tools

**`get_project_repositories(projectId: string)`**
- Returns: `{ repositories: [{ id, url, name, last_synced }] }`
- Purpose: Show which repos are linked to project
- Error: 404 if project not found

**`link_repository(projectId: string, repositoryUrl: string)`**
- Params: `projectId`, `repositoryUrl` (full GitHub/GitLab URL)
- Returns: `{ repository: { id, url, name, last_synced } }`
- Purpose: Link a repository to a project
- Error: 400 invalid URL, 404 project not found, 409 already linked

**`get_recent_commits(projectId: string, limit: number = 5)`**
- Params: `projectId`, `limit` (optional, default 5)
- Returns: `{ commits: [{ hash, message, author, timestamp, files_changed }] }`
- Purpose: Fetch recent commits from all linked repos
- Error: 404 project not found, 400 if no repos linked (return empty list)

### Activity Logging & Timer Tools

**`start_activity(taskId: string, description: string)`**
- Params: `taskId`, `description` (what you're starting to work on)
- Returns: `{ activity: { id, task_id, start_time, description, status: 'in_progress' } }`
- Purpose: Start timer and begin activity log
- Behavior: If activity already running, pause previous one (warn Claude)
- Error: 404 if task not found

**`log_activity_update(activityId: string, changes: string)`**
- Params: `activityId`, `changes` (what changed; e.g., "Fixed header, updated CSS")
- Returns: `{ activity: { id, start_time, updates: [...], status: 'in_progress' } }`
- Purpose: Log incremental updates without ending activity
- Behavior: Append to activity notes; timer keeps running
- Error: 404 if activity not found

**`end_activity(activityId: string, commitHashes: string[], finalNotes: string)`**
- Params: `activityId`, `commitHashes` (array of commit SHAs), `finalNotes` (optional summary)
- Returns: `{ activity: { id, task_id, start_time, end_time, duration_minutes, commits: [...], description, notes } }`
- Purpose: Stop timer, log commits, finalize activity
- Behavior: Calculate duration, link commits, close activity
- Error: 404 if activity not found, 400 if no end time

### Context Tool

**`get_current_context()`**
- Returns: `{ context: { active_project?: { id, name }, active_task?: { id, name }, active_activity?: { id, start_time, elapsed_minutes } } }`
- Purpose: Claude can check if you're already in the middle of something
- Behavior: Returns null/empty if nothing active
- Error: None (always succeeds)

---

## Interaction Workflow

### Typical Conversation Flow

```
Claude: "Hey! Let's log some activity. What project are you working on?"
[Claude → get_projects()]

Claude: "I see: Website Redesign, API Development, Mobile App. Which one?"
User: "Website Redesign"

Claude: "Got it. What task are you working on?"
[Claude → get_tasks('website-redesign')]

Claude: "I see: Design Homepage, Build Checkout, Fix Navigation. Or create new?"
User: "Fix Navigation bug"
[Claude → task_exists('website-redesign', 'Fix Navigation bug')]
[Task exists, Claude continues]

Claude: "Starting timer on 'Fix Navigation bug'. Tell me what you changed."
[Claude → start_activity('fix-nav-task-id', 'Started fixing navigation bug')]

User: "I updated the header component and fixed the alignment"
[Claude → log_activity_update('activity-id', 'Updated header.tsx, fixed alignment')]

Claude: "Got it. What about commits? I'll check recent ones..."
[Claude → get_recent_commits('website-redesign')]

Claude: "I see you committed: 'style: fix header alignment' and 'refactor: simplify nav logic'. Should I link these?"
User: "Yes, both"

User: "Done"
[Claude → end_activity('activity-id', ['abc123...', 'def456...'], 'Completed header navigation fix')]

Claude: "✓ Logged! 2 hours 15 minutes on 'Fix Navigation bug' with 2 commits."
```

### Edge Cases & Handling

**Task Doesn't Exist:**
- Claude asks: "Should I create 'New Task Name'?"
- User: "Yes"
- Claude creates task, then starts activity

**No Repositories Linked:**
- Claude: "No repos linked to this project yet. Want to link one?"
- If yes: Claude calls `link_repository()` and fetches commits
- If no: Continue without commit tracking

**Activity Already Running:**
- Claude detects via `get_current_context()`
- Claude: "You have an active task. Finish it first?"
- User can say "yes" (end previous) or "cancel" (keep going)

**Network/Auth Failure:**
- MCP server catches error and returns clear message
- Claude: "I couldn't reach your server. Check your token?"
- User re-authenticates or retries

---

## Data Models & Integration

### Activity Record (Logged)

```typescript
{
  id: string;
  task_id: string;
  project_id: string;
  start_time: ISO8601;
  end_time?: ISO8601;
  duration_minutes?: number;
  description: string;
  updates: string[]; // incremental changes
  commits: Array<{ hash, message }>;
  notes?: string;
  status: 'in_progress' | 'completed';
}
```

### Project Record

```typescript
{
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'archived';
  repository_ids: string[];
  created_at: ISO8601;
}
```

### Timer State (MCP Server Memory)

```typescript
{
  activity_id: string;
  task_id: string;
  start_time: Date;
  get elapsed_minutes(): number; // calculated on demand
}
```

---

## Implementation Approach

### Phase 1: Core Infrastructure (2-3 hours)
- [ ] Create MCP server project (Node.js + TypeScript)
- [ ] Set up MCP SDK scaffolding
- [ ] Implement API client wrapper (calls Activity Tracker backend)
- [ ] Implement authentication (token handling)

### Phase 2: Project & Task Tools (1-2 hours)
- [ ] Implement `get_projects()`, `create_project()`, `get_project_details()`
- [ ] Implement `get_tasks()`, `task_exists()`, `create_task()`, `get_task_details()`
- [ ] Wire to backend API calls
- [ ] Test each tool

### Phase 3: Activity & Timer Tools (1-2 hours)
- [ ] Implement timer state management (in-memory)
- [ ] Implement `start_activity()`, `log_activity_update()`, `end_activity()`
- [ ] Persist activities to backend
- [ ] Test timer calculations

### Phase 4: Repository & Commit Tools (1 hour)
- [ ] Implement `get_project_repositories()`, `link_repository()`
- [ ] Implement `get_recent_commits()` (fetch from backend)
- [ ] Test commit linking

### Phase 5: Context & Polish (30 mins)
- [ ] Implement `get_current_context()`
- [ ] Error handling across all tools
- [ ] End-to-end testing with Claude

---

## Testing Strategy

**Unit Tests:**
- Tool handlers (mocked API responses)
- Timer calculations
- Data validation

**Integration Tests:**
- MCP server ↔ Activity Tracker API calls
- Full workflow (start → update → end activity)
- Error cases (401, 404, 400)

**E2E Tests (Manual with Claude):**
- Test typical workflow with Claude
- Test edge cases (task exists, repos not linked, auth failure)
- Verify timer accuracy
- Verify commits are linked

---

## Security & Error Handling

**Security:**
- All API calls require valid token
- Token never logged or exposed
- MCP server validates inputs (name length, URLs, etc.)
- Backend handles authorization (who owns what)

**Error Handling:**
- All errors return structured `{ error: string, code: string }` responses
- Claude catches errors and guides user (retry, re-auth, etc.)
- Failed activity end retries with same data
- Network failures don't lose data (activity in DB even if client fails)

---

## Future Enhancements (Out of Scope for v1)

- Session persistence (resume activities across Claude sessions)
- Webhook notifications (alert on long activities)
- Analytics summaries (monthly reports from Claude)
- Team collaboration (multi-user activities)
- Advanced commit filtering (by language, size, etc.)
