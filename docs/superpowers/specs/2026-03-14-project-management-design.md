# Project Management System - Design Specification

**Date**: 2026-03-14
**Version**: 1.0
**Status**: Design Phase
**Scope**: Phase 2 MVP - Project tracking for multi-project developers

---

## 1. Executive Summary

A project management system for developers managing multiple projects (office + freelance work). Projects organize all work artifacts: time spent, commits made, and earnings/billing. Supports both salaried (office) and hourly (freelance) project tracking with complete financial visibility.

**Core Promise**: See everything you built, when you built it, and what it earned (for freelance work).

---

## 2. Problem Statement

Developers often work on multiple projects simultaneously:
- **Office work**: Track time allocation across internal projects
- **Freelance work**: Track billable hours and earnings by client/project

Without a unified system:
- No visibility into time spent per project
- Hard to calculate freelance earnings
- Difficult to link code work (commits) to specific projects
- Can't answer "How much did Project X cost/earn?"

**Goal**: Single source of truth for project-level work tracking.

---

## 3. System Design

### 3.1 Architecture Overview

```
┌──────────────────────────────────────┐
│  Project Management System           │
├──────────────────────────────────────┤
│  API Routes (CRUD + Reporting)      │
│  - POST   /api/projects              │
│  - GET    /api/projects              │
│  - GET    /api/projects/:id          │
│  - PUT    /api/projects/:id          │
│  - DELETE /api/projects/:id          │
│  - GET    /api/projects/:id/summary  │
│  - GET    /api/projects/:id/timeline │
│  - GET    /api/projects/:id/billing  │
├──────────────────────────────────────┤
│  Project Service (Business Logic)    │
│  - Create/update/delete projects     │
│  - Aggregate activities by project   │
│  - Aggregate commits by project      │
│  - Calculate hours & earnings        │
├──────────────────────────────────────┤
│  Project Model (Database Access)     │
│  - CRUD queries                      │
│  - Filtering & pagination            │
├──────────────────────────────────────┤
│  Integration Points                  │
│  ↓ Activities (link to projects)     │
│  ↓ Commits (match via repos)         │
│  ↓ Finances (track earnings)         │
└──────────────────────────────────────┘
```

**Design Philosophy**: Projects are lightweight aggregators. They don't store time/commits directly; instead, they reference and aggregate Activities and Commits by project association.

### 3.2 Data Model

**PROJECTS Table**:

```sql
id                  SERIAL PRIMARY KEY
user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
name                VARCHAR(255) NOT NULL
description         TEXT
status              ENUM('active', 'archived', 'on-hold') DEFAULT 'active'
start_date          DATE NOT NULL
end_date            DATE NULL
github_repos        JSONB DEFAULT '[]'  -- Array of repo names/paths

-- Freelance/Billing Fields
is_billable         BOOLEAN DEFAULT false
billing_rate        DECIMAL(10, 2) NULL  -- Hourly rate in dollars
project_budget      DECIMAL(12, 2) NULL  -- Total project budget
currency            VARCHAR(3) DEFAULT 'USD'

created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP

-- Indexes
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_created_at ON projects(created_at);
```

**Key Decisions**:
- `github_repos` stored as JSON array (flexible, avoids extra junction table)
- `billing_rate` + `project_budget` optional (office projects leave null)
- `status` allows soft-delete without data loss
- User-scoped (user_id FK) ensures data isolation

---

## 4. API Specification

### 4.1 CRUD Operations

#### Create Project
```http
POST /api/projects
Content-Type: application/json
Authorization: Bearer <token>

Request Body:
{
  "name": "Office Dashboard",
  "description": "Internal analytics dashboard",
  "status": "active",
  "start_date": "2026-03-01",
  "github_repos": ["office-dashboard"],
  "is_billable": false
}

Response: 201 Created
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 123,
    "name": "Office Dashboard",
    "description": "Internal analytics dashboard",
    "status": "active",
    "start_date": "2026-03-01",
    "end_date": null,
    "github_repos": ["office-dashboard"],
    "is_billable": false,
    "billing_rate": null,
    "project_budget": null,
    "created_at": "2026-03-14T10:30:00Z",
    "updated_at": "2026-03-14T10:30:00Z"
  },
  "error": null
}
```

