# Repository Management, Commit Tracking & Code Activity Integration - Design Specification

**Date**: 2026-03-14
**Version**: 1.0
**Status**: Design Phase
**Scope**: Phase 2 MVP - Git repository integration with automatic commit tracking and activity linking

---

## 1. Executive Summary

A comprehensive git integration system for developers tracking code work across multiple repositories. Repositories are discovered or manually added, commits are synced via webhooks and polling, and automatically linked to projects and code activities. Provides visibility into code contributions with analytics and timeline integration.

**Core Promise**: See all your commits, which projects they belong to, and what activities they're tied to—all synced automatically from your git repositories.

---

## 2. Problem Statement

Developers work with multiple git repositories but lack integrated visibility:
- **No centralized commit tracking**: Commits scattered across GitHub, GitLab, Bitbucket
- **Hard to correlate commits to work**: Don't know which commits belong to which project or activity
- **Manual linking required**: Must manually connect code work to tracked activities
- **No sync automation**: Manually tracking commits is tedious and error-prone
- **Lost activity data**: Commits happen but activity records aren't linked

**Goal**: Automatically sync commits from all repositories, intelligently link them to projects and activities, and provide unified visibility.

---

## 3. System Design

### 3.1 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    API Routes Layer                              │
├─────────────────────────────────────────────────────────────────┤
│  POST   /api/repositories (create)                              │
│  GET    /api/repositories (list with filters)                   │
│  GET    /api/repositories/:id (get single)                      │
│  PUT    /api/repositories/:id (update)                          │
│  DELETE /api/repositories/:id (soft delete)                     │
│  POST   /api/repositories/discover (find local repos)           │
│  POST   /api/repositories/:id/sync (manual sync)                │
│  GET    /api/repositories/:id/integrations (list providers)     │
│  POST   /api/repositories/:id/integrations/connect (auth)       │
│  GET    /api/commits (list with filters)                        │
│  GET    /api/commits/:id (get single)                           │
│  GET    /api/repositories/:id/commits (by repo)                 │
│  GET    /api/projects/:id/commits (by project)                  │
│  GET    /api/activities/:id/commits (by activity)               │
│  GET    /api/analytics/commits (dashboard)                      │
├─────────────────────────────────────────────────────────────────┤
│              Service Layer (Business Logic)                      │
├─────────────────────────────────────────────────────────────────┤
│  RepositoryService:                                              │
│  - create/update/delete/list repositories                       │
│  - discoverLocal(scanPath) - scan for .git directories          │
│  - getIntegrations() - available providers                      │
│  - connectIntegration(provider, token) - OAuth                  │
│                                                                  │
│  CommitService:                                                  │
│  - syncRepository(repoId) - pull commits from source            │
│  - autoLinkToProject(commit) - match by repo association        │
│  - autoLinkToActivity(commit) - match by time window ±30min    │
│  - getByProject/Activity/DateRange                              │
│  - calculateStats(activityId) - commit aggregates               │
│                                                                  │
│  CodeActivityService (extended):                                 │
│  - getActivityWithCommits(activityId)                           │
│  - linkCommitsManually(activityId, commitIds)                   │
│  - unlinkCommits(activityId, commitIds)                         │
│  - calculateCommitStats(activityId)                             │
├─────────────────────────────────────────────────────────────────┤
│              Integration Points                                  │
├─────────────────────────────────────────────────────────────────┤
│  ↓ Projects: commits link by repo→project association           │
│  ↓ Activities: commits link by timestamp±30min window           │
│  ↓ Finances: commits can influence billing (optional)           │
│  ↓ Dashboard: commit trends visible in analytics                │
└─────────────────────────────────────────────────────────────────┘
```

**Design Philosophy**: Repositories are integration points. Commits are automatically synced and intelligently linked; manual override available when needed. Activities remain user-created (no auto-detection) but show linked commits automatically.

### 3.2 Data Model

**REPOSITORIES Table**:

```sql
id                  SERIAL PRIMARY KEY
user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
project_id          INTEGER NULL REFERENCES projects(id) ON DELETE SET NULL
repo_name           VARCHAR(255) NOT NULL
description         TEXT NULL
local_path          VARCHAR(500) NULL
remote_url          VARCHAR(500) NULL
provider            VARCHAR(50) NULL  -- 'github', 'gitlab', 'bitbucket', 'local'
webhook_secret      VARCHAR(255) NULL
last_sync_at        TIMESTAMP NULL
is_active           BOOLEAN DEFAULT true
created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP

