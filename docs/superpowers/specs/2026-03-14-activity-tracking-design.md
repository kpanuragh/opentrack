# Personal Activity Tracking Application - Design Document

**Date**: 2026-03-14
**Version**: 1.0
**Status**: Approved

---

## 1. Executive Summary

A self-hosted web application to track all daily activities: time spent on tasks, financial transactions (spending/earning), and code work (git commits, projects). The system enables comprehensive logging, visualization, and later analysis using vector databases to discover patterns in productivity, finances, and project time allocation.

**Core Promise**: Everything stays on your server. Complete data ownership.

---

## 2. Problem Statement

Today's activities happen across multiple disconnected tools:
- Code commits tracked in GitHub
- Tasks scattered in notes/tickets
- Spending tracked manually or in banking apps
- No unified view of how time is spent

**Goal**: Single source of truth for all daily activities, enabling:
1. Understand time allocation across projects
2. Track spending patterns and financial flows
3. Analyze productivity patterns (to be added in Phase 3)

---

## 3. System Architecture

```
┌─────────────────────────────────────────┐
│      React Frontend (SPA)               │
│  - Dashboard, Activity Logger, Finance  │
│  - Task Management, Reports             │
└──────────────┬──────────────────────────┘
               │ REST API
┌──────────────▼──────────────────────────┐
│    Node.js Backend (Express)            │
│  ┌────────────────────────────────────┐ │
│  │ Routes:                            │ │
│  │ - /api/activities (CRUD)           │ │
│  │ - /api/tasks (CRUD)                │ │
│  │ - /api/finances (CRUD)             │ │
│  │ - /api/projects (CRUD)             │ │
│  │ - /api/code-activities (CRUD)      │ │
│  │ - /api/git (commits, sync)         │ │
│  │ - /api/dashboard (analytics)       │ │
│  │ - /api/auth (login/register)       │ │
│  └────────────────────────────────────┘ │
│  ┌────────────────────────────────────┐ │
│  │ Services Layer:                    │ │
│  │ - ActivityService                  │ │
│  │ - FinanceService                   │ │
│  │ - ProjectService                   │ │
│  │ - CodeActivityService              │ │
│  │ - GitIntegrationService            │ │
│  │ - AnalyticsService                 │ │
│  └────────────────────────────────────┘ │
│  ┌────────────────────────────────────┐ │
│  │ Git Sync Agent (Node scheduler)    │ │
│  │ - Polls local repos every 30 mins  │ │
│  │ - Processes webhooks in real-time  │ │
│  └────────────────────────────────────┘ │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│    PostgreSQL Database                  │
│  - All data persisted locally           │
│  - Backup strategy: daily snapshots     │
└─────────────────────────────────────────┘
```

**Key Decisions**:
- **Monolithic architecture**: Single backend + single DB (self-hosted simplicity)
- **Hybrid git sync**: Automatic webhooks (fast) + periodic polling (reliability)
- **All data local**: No cloud syncing, complete privacy
- **Forever retention**: Data archived but never deleted

---

## 4. Data Model

### 4.1 Core Entities

#### USERS
```sql
id (PK)
email (UNIQUE)
password_hash
created_at
updated_at
```

#### ACTIVITIES (General Tasks/Events)
```sql
id (PK)
user_id (FK)
name
category
description
start_time
end_time
duration_minutes (calculated)
energy_level (1-10)
mood
location
tools_used
breaks_count
tags (array or separate table)
notes
created_at
updated_at
```

#### FINANCES (Spending/Earning)
```sql
id (PK)
user_id (FK)
amount (decimal)
type (expense | income)
category
description
vendor_or_client
payment_method
is_recurring (boolean)
recurring_frequency
project_id (FK, nullable - link to project)
tax_category
receipt_url (nullable)
transaction_date
created_at
updated_at
tags (array or separate table)
notes
```

#### PROJECTS (Top-Level Work)
```sql
id (PK)
user_id (FK)
name
description
status (active | archived | on-hold)
start_date
end_date (nullable)
technology_stack
created_at
updated_at
tags (array or separate table)
```