**Freelance Project Example**:
```http
POST /api/projects
{
  "name": "Client X Website",
  "description": "E-commerce platform rebuild",
  "status": "active",
  "start_date": "2026-02-15",
  "github_repos": ["client-x-api", "client-x-frontend"],
  "is_billable": true,
  "billing_rate": 75.00,
  "project_budget": 15000.00,
  "currency": "USD"
}

Response: 201 Created (with all fields)
```

#### List Projects
```http
GET /api/projects?status=active&limit=50&offset=0
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": [
    { project objects },
    ...
  ],
  "error": null
}
```

**Query Parameters**:
- `status`: Filter by status (active/archived/on-hold)
- `is_billable`: Filter by billing type (true/false)
- `limit`: Max results (default 50, max 100)
- `offset`: Pagination offset (default 0)

#### Get Single Project
```http
GET /api/projects/1
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": { project object },
  "error": null
}
```

#### Update Project
```http
PUT /api/projects/1
Content-Type: application/json
Authorization: Bearer <token>

Request Body (partial):
{
  "status": "archived",
  "end_date": "2026-03-14",
  "github_repos": ["office-dashboard", "new-repo"]
}

Response: 200 OK
{
  "success": true,
  "data": { updated project object },
  "error": null
}
```

#### Delete Project
```http
DELETE /api/projects/1
Authorization: Bearer <token>

Response: 204 No Content
```

**Note**: Delete performs soft-delete (archives project) to preserve activity/commit history.

---

### 4.2 Reporting Endpoints

#### Project Summary
```http
GET /api/projects/1/summary
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": {
    "project_id": 1,
    "project_name": "Office Dashboard",
    "status": "active",
    "total_hours": 47.5,
    "total_activities": 12,
    "total_commits": 142,
    "date_range": {
      "start": "2026-03-01",
      "end": "2026-03-14"
    },

    -- Freelance fields (if is_billable=true):
    "is_billable": true,
    "billable_hours": 47.5,
    "billing_rate": 75.00,
    "earned": 3562.50,
    "project_budget": 15000.00,
    "budget_used": 3562.50,
    "budget_remaining": 11437.50,
    "budget_percentage": 23.75
  },
  "error": null
}
```

#### Project Timeline
```http
GET /api/projects/1/timeline
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": {
    "project_id": 1,
    "activities": [
      {
        "activity_id": 10,
        "task_name": "Add auth feature",
        "start_time": "2026-03-14T14:30:00Z",
        "end_time": "2026-03-14T17:30:00Z",
        "duration_hours": 3.0,
        "git_branch": "feature/auth",
        "commits": [
          {
            "hash": "abc123",
            "message": "feat: implement JWT authentication",
            "timestamp": "2026-03-14T14:45:00Z"
          },
          { ... }
        ],
        "tech_stack": ["TypeScript", "Node.js"]
      },
      { ... }
    ]
  },
  "error": null
}
```

#### Billing Summary (Freelance)
```http
GET /api/projects/1/billing
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": {
    "project_id": 1,
    "project_name": "Client X Website",
    "billing_rate": 75.00,
    "project_budget": 15000.00,
    "currency": "USD",
    "by_period": [
      {
        "period": "2026-02",
        "hours": 40.0,
        "earnings": 3000.00
      },
      {
        "period": "2026-03",
        "hours": 35.5,
        "earnings": 2662.50
      }
    ],
    "total": {
      "hours": 75.5,
      "earnings": 5662.50
    },
    "budget_status": {
      "total_budget": 15000.00,
      "used": 5662.50,
      "remaining": 9337.50,
      "percentage_used": 37.75
    }
  },
  "error": null
}
```

---

## 5. Validation & Error Handling

### 5.1 Request Validation

**Create/Update Project**:
- `name`: Required, 1-255 characters
- `description`: Optional, max 2000 characters
- `start_date`: Required, valid ISO date, cannot be future date
- `end_date`: Optional, must be >= start_date if provided
- `status`: Enum validation (active/archived/on-hold)
- `github_repos`: Array of strings, each 1-255 chars
- `is_billable`: Boolean
- `billing_rate`: If is_billable=true, required, must be > 0
- `project_budget`: If is_billable=true, required, must be > 0
- `currency`: Valid ISO 4217 code (USD, EUR, GBP, etc.)