-- Unique constraints
UNIQUE(user_id, repo_name)
UNIQUE(webhook_secret) WHERE webhook_secret IS NOT NULL

-- Indexes
CREATE INDEX idx_repositories_user_id ON repositories(user_id);
CREATE INDEX idx_repositories_is_active ON repositories(is_active);
CREATE INDEX idx_repositories_project_id ON repositories(project_id);
CREATE INDEX idx_repositories_provider ON repositories(provider);
```

**Key Decisions**:
- `repo_name` must be unique per user (prevents duplicates)
- `local_path` optional (for local repos)
- `remote_url` optional (can have both local + remote)
- `provider` tracks integration source (github/gitlab/bitbucket/local)
- `webhook_secret` stored for webhook authentication
- `last_sync_at` tracks sync status
- `is_active` allows soft-deactivation without data loss

---

**COMMITS Table**:

```sql
id                      SERIAL PRIMARY KEY
user_id                 INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
project_id              INTEGER NULL REFERENCES projects(id) ON DELETE SET NULL
repository_id           INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE
commit_hash             VARCHAR(255) NOT NULL
branch                  VARCHAR(255) NOT NULL
message                 TEXT
author_name             VARCHAR(255)
author_email            VARCHAR(255)
files_changed           INTEGER DEFAULT 0
additions               INTEGER DEFAULT 0
deletions               INTEGER DEFAULT 0
timestamp               TIMESTAMP NOT NULL
linked_code_activity_id INTEGER NULL REFERENCES code_activities(id) ON DELETE SET NULL
created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP

-- Unique constraint (prevents duplicates on re-sync)
UNIQUE(repository_id, commit_hash)

-- Indexes
CREATE INDEX idx_commits_user_id ON commits(user_id);
CREATE INDEX idx_commits_project_id ON commits(project_id);
CREATE INDEX idx_commits_repository_id ON commits(repository_id);
CREATE INDEX idx_commits_linked_activity ON commits(linked_code_activity_id);
CREATE INDEX idx_commits_timestamp ON commits(timestamp);
CREATE INDEX idx_commits_branch ON commits(branch);
```

**Key Decisions**:
- `commit_hash + repository_id` unique to prevent duplicates on re-sync
- `project_id` auto-populated by auto-linking (references project.id)
- `linked_code_activity_id` auto-populated by time-window matching
- All metadata captured: branch, files, additions, deletions, author
- `timestamp` used for activity matching (ISO format)
- Nullable `project_id` and `linked_code_activity_id` allow partial linking

---

**CODE_ACTIVITIES Table (Extended)**:

Add to existing code_activities table:

```sql
-- Add denormalized columns for performance
linked_commits_count    INTEGER DEFAULT 0
total_files_changed     INTEGER DEFAULT 0
total_additions         INTEGER DEFAULT 0
total_deletions         INTEGER DEFAULT 0

-- These are updated when commits are linked/unlinked
-- Enables fast dashboard queries without JOIN
```

---

## 4. API Specification

### 4.1 Repository Management

#### Create Repository (Manual Entry)

```http
POST /api/repositories
Content-Type: application/json
Authorization: Bearer <token>

Request Body:
{
  "repo_name": "my-project",
  "description": "Main project repository",
  "local_path": "/home/user/projects/my-project",
  "remote_url": "https://github.com/user/my-project.git",
  "project_id": 1,
  "provider": "github"  -- optional, auto-detected if possible
}

