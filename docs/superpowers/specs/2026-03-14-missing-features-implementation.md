# Missing Features Implementation - Phase 3

**Status:** Planned for parallel implementation
**Date:** 2026-03-14
**Priority Tiers:** Identified and organized by user value

---

## Feature Overview

### Priority 1 - Critical for Core Freelancer Workflow

#### 1. Expense Tracking per Project
**Value:** High - Essential for freelance project profitability tracking
**Complexity:** Low-Medium
**Dependencies:** Projects table exists
**Estimated Effort:** 2-3 hours

Create ability to attach expenses to specific projects, track project costs vs. revenue, and calculate project profitability.

**API Endpoints:**
- `POST /api/projects/:id/expenses` - Create expense linked to project
- `GET /api/projects/:id/expenses` - List project expenses
- `GET /api/projects/:id/summary/financial` - Project P&L summary
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense

**Database Changes:**
- Add `project_id` foreign key to `finances` table
- Add `projected_vs_actual` calculation view

#### 2. Export to CSV/PDF for Invoicing
**Value:** High - Critical for billing
**Complexity:** Medium
**Dependencies:** Projects, Finances, Finance routes
**Estimated Effort:** 3-4 hours

Generate professional invoices/reports in CSV and PDF formats with customizable templates.

**API Endpoints:**
- `GET /api/projects/:id/invoice/download?format=pdf|csv` - Download project invoice
- `POST /api/invoices/generate` - Generate invoice from date range
- `GET /api/invoices/:id/preview` - Preview invoice

**Technologies:**
- `pdfkit` or `puppeteer` for PDF generation
- CSV generation with custom formatting

#### 3. Commit Message Analysis & Categorization
**Value:** High - Understand work patterns automatically
**Complexity:** Medium
**Dependencies:** Commits table, new analyzers service
**Estimated Effort:** 3-4 hours

Automatically analyze commit messages to extract work type, categorize tasks, and generate activity summaries.

**API Endpoints:**
- `POST /api/commits/:id/analyze` - Analyze single commit
- `GET /api/repositories/:id/commits/analysis` - Bulk analysis with categories
- `GET /api/analytics/commits/by-category` - Statistics by commit type

**Database Changes:**
- Add `commit_type`, `commit_category`, `commit_tags` to commits table
- Add `commit_analysis_cache` table for storing analysis results

---

### Priority 2 - High Value Enhancements

#### 4. Contribution Graphs & Heatmaps
**Value:** High - Visual work tracking
**Complexity:** Medium-High
**Dependencies:** Commits table, analytics service
**Estimated Effort:** 4-5 hours

Generate visual contribution data showing work patterns over time (by day, week, month).

**API Endpoints:**
- `GET /api/analytics/contribution/heatmap?range=week|month|year` - Heatmap data
- `GET /api/analytics/contribution/timeline` - Timeline contribution data
- `GET /api/projects/:id/contribution/chart` - Project-specific contributions

**Data Structure:**
```json
{
  "heatmap": [
    { "date": "2026-03-14", "count": 5, "intensity": 0.8 },
    { "date": "2026-03-15", "count": 3, "intensity": 0.5 }
  ],
  "byDay": { "Monday": 45, "Tuesday": 38, ... },
  "byHour": { "09": 10, "10": 15, ... }
}
```

#### 5. Code Quality Metrics from Commits
**Value:** Medium-High - Track code health
**Complexity:** Medium
**Dependencies:** Commits table with file metrics
**Estimated Effort:** 3-4 hours

Extract code quality indicators from commit data (file change patterns, large changes, frequent refactoring).

**API Endpoints:**
- `GET /api/analytics/code-quality` - Overall code quality metrics
- `GET /api/repositories/:id/quality-trends` - Quality over time
- `GET /api/projects/:id/code-health` - Project-specific metrics

**Metrics Tracked:**
- Average files changed per commit
- Average lines added/deleted per commit
- Frequency of large changes (>200 lines)
- Refactoring patterns
- File churn analysis

#### 6. Auto-activity Creation from Commit Patterns
**Value:** High - Reduce manual tracking
**Complexity:** Medium-High
**Dependencies:** Commits, CodeActivity, pattern recognition
**Estimated Effort:** 4-5 hours

Intelligently detect work sessions from commit patterns and auto-create code activities.

**Algorithm:**
- Detect activity clusters by time gaps (>30 min = new session)
- Group commits by project/repository
- Calculate session duration from first commit to last commit
- Suggest activity names based on commit messages

**API Endpoints:**
- `POST /api/code-activities/auto-detect` - Run auto-detection
- `GET /api/code-activities/suggested` - List suggested activities
- `POST /api/code-activities/accept-suggestion/:id` - Create from suggestion
- `GET /api/analytics/session-patterns` - Session pattern analysis