#### CODE_ACTIVITIES (All Code Work Under a Project)
```sql
id (PK)
user_id (FK)
project_id (FK)
activity_type (coding | r&d | research | refactor | review | other)
description
duration_minutes
start_time
end_time
status (in-progress | completed | paused)
priority
effort_level (1-10)
complexity
tags (array or separate table)
notes
created_at
updated_at
```

#### REPOSITORIES (Git Repos)
```sql
id (PK)
user_id (FK)
project_id (FK, nullable)
repo_name
local_path
remote_url
webhook_secret (nullable)
last_sync_at
is_active (boolean)
created_at
```

#### GIT_COMMITS (Individual Commits)
```sql
id (PK)
user_id (FK)
project_id (FK, nullable)
repository_id (FK)
commit_hash (UNIQUE)
branch
message
files_changed (count)
additions (int)
deletions (int)
author_name
author_email
timestamp
linked_code_activity_id (FK, nullable)
created_at
```

#### CATEGORIES (For Activities and Finances)
```sql
id (PK)
user_id (FK)
name
type (activity | finance)
color (hex)
created_at
```

#### TAGS (Flexible Tagging System)
```sql
id (PK)
user_id (FK)
name
color (hex)
usage_count
created_at
```

### 4.2 Key Relationships

- **1 User → Many Activities, Finances, Projects, CodeActivities, Commits**
- **1 Project → Many CodeActivities, Finances, Commits**
- **1 Repository → Many Commits**
- **1 CodeActivity → Many Commits** (optional link)
- **1 Activity/Finance → Many Tags** (many-to-many)

### 4.3 Indexing Strategy

Primary indexes on:
- `user_id` (all tables - data isolation)
- `created_at` (time-series queries)
- `project_id` (project-based analytics)
- `category` (filtering)
- `commit_hash` (git deduplication)

---

## 5. API Endpoints

### 5.1 Authentication
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

### 5.2 Activities (General Tasks)
```
POST   /api/activities              - Create activity
GET    /api/activities              - List (filters: date range, category, tags)
GET    /api/activities/:id          - Get single activity
PUT    /api/activities/:id          - Update activity
DELETE /api/activities/:id          - Delete activity
GET    /api/activities/daily        - Today's summary
```

### 5.3 Finances
```
POST   /api/finances                - Create expense/income
GET    /api/finances                - List (filters: date, type, category)
GET    /api/finances/:id            - Get single entry
PUT    /api/finances/:id            - Update
DELETE /api/finances/:id            - Delete
GET    /api/finances/summary        - Monthly/yearly breakdown
```

### 5.4 Projects
```
POST   /api/projects                - Create project
GET    /api/projects                - List all projects
GET    /api/projects/:id            - Get project details
PUT    /api/projects/:id            - Update
DELETE /api/projects/:id            - Archive project
GET    /api/projects/:id/stats      - Project time/expense stats
```

### 5.5 Code Activities & Git
```
POST   /api/code-activities         - Log coding session
GET    /api/code-activities         - List (filters: project, type, date)
PUT    /api/code-activities/:id     - Update
DELETE /api/code-activities/:id     - Delete

POST   /api/repositories            - Register repo for tracking
GET    /api/repositories            - List tracked repos
POST   /api/repositories/:id/sync   - Manual git sync
POST   /api/git/webhook             - GitHub webhook endpoint

GET    /api/commits                 - List commits (filters: project, date)
GET    /api/commits/stats           - Commit statistics
```

### 5.6 Dashboard & Analytics
```
GET    /api/analytics/daily-summary      - Today: time by category, expenses, commits
GET    /api/analytics/weekly-summary     - Week trends
GET    /api/analytics/project-stats      - Hours/expenses per project
GET    /api/analytics/financial-summary  - Income/expense breakdown
GET    /api/analytics/time-trends        - Time series data
GET    /api/analytics/productivity       - Productivity metrics (Phase 2)
```

---

## 6. User Flows

### 6.1 Phase 1 (MVP) - Manual Logging

**Activity Logging**:
1. User clicks "Log Activity"
2. Form: name, category, start time, end time (auto-calculates duration)
3. Optional: energy level, mood, location, tools, breaks, notes, tags
4. Save → activity stored in DB → appears in dashboard