Response: 201 Created
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 123,
    "repo_name": "my-project",
    "description": "Main project repository",
    "local_path": "/home/user/projects/my-project",
    "remote_url": "https://github.com/user/my-project.git",
    "project_id": 1,
    "provider": "github",
    "webhook_secret": null,
    "last_sync_at": null,
    "is_active": true,
    "created_at": "2026-03-14T10:30:00Z",
    "updated_at": "2026-03-14T10:30:00Z"
  },
  "error": null
}
```

#### List Repositories

```http
GET /api/repositories?is_active=true&limit=50&offset=0
Authorization: Bearer <token>

Query Parameters:
- is_active: Filter by active status (true/false/all)
- provider: Filter by provider (github/gitlab/bitbucket/local)
- project_id: Filter by project (optional)
- limit: Max results (default 50, max 100)
- offset: Pagination offset (default 0)

Response: 200 OK
{
  "success": true,
  "data": [
    { repository objects },
    ...
  ],
  "meta": {
    "total": 15,
    "limit": 50,
    "offset": 0
  },
  "error": null
}
```

#### Get Single Repository

```http
GET /api/repositories/1
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": { repository object with last_sync_at },
  "error": null
}
```

#### Update Repository

```http
PUT /api/repositories/1
Content-Type: application/json
Authorization: Bearer <token>

Request Body (partial):
{
  "description": "Updated description",
  "local_path": "/new/path",
  "project_id": 2,
  "is_active": false
}

Response: 200 OK
{
  "success": true,
  "data": { updated repository object },
  "error": null
}
```

#### Delete Repository (Soft Delete)

```http
DELETE /api/repositories/1
Authorization: Bearer <token>

Response: 204 No Content

Note: Soft delete (sets is_active=false) to preserve commit history
```

#### Discover Local Repositories

```http
POST /api/repositories/discover
Content-Type: application/json
Authorization: Bearer <token>

Request Body (optional):
{
  "scan_path": "/home/user/projects"  -- defaults to home directory
}

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "repo_name": "project-1",
      "local_path": "/home/user/projects/project-1",
      "provider": "local",
      "commit_count": 245
    },
    {
      "repo_name": "project-2",
      "local_path": "/home/user/projects/project-2",
      "provider": "local",
      "commit_count": 89
    }
  ],
  "error": null
}

Note: Returns discovered repos for user to review before adding
```

#### Sync Repository (Manual)

```http
POST /api/repositories/1/sync
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": {
    "repository_id": 1,
    "synced_at": "2026-03-14T10:45:00Z",
    "new_commits_count": 12,
    "commits_linked_to_project": 10,
    "commits_linked_to_activities": 8,
    "errors": []
  },
  "error": null
}
```

#### Get Available Integrations

```http
GET /api/repositories/integrations
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "provider": "github",
      "name": "GitHub",
      "auth_url": "https://github.com/login/oauth/authorize?client_id=...",
      "is_connected": true,
      "connected_at": "2026-03-01T08:00:00Z"
    },
    {
      "provider": "gitlab",
      "name": "GitLab",
      "auth_url": "https://gitlab.com/oauth/authorize?...",
      "is_connected": false
    }
  ],
  "error": null
}
```

#### Connect Integration (GitHub/GitLab/Bitbucket)

```http
POST /api/repositories/integrations/connect
Content-Type: application/json
Authorization: Bearer <token>

Request Body:
{
  "provider": "github",
  "auth_code": "gho_16C7e42F292c6912E7..."  -- from OAuth callback
}

Response: 200 OK
{
  "success": true,
  "data": {
    "provider": "github",
    "connected": true,
    "repositories": [
      { "name": "repo-1", "url": "https://github.com/user/repo-1" },
      { "name": "repo-2", "url": "https://github.com/user/repo-2" }
    ]
  },
  "error": null
}
```

---

### 4.2 Commit Management

#### List Commits (with Filters)

```http
GET /api/commits?project_id=1&from=2026-03-01&to=2026-03-14&limit=50&offset=0
Authorization: Bearer <token>