### 5.2 Error Responses

**400 Bad Request**: Invalid input
```json
{
  "success": false,
  "data": null,
  "error": "validation_error: 'billing_rate' is required for billable projects"
}
```

**401 Unauthorized**: Missing/invalid token
```json
{
  "success": false,
  "data": null,
  "error": "unauthorized: Valid JWT token required"
}
```

**403 Forbidden**: User doesn't own project
```json
{
  "success": false,
  "data": null,
  "error": "forbidden: Cannot access another user's project"
}
```

**404 Not Found**: Project doesn't exist
```json
{
  "success": false,
  "data": null,
  "error": "not_found: Project with ID 999 not found"
}
```

**422 Unprocessable Entity**: Business logic violation
```json
{
  "success": false,
  "data": null,
  "error": "unprocessable: End date cannot be before start date"
}
```

---

## 6. Integration Points

### 6.1 Activities Integration
- Activities have `project_id` foreign key
- When activity is created, user selects which project it belongs to
- Project summary aggregates ALL activities for that project
- Commits made during activity time window auto-link to that activity

### 6.2 Commits Integration
- Commits stored with repo name and author
- Project has `github_repos` array
- Commits matching any repo in that array count toward project
- Timeline endpoint shows commits alongside activities

### 6.3 Finances Integration
- Finances can link to projects (optional `project_id` field)
- Freelance project budgets vs actual earnings comparison
- Billing summary shows earnings from finance records or calculated from hours

---

## 7. Features & Behavior

### 7.1 Project Status
- **active**: Current project, shows in main views
- **archived**: Completed project, hidden by default but searchable
- **on-hold**: Paused project, can resume later

### 7.2 Budget Alerts
For freelance projects:
- If earned hours × rate > project_budget → warning in summary
- Billing endpoint shows budget_percentage for visual progress

### 7.3 Repo Flexibility
- Add/remove repos from project anytime
- Commits retroactively link/unlink based on repo association
- Multiple projects can share same repo (if needed)

### 7.4 User Isolation
- All endpoints scoped to authenticated user (user_id)
- Cannot see/modify another user's projects
- Listing endpoints automatically filter to user's projects

---

## 8. Testing Strategy

### 8.1 Unit Tests
- Project creation with valid/invalid data
- Budget calculations (hours × rate)
- Status validation
- Repo array handling

### 8.2 Integration Tests
- Create project → link activity → verify summary
- Commit detection → appears in timeline
- Billing calculation → matches expected earnings
- Cross-user isolation (user A can't see user B's projects)

### 8.3 Edge Cases
- Budget exceeded scenarios
- Archive/delete behavior
- Repo additions/removals
- Historical data after changes

---

## 9. Future Enhancements

(Out of scope for Phase 2 MVP):
- Auto-activity creation from commit patterns
- AI-powered work session detection
- Project templates
- Team collaboration (shared projects)
- Expense tracking per project
- Resource allocation/forecasting
- Export to CSV/PDF for invoicing

---

## 10. Implementation Priority

1. **Core CRUD** — Create/read/update/delete projects ✓
2. **Validation & Error Handling** ✓
3. **Summary Endpoint** — Aggregate hours/commits/earnings
4. **Timeline Endpoint** — Show activities + commits
5. **Billing Endpoint** — Freelance earnings calculation
6. **Tests** — Unit + integration test coverage

---

## Appendix: Example Workflows

### Workflow 1: Office Project Tracking
```
1. Create project "Office Dashboard" (is_billable=false)
2. Log activity: "Implemented auth feature" (2 hours)
3. System detects 5 commits during that time
4. View summary: 15 total hours on project, 47 commits
5. Generate timeline report
```

### Workflow 2: Freelance Project Tracking
```
1. Create project "Client X Website" (is_billable=true, rate=$75/hr, budget=$15,000)
2. Log daily activities on project
3. System tracks: 120 hours worked = $9,000 earned
4. View billing summary: $6,000 remaining in budget
5. Generate invoice with hours/earnings breakdown
```

---

## Sign-Off

**Designed by**: AI Assistant
**Reviewed by**: Pending
**Approved by**: Pending
**Implementation Status**: Pending Writing Plans