---

### Priority 3 - Medium Value Features

#### 7. AI-powered Work Session Detection
**Value:** Medium-High - Smart automation
**Complexity:** High (requires ML or Claude API)
**Dependencies:** Commits, Activities, Claude API
**Estimated Effort:** 5-6 hours

Use AI to intelligently detect and name work sessions with context from commit messages and files changed.

**Uses Claude API to:**
- Summarize commit messages for session name
- Categorize work type (feature, bugfix, refactor, etc.)
- Estimate complexity/effort
- Suggest project assignment

#### 8. Blame/Code Ownership Analysis
**Value:** Medium - Code insights
**Complexity:** Medium
**Dependencies:** Commits with author data
**Estimated Effort:** 2-3 hours

Analyze code ownership patterns - which files you work on most, commit frequency by file.

**API Endpoints:**
- `GET /api/repositories/:id/blame/summary` - Ownership overview
- `GET /api/projects/:id/code-ownership` - Project file ownership
- `GET /api/analytics/most-changed-files` - Most frequently modified files

#### 9. Export Commit History to CSV/PDF
**Value:** Medium - Reporting
**Complexity:** Medium
**Dependencies:** Commits table, export service
**Estimated Effort:** 2-3 hours

Generate detailed commit history reports in CSV and PDF formats.

---

### Priority 4 - Lower Priority Features

#### 10-17: Additional Features (Collaboration, Templates, etc.)
- Code Review Integration
- AI Commit Message Enhancement
- Project Templates
- Team Collaboration
- Branch Strategy Enforcement
- Commit Signing/GPG
- Resource Allocation/Forecasting
- Shared Projects

---

## Implementation Strategy

### Phase 3A (Parallel - High Priority)
Implement features 1-6 in parallel using isolated worktrees and subagents:
- Feature 1: Expense Tracking per Project
- Feature 2: CSV/PDF Export
- Feature 3: Commit Analysis
- Feature 4: Contribution Graphs
- Feature 5: Code Quality Metrics
- Feature 6: Auto-activity Detection

### Phase 3B (Parallel - Medium Priority)
- Feature 7: AI Work Session Detection
- Feature 8: Blame/Ownership Analysis
- Feature 9: Commit History Export

### Phase 3C (Future)
- Remaining collaboration and advanced features

---

## Technical Decisions

### 1. Expense Tracking
- Store in `finances` table with project_id FK
- Reuse FinanceService architecture
- Add project_id to filtering

### 2. CSV/PDF Export
- Use `pdfkit` for PDF generation (lightweight, pure Node.js)
- CSV generation with custom formatting headers
- Create invoice templates system
- Support date range filtering

### 3. Commit Analysis
- Create `CommitAnalysisService` with pattern matchers
- Store analysis results in cache for performance
- Categories: feature, bugfix, refactor, docs, test, chore
- Support custom category definitions

### 4. Contribution Graphs
- Aggregate data from commits table
- Calculate daily/weekly/monthly aggregations
- Return chart-ready data structure
- Support filtering by repository/project

### 5. Code Quality Metrics
- Derive from existing commit.files_changed, additions, deletions
- Trend analysis using date grouping
- Benchmark against user's historical average
- Flag unusual patterns

### 6. Auto-activity Detection
- Algorithm: cluster commits by time gap threshold
- Time window: 30+ minute gap = new session
- Use commit timestamps to determine session bounds
- Query commits linked to new activity automatically

---

## Data Model Additions

### expenses_per_project
```sql
ALTER TABLE finances ADD COLUMN project_id INTEGER REFERENCES projects(id);
CREATE INDEX idx_finances_project ON finances(project_id);
```

### commit_analysis_cache
```sql
CREATE TABLE commit_analysis_cache (
  id SERIAL PRIMARY KEY,
  commit_id INTEGER NOT NULL REFERENCES commits(id),
  analysis_type VARCHAR(50),
  result JSONB,
  cached_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(commit_id, analysis_type)
);
```

### code_quality_metrics
```sql
CREATE TABLE code_quality_metrics (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  repository_id INTEGER REFERENCES repositories(id),
  date DATE NOT NULL,
  avg_files_changed DECIMAL,
  avg_additions DECIMAL,
  avg_deletions DECIMAL,
  large_change_count INTEGER,
  commit_count INTEGER,
  calculated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, repository_id, date)
);
```

---

## Success Criteria

- [ ] All 6 Priority 1&2 features implemented
- [ ] Comprehensive test coverage (80%+) for new features
- [ ] Database migrations completed
- [ ] API endpoints tested and documented
- [ ] Integration with existing features verified
- [ ] TypeScript compilation clean
- [ ] All tests passing
- [ ] Ready for production use