Query Parameters:
- project_id: Filter by project (optional)
- repository_id: Filter by repository (optional)
- activity_id: Filter by linked activity (optional)
- branch: Filter by branch name (optional)
- author_email: Filter by commit author (optional)
- from: Start date (ISO format, optional)
- to: End date (ISO format, optional)
- limit: Max results (default 50, max 100)
- offset: Pagination offset (default 0)

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "id": 1,
      "commit_hash": "abc123def456",
      "message": "feat: add new feature",
      "branch": "feature/new-feature",
      "author_name": "John Doe",
      "author_email": "john@example.com",
      "files_changed": 5,
      "additions": 120,
      "deletions": 45,
      "timestamp": "2026-03-14T09:30:00Z",
      "repository_id": 1,
      "project_id": 1,
      "linked_code_activity_id": 5,
      "created_at": "2026-03-14T10:00:00Z"
    },
    ...
  ],
  "meta": { "total": 248, "limit": 50, "offset": 0 },
  "error": null
}
```

#### Get Single Commit

```http
GET /api/commits/1
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": { commit object with all fields },
  "error": null
}
```

#### Get Commits by Repository

```http
GET /api/repositories/1/commits?limit=50&offset=0
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": [ commits for repository 1 ],
  "meta": { "total": 142, "limit": 50, "offset": 0 },
  "error": null
}
```

#### Get Commits by Project

```http
GET /api/projects/1/commits?limit=50&offset=0
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": [ commits for all repos in project 1 ],
  "meta": { "total": 500, "limit": 50, "offset": 0 },
  "error": null
}
```

#### Get Commits by Activity (with Stats)

```http
GET /api/activities/5/commits
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": {
    "activity": { activity object },
    "commits": [
      { commit objects linked to this activity },
      ...
    ],
    "stats": {
      "total_commits": 8,
      "total_files_changed": 24,
      "total_additions": 450,
      "total_deletions": 120,
      "branches_touched": ["feature/x", "feature/y"],
      "timespan": {
        "earliest_commit": "2026-03-14T08:30:00Z",
        "latest_commit": "2026-03-14T15:00:00Z"
      }
    }
  },
  "error": null
}
```

---

### 4.3 Code Activity Integration

#### Get Activity with Linked Commits

```http
GET /api/activities/5
Authorization: Bearer <token>

Extended Response: 200 OK
{
  "success": true,
  "data": {
    ...activity fields...,
    "linked_commits": [
      {
        "id": 1,
        "commit_hash": "abc123",
        "message": "feat: implement feature X",
        "timestamp": "2026-03-14T09:30:00Z",
        "files_changed": 5,
        "additions": 120,
        "deletions": 45
      },
      ...
    ],
    "commit_stats": {
      "count": 8,
      "total_files_changed": 24,
      "total_additions": 450,
      "total_deletions": 120
    }
  },
  "error": null
}
```

#### Link Commits to Activity (Manual Override)

```http
POST /api/activities/5/link-commits
Content-Type: application/json
Authorization: Bearer <token>

Request Body:
{
  "commit_ids": [1, 2, 3],
  "unlink": false
}

Response: 200 OK
{
  "success": true,
  "data": {
    "activity_id": 5,
    "linked_commits": 3,
    "updated_stats": {
      "total_commits": 8,
      "total_files_changed": 24,
      "total_additions": 450,
      "total_deletions": 120
    }
  },
  "error": null
}
```

---

### 4.4 Analytics & Reporting

#### Commit Analytics Dashboard

```http
GET /api/analytics/commits?from=2026-03-01&to=2026-03-14&project_id=1
Authorization: Bearer <token>

Query Parameters:
- from: Start date (default: 30 days ago)
- to: End date (default: today)
- project_id: Filter by project (optional, all if omitted)
- granularity: daily/weekly/monthly (default: daily)