**Finance Logging**:
1. User clicks "Add Expense" or "Add Income"
2. Form: amount, category, type, description, vendor, payment method
3. Optional: is recurring, tax category, receipt, project link
4. Save → stored in DB

**Git Setup**:
1. User navigates to "Git Integration"
2. Option A: Add local repo path → backend starts polling every 30 mins
3. Option B: Add GitHub webhook → real-time commit capture
4. Commits auto-linked to projects by repo name matching
5. Option to manually link commits to CODE_ACTIVITIES

**Simple Dashboard**:
- Today's card: total time by category, total expenses, commit count
- Recent activities list
- Quick add buttons

### 6.2 Phase 2 (Analytics) - Visualization

**Analytics Dashboard**:
- Time breakdown: pie chart of hours by category/project
- Financial breakdown: spending by category
- Project overview: which projects got most time this month
- Trends: charts showing time/spending over weeks
- Filters: date range, project, category

### 6.3 Phase 3 (Vector DB) - Pattern Discovery

- Search: "Find all sessions where I was highly productive"
- Insights: "You typically spend 5 hours/day on frontend work"
- Anomalies: "Your spending jumped 40% this week"
- Recommendations: "Based on patterns, you should allocate more time to R&D"

(Detailed design in Phase 3 spec)

---

## 7. Tech Stack

| Layer | Tech | Rationale |
|-------|------|-----------|
| Frontend | React 18 + TypeScript | Type safety, reusable components, large ecosystem |
| Frontend Build | Vite | Fast dev server, small bundles, modern tooling |
| Styling | Tailwind CSS + shadcn/ui | Utility-first, production-grade components |
| State Mgmt | TanStack Query + Zustand | Server state + client state, simple API |
| Backend | Node.js + Express + TypeScript | JavaScript throughout, type safety, great ecosystem |
| Database | PostgreSQL 15+ | Relational, reliable, self-hostable, JSONB for tags |
| Deployment | Docker Compose | Easy self-hosting, reproducible environment |
| Auth | JWT (httpOnly cookies) + bcrypt | Stateless, secure, simple |
| Git Integration | node-git + webhooks | Low latency, reliability |
| Scheduling | node-cron | Built-in job scheduler for polling |
| Validation | Zod | Type-safe schema validation (frontend & backend) |
| Testing | Jest + React Testing Library | Standard, mature testing framework |

---

## 8. File Structure

```
my-activity/
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable React components
│   │   │   ├── Activity/
│   │   │   ├── Finance/
│   │   │   ├── Project/
│   │   │   ├── Dashboard/
│   │   │   └── Common/
│   │   ├── pages/               # Page-level components
│   │   │   ├── Login.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Activities.tsx
│   │   │   ├── Finances.tsx
│   │   │   ├── Projects.tsx
│   │   │   └── Settings.tsx
│   │   ├── hooks/               # Custom React hooks
│   │   │   ├── useActivities.ts
│   │   │   ├── useFinances.ts
│   │   │   └── ...
│   │   ├── api/                 # API client (fetch wrappers)
│   │   │   ├── client.ts
│   │   │   ├── activities.ts
│   │   │   ├── finances.ts
│   │   │   └── ...
│   │   ├── types/               # TypeScript types/interfaces
│   │   │   ├── index.ts
│   │   │   └── ...
│   │   ├── utils/               # Utility functions
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env.example
├── backend/
│   ├── src/
│   │   ├── routes/              # Express route handlers
│   │   │   ├── auth.ts
│   │   │   ├── activities.ts
│   │   │   ├── finances.ts
│   │   │   ├── projects.ts
│   │   │   ├── code-activities.ts
│   │   │   ├── git.ts
│   │   │   └── analytics.ts
│   │   ├── services/            # Business logic
│   │   │   ├── ActivityService.ts
│   │   │   ├── FinanceService.ts
│   │   │   ├── ProjectService.ts
│   │   │   ├── CodeActivityService.ts
│   │   │   ├── GitIntegrationService.ts
│   │   │   ├── AnalyticsService.ts
│   │   │   └── AuthService.ts
│   │   ├── models/              # Database models (Knex or Prisma)
│   │   │   ├── User.ts
│   │   │   ├── Activity.ts
│   │   │   ├── Finance.ts
│   │   │   ├── Project.ts
│   │   │   ├── CodeActivity.ts
│   │   │   ├── Repository.ts
│   │   │   └── Commit.ts
│   │   ├── middleware/          # Express middleware
│   │   │   ├── auth.ts
│   │   │   ├── errorHandler.ts
│   │   │   ├── validation.ts
│   │   │   └── rateLimit.ts
│   │   ├── jobs/                # Scheduled jobs
│   │   │   └── gitSyncJob.ts
│   │   ├── types/               # TypeScript types
│   │   ├── config/              # Configuration
│   │   │   ├── database.ts
│   │   │   ├── env.ts
│   │   │   └── constants.ts
│   │   ├── utils/               # Utility functions
│   │   ├── app.ts               # Express app setup
│   │   └── server.ts            # Server entry point
│   ├── migrations/              # Database migrations
│   ├── tests/                   # Unit & integration tests
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── Dockerfile
├── docker-compose.yml           # PostgreSQL + Backend + Frontend
├── docs/
│   ├── superpowers/
│   │   ├── specs/               # Design documents
│   │   └── plans/               # Implementation plans
│   ├── API.md                   # API documentation
│   ├── SETUP.md                 # Local setup guide
│   ├── ARCHITECTURE.md          # Architecture deep-dive
│   └── CONTRIBUTING.md
├── .gitignore
├── .env.example
└── README.md
```