Response: 200 OK
{
  "success": true,
  "data": {
    "period": { "from": "2026-03-01", "to": "2026-03-14" },
    "summary": {
      "total_commits": 248,
      "total_repositories": 5,
      "total_files_changed": 450,
      "total_additions": 8500,
      "total_deletions": 2100,
      "average_commits_per_day": 17.7
    },
    "by_date": [
      {
        "date": "2026-03-14",
        "commits": 15,
        "files_changed": 32,
        "additions": 650,
        "deletions": 120
      },
      ...
    ],
    "by_repository": [
      {
        "repository_id": 1,
        "repo_name": "my-project",
        "commits": 95,
        "files_changed": 180,
        "additions": 3500,
        "deletions": 800
      },
      ...
    ],
    "by_project": [
      {
        "project_id": 1,
        "project_name": "Office Dashboard",
        "commits": 180,
        "repositories": 3,
        "files_changed": 350
      },
      ...
    ],
    "by_branch": [
      {
        "branch": "main",
        "commits": 45,
        "files_changed": 120
      },
      ...
    ],
    "top_authors": [
      {
        "author_name": "John Doe",
        "author_email": "john@example.com",
        "commits": 180,
        "files_changed": 320
      }
    ],
    "linked_to_activities": {
      "total_commits": 200,
      "percentage": 80.6,
      "unlinked_commits": 48
    }
  },
  "error": null
}
```

---

## 5. Validation & Error Handling

### 5.1 Request Validation

**Create/Update Repository**:
- `repo_name`: Required, 1-255 chars, unique per user
- `local_path`: Optional, must be valid directory path if provided
- `remote_url`: Optional, must be valid git URL if provided
- `project_id`: Optional, must belong to user if provided
- `provider`: Optional, enum: github|gitlab|bitbucket|local
- `description`: Optional, max 2000 chars
- At least one of `local_path` or `remote_url` required

**Discover Repositories**:
- `scan_path`: Optional, must be valid directory path

**Create/Update Commit** (system-generated, not user-submitted):
- `commit_hash`: Required, unique per repository
- `repository_id`: Required, must exist
- `timestamp`: Required, valid ISO date
- `branch`: Required, non-empty string
- `message`: Optional, max 5000 chars

### 5.2 Error Responses

**400 Bad Request - Validation Error**:
```json
{
  "success": false,
  "data": null,
  "error": "validation_error: repo_name must be unique for this user"
}
```

**401 Unauthorized**:
```json
{
  "success": false,
  "data": null,
  "error": "unauthorized: Valid JWT token required"
}
```

**403 Forbidden**:
```json
{
  "success": false,
  "data": null,
  "error": "forbidden: Cannot access another user's repository"
}
```

**404 Not Found**:
```json
{
  "success": false,
  "data": null,
  "error": "not_found: Repository with ID 999 not found"
}
```

**409 Conflict**:
```json
{
  "success": false,
  "data": null,
  "error": "conflict: Repository 'my-project' already exists"
}
```

**500 Sync Error**:
```json
{
  "success": false,
  "data": null,
  "error": "sync_error: Failed to authenticate with GitHub - token expired"
}
```

---

## 6. Integration Points

### 6.1 Projects Integration
- Repositories have optional `project_id` field
- Commits auto-link to projects by matching `repo_name` in `project.github_repos` array
- Project summary can include commit count and statistics
- Multiple repos can be assigned to one project

### 6.2 Activities Integration
- Commits auto-link to CodeActivities by time window matching:
  - Commit timestamp must fall within activity.start_time to activity.end_time + 30 minutes
  - Allows catching commits made slightly after activity end
- Users can manually link/unlink commits to activities
- Activity detail view shows linked commits with stats
- Denormalized `linked_commits_count` and stats in code_activities table

### 6.3 Git Source Integration
- **Local repositories**: Direct file system access via local_path
- **GitHub**: OAuth authentication, REST API for commits
- **GitLab**: OAuth authentication, REST API for commits
- **Bitbucket**: OAuth authentication, REST API for commits
- Webhooks configured for each integration to receive push events
- Fallback to polling if webhooks unavailable (configurable schedule)

---

## 7. Features & Behavior

### 7.1 Commit Sync Strategy
- **Webhook-triggered** (real-time): When supported, repos configured with webhook receive push events
- **Polling fallback** (scheduled): For local repos or webhook failures, run scheduled sync every 1 hour
- **Manual sync**: User can click "Sync Now" to force immediate sync
- **Idempotent**: Duplicate commits (same hash) skipped on re-sync
- **Batched**: Multiple commits synced in single transaction

### 7.2 Auto-Linking Logic

**Auto-link to Projects**:
```
For each synced commit:
  Get repository.repo_name
  Find all projects where repo_name IN project.github_repos
  Set commit.project_id = project.id
```

**Auto-link to Activities**:
```
For each synced commit:
  Find activities where:
    activity.user_id = commit.user_id
    activity.start_time ≤ commit.timestamp ≤ activity.end_time + 30min
  If match found:
    Set commit.linked_code_activity_id = activity.id
  If multiple matches:
    Link to closest match (smallest time delta)
```

### 7.3 Repository Discovery
- Scans directory tree for `.git` directories
- Extracts repo name from directory name
- Detects local vs remote (by checking remote URL in git config)
- Returns list for user review before bulk add

### 7.4 Integration Authentication
- OAuth 2.0 for GitHub, GitLab, Bitbucket
- Webhook secrets for verification
- Token refresh handled automatically
- Graceful degradation: if token expires, sync skipped with error notification

### 7.5 User Isolation
- All endpoints scoped to authenticated user (user_id)
- Cannot view/modify another user's repositories or commits
- Listing endpoints automatically filter to user's data

---

## 8. Testing Strategy

### 8.1 Unit Tests
- Repository CRUD operations
- Commit deduplication (hash uniqueness)
- Auto-linking algorithm (project matching, activity time window)
- Analytics calculation (aggregates, trends)
- Validation schemas for all inputs

### 8.2 Integration Tests
- Create repository → sync commits → verify storage
- Auto-link commits to project by repo association
- Auto-link commits to activities by time window (±30 min)
- Manual sync trigger via API
- Webhook simulation (GitHub format)
- Poll-based sync scheduling
- Discover local repositories flow
- OAuth integration callback (mock)
- Manual link/unlink commits to activities
- Analytics dashboard data accuracy

### 8.3 E2E Tests
- Full workflow: Add repo → configure GitHub integration → receive webhook → verify commits → view in activity → check analytics
- Conflict resolution: duplicate commits on re-sync → verified skipped
- Authorization: user A cannot see user B's commits
- Time window matching: commits within ±30 min auto-linked to activity

### 8.4 Edge Cases
- Empty repositories (no commits)
- Very large commit histories (1000+ commits)
- Webhook signature verification failures
- Failed OAuth token refresh
- Commits with missing author information
- Activities with overlapping time windows
- Multiple projects sharing same repository

---

## 9. Data Flow Diagrams

### Repository Setup Flow

```
User selects option
  ├─ Manual: Enter name + path + remote_url
  │   ↓ RepositoryService.create()
  │   ↓ Store in DB, is_active=true
  │   ↓ Return repository with ID
  │
  ├─ Discover Local: Click scan button
  │   ↓ RepositoryService.discoverLocal(scanPath)
  │   ↓ Find .git directories recursively
  │   ↓ Return list for review
  │   ↓ User selects to add
  │   ↓ Create repositories for each
  │
  └─ Integration: Click GitHub/GitLab/Bitbucket
      ↓ Redirect to provider OAuth
      ↓ Get access token
      ↓ Fetch user's repositories
      ↓ Show list for selection
      ↓ User selects repos to add
      ↓ Create repositories with provider, remote_url
      ↓ Store webhook secrets (if provider supports)
```

### Commit Sync Flow

```
Sync triggered (manual click / webhook / polling time)
    ↓