---

## 9. Implementation Phases

### Phase 1: MVP (Weeks 1-3)
**Goal**: Complete activity/finance logging + basic git sync

**Deliverables**:
- [x] User registration & login
- [x] Activity CRUD + UI
- [x] Finance CRUD + UI
- [x] Project setup
- [x] Git repo registration + webhook setup
- [x] Manual git sync endpoint
- [x] Simple daily dashboard (today's time, expenses, commits)
- [x] Basic error handling

**Success Criteria**:
- Can log activities, finances, commits manually
- Can view today's summary
- Git webhooks trigger commit capture
- All data persists in PostgreSQL
- Unit test coverage ≥ 80%

### Phase 2: Analytics (Weeks 4-5)
**Goal**: Dashboards and trend visualization

**Deliverables**:
- [x] Advanced dashboard with charts (time, expenses, projects)
- [x] Time breakdown by category/project
- [x] Financial breakdown by category
- [x] Weekly/monthly trends
- [x] Export data (CSV, JSON)
- [x] Filters & date range picker

**Success Criteria**:
- Users can see patterns in their activities/spending
- Charts are accurate and performant
- Data exports work correctly

### Phase 3: Vector DB & AI (TBD)
**Goal**: Pattern discovery and intelligent insights

**Deliverables**:
- [x] Embed activities/commits/transactions to vector DB
- [x] Semantic search: "Find sessions where I felt productive"
- [x] Pattern discovery: recurring workflows, spending habits
- [x] Anomaly detection
- [x] Recommendations engine

**Success Criteria**:
- Vector embeddings are meaningful
- Search results are relevant
- Insights are actionable

---

## 10. Security & Error Handling

### 10.1 Security

**Authentication**:
- User registration with bcrypt password hashing (10 rounds)
- JWT tokens in httpOnly cookies (CSRF-safe, XSS-safe)
- Token expiration: 24 hours (refresh token: 7 days)
- Logout clears cookies

**Authorization**:
- All queries filtered by `user_id` (no cross-user data)
- Git webhook validation with secret tokens
- Rate limiting: 100 requests/min per IP, 1000/day per user

**Data Protection**:
- No sensitive data in logs
- Passwords never logged
- Git webhooks over HTTPS only
- Environment variables for secrets (DB, JWT secret, webhook secrets)

**Input Validation**:
- All inputs validated with Zod schemas (frontend + backend)
- Amount fields: positive numbers only
- Dates: valid ISO format
- Category/tags: sanitized strings
- Commit messages: escaped for XSS

### 10.2 Error Handling

**Git Sync**:
- Webhook failure: logged + retried on next scheduled sync
- Polling failure: logged + next poll at scheduled time
- Duplicate commits: indexed on `commit_hash` (no re-insertion)

**Database Failures**:
- Connection pool with retry logic
- User sees "Service temporarily unavailable"
- Errors logged with stack traces (backend only)
- No sensitive data in error messages

**Validation Errors**:
- Return 400 with field-level error messages
- Format: `{ field: "error message" }`
- User shown friendly error toast

---

## 11. Deployment

### 11.1 Self-Hosted Setup

**Docker Compose** includes:
- PostgreSQL 15 container
- Node.js backend container
- React frontend (served via Nginx)
- Automatic restart policies
- Volume mounts for data persistence

**Quick Start**:
```bash
git clone <repo>
cd my-activity
cp .env.example .env  # Configure
docker-compose up -d
# Access at http://localhost:3000
```

**Backup Strategy**:
- Daily PostgreSQL dumps to local volume
- Retention: 30-day rolling backup
- Manual backup endpoint: `POST /api/admin/backup`

### 11.2 Networking

**Local Network Only** (default):
- Backend: http://localhost:5000
- Frontend: http://localhost:3000
- PostgreSQL: localhost:5432

**Optional Remote Access**:
- Nginx reverse proxy with HTTPS (user-configured)
- Cloudflare Tunnel for secure remote access

---

## 12. Testing Strategy

**Unit Tests** (80%+ coverage):
- Service layer logic (Activity, Finance, Analytics services)
- Validation schemas
- Utility functions

**Integration Tests**:
- API endpoints (with test database)
- Database operations (migrations, seed data)
- Auth flows (register, login, logout)

**E2E Tests** (critical flows):
- Register → Login → Log Activity → View Dashboard
- Log Finance → Filter by Date
- Set up Git Repo → Receive Webhook → See Commits

**Test Tools**:
- Backend: Jest + supertest
- Frontend: Vitest + React Testing Library
- E2E: Playwright or Cypress

---

## 13. Future Considerations

**Phase 3+ Ideas**:
- Mobile app (React Native)
- Calendar view for activities
- Time blocking (upcoming sessions)
- Recurring activities automation
- Budget alerts
- Integration with banking APIs
- Slack/Discord notifications
- Dark mode
- Multi-user support (if sharing desired)

**Known Limitations** (Phase 1):
- No offline support (yet)
- No data encryption (runs on personal server)
- No export to external vector DBs (Phase 3)
- Single-user only

---

## 14. Success Metrics

**Phase 1 Success**:
- [ ] Can consistently log activities daily
- [ ] Automatic git commit capture works reliably
- [ ] Dashboard loads in < 1 second
- [ ] Test coverage ≥ 80%
- [ ] Zero data loss after 1 month of use

**Phase 2 Success**:
- [ ] Analytics dashboards are accurate
- [ ] Time trends reveal actionable patterns
- [ ] User discovers insights from data

**Phase 3 Success**:
- [ ] Vector search returns relevant results
- [ ] Pattern discovery is meaningful
- [ ] Recommendations improve productivity

---

## 15. Risks & Mitigation

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Git sync misses commits | Data loss | Webhook + polling dual approach |
| Database corruption | Data loss | Daily backups + test restore |
| Token/secret exposure | Security | Use environment variables + rotation |
| Schema evolution | Downtime | Database migrations tested locally first |
| Performance degradation | Slow queries | Indexed queries, pagination, caching (Phase 2) |

---

## 16. Approval

- **Designed by**: Claude Code
- **Approved by**: User
- **Date Approved**: 2026-03-14
- **Next Step**: Implementation planning (Phase 1)

---

## Appendix: Database Schema (SQL)

See `db/schema.sql` for complete schema with constraints and indexes.

**Key Constraints**:
- Foreign keys with CASCADE on delete (soft deletes in Phase 2+)
- UNIQUE on `(user_id, email)`
- CHECK constraints on amounts (> 0), energy levels (1-10)
- Timestamps with DEFAULT CURRENT_TIMESTAMP
- Indexes on `(user_id, created_at)` for efficient time-series queries