CommitService.syncRepository(repoId)
    ├─ Get repository details (local_path or remote_url + provider)
    ├─ Fetch commits from source
    │   ├─ Local: git log via command execution
    │   ├─ GitHub/GitLab/Bitbucket: REST API call
    │   └─ Parse commit data (hash, message, author, timestamp, files)
    ├─ For each commit:
    │   ├─ Check if commit_hash exists (deduplication)
    │   ├─ If new: store in DB with repository_id
    │   └─ Update repository.last_sync_at
    ↓
Auto-link to Projects:
    For each NEW commit:
      ├─ Find projects where repo_name IN project.github_repos
      ├─ Set commit.project_id = project.id
      └─ Update denormalized project stats
    ↓
Auto-link to Activities:
    For each NEW commit:
      ├─ Find activities where:
      │   └─ start_time ≤ timestamp ≤ end_time + 30min
      ├─ If match: set linked_code_activity_id
      └─ Update denormalized activity stats
    ↓
Return sync summary (new count, linked count, errors)
```

### Activity View Flow

```
User views CodeActivity/:id
    ↓
CodeActivityService.getActivityWithCommits(activityId)
    ├─ Query code_activities table
    ├─ Query commits WHERE linked_code_activity_id = activityId
    ├─ Calculate stats:
    │   ├─ count
    │   ├─ total_files_changed
    │   ├─ total_additions
    │   ├─ total_deletions
    │   └─ branches_touched
    └─ Return activity + commits + stats
```

---

## 10. Future Enhancements

(Out of scope for Phase 2 MVP):
- Blame/code ownership analysis
- Code review integration (pull requests)
- Commit message analysis and categorization
- AI-powered commit descriptions
- Branch strategy enforcement
- Code quality metrics from commits
- Contribution graphs and heatmaps
- Team collaboration features
- Commit signing/GPG integration
- Export commit history to CSV/PDF

---

## 11. Implementation Priority

1. **Repository Management** — CRUD operations for repositories (independent)
2. **Commit Tracking** — Sync commits, storage, auto-linking (depends on repositories)
3. **Code Activity Integration** — Extend existing service with commit display (depends on commits)
4. **Testing** — Unit + integration test coverage for all features
5. **Analytics** — Dashboard endpoints for commit statistics

---

## Appendix: Example Workflows

### Workflow 1: GitHub Integration
```
1. User clicks "Connect GitHub"
2. Redirected to GitHub OAuth
3. Approves access to repositories
4. System stores access token
5. Fetches user's repositories from GitHub API
6. User selects repos to track (e.g., "my-project", "blog")
7. System creates Repository records with provider=github, remote_url
8. Configures webhooks on GitHub for push events
9. From now on: each push triggers webhook → CommitService.syncRepository()
10. New commits auto-linked to projects and activities
```

### Workflow 2: Local Repository Discovery
```
1. User clicks "Discover Local Repositories"
2. System scans /home/user/ for .git directories
3. Finds: /home/user/projects/webapp, /home/user/projects/api, /home/user/docs
4. Shows list to user with commit counts
5. User checks boxes for repos to add
6. System creates Repository records with provider=local, local_path
7. Schedules polling sync job (every 1 hour)
8. First sync pulls 50+ commits from each repo
9. Auto-links to projects (webapp → Project ID 1, api → Project ID 2)
10. Auto-links to activities based on timestamps
```

### Workflow 3: View Activity with Commits
```
1. User clicks on CodeActivity "Implement Auth Feature" (created earlier)
2. Activity shows: 2 hours, March 14, 09:00-11:00
3. System auto-links commits within [09:00 - 11:30] window
4. Activity displays:
   - Linked commits: 8 commits
   - Commit stats:
     * Files changed: 12
     * Additions: 250
     * Deletions: 45
   - Commits list:
     * abc123 - feat: auth middleware
     * def456 - test: auth tests
     * ...
5. User sees exact code work during that activity
6. User can manually link/unlink if auto-detection missed something
```

---

## Sign-Off

**Designed by**: AI Assistant
**Reviewed by**: Pending
**Approved by**: Pending
**Implementation Status**: Ready for Planning Phase
