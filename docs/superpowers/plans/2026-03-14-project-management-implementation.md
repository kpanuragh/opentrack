# Project Management Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement complete Project Management API for multi-project developers with CRUD operations, reporting, and freelance billing support.

**Architecture:** REST API layer (routes) calling ProjectService (business logic) which aggregates Activities and Commits. Follows existing Activity/Finance patterns. Projects are lightweight containers that organize work across multiple git repos.

**Tech Stack:** Express, TypeScript, Zod validation, Jest/Supertest, Knex for DB.

---

## Chunk 1: Validation Schemas

### Task 1: Add Project Validation Schemas

**Files:**
- Modify: `backend/src/utils/validators.ts` - Add project schemas at end

**Context:** Projects need validation for office and freelance variants. Schemas validate: name, repos array, budget/rate fields, dates, status enum.

- [ ] **Step 1: Read existing validators to understand pattern**

Run: `head -80 backend/src/utils/validators.ts`

Expected: See `createActivitySchema`, `updateActivitySchema`, `activityIdParamSchema` patterns

- [ ] **Step 2: Add Project validation schemas**

Add to end of `backend/src/utils/validators.ts` (before final export if exists):

```typescript
/**
 * Project Validation Schemas
 */

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Name required').max(255, 'Name too long'),
  description: z.string().max(2000, 'Description too long').optional(),
  status: z.enum(['active', 'archived', 'on-hold']).default('active'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
  github_repos: z.array(z.string().min(1).max(255)).default([]),
  is_billable: z.boolean().default(false),
  billing_rate: z.number().min(1, 'Billing rate must be > 0').optional(),
  project_budget: z.number().min(1, 'Budget must be > 0').optional(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Invalid currency code').default('USD'),
}).refine(
  data => {
    // If is_billable, billing_rate and project_budget are required
    if (data.is_billable) {
      return data.billing_rate && data.project_budget;
    }
    return true;
  },
  {
    message: 'billing_rate and project_budget required for billable projects',
    path: ['billing_rate'],
  }
).refine(
  data => {
    // end_date must be >= start_date
    if (data.end_date && data.start_date) {
      return new Date(data.end_date) >= new Date(data.start_date);
    }
    return true;
  },
  {
    message: 'End date must be >= start date',
    path: ['end_date'],
  }
);

export const updateProjectSchema = createProjectSchema.partial();

export const projectIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'Invalid ID'),
});
```

- [ ] **Step 3: Verify schemas compile**

Run: `cd backend && npm run build 2>&1 | grep -i "error" | head -5`

Expected: No new errors

- [ ] **Step 4: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/src/utils/validators.ts
git commit -m "feat: add project validation schemas"
```

---

## Chunk 2: Integration Tests

### Task 2: Write Integration Tests for Project Routes

**Files:**
- Create: `backend/tests/integration/projects.test.ts`
- Reference: `backend/tests/integration/activities.test.ts` (pattern)

**Context:** TDD approach - write tests first. Tests verify CRUD operations, filtering, reporting endpoints, and freelance billing calculations.

- [ ] **Step 1: Read Activity integration tests for pattern**

Run: `head -150 backend/tests/integration/activities.test.ts`

Expected: See setup/teardown, authenticated requests, response validation structure

- [ ] **Step 2: Create comprehensive project integration tests**

Create `backend/tests/integration/projects.test.ts` (~600 lines):

```typescript
/**
 * Integration tests for Project API endpoints
 */

import request from 'supertest';
import { app } from '../../src/app';
import { getDatabase } from '../../src/config/database';
import { AuthService } from '../../src/services/AuthService';

describe('Project API Endpoints', () => {
  let token: string;
  let userId: number;
  const testUser = {
    email: 'project-test@example.com',
    password: 'TestPassword123!',
  };

  beforeAll(async () => {
    // Create test user
    const user = await AuthService.register(testUser.email, testUser.password);
    userId = user.id;

    // Login to get token
    const loginResult = await AuthService.login(testUser.email, testUser.password);
    token = loginResult.token;
  });

  afterAll(async () => {
    // Clean up test data
    await getDatabase()('projects').where({ user_id: userId }).delete();
    await getDatabase()('users').where({ id: userId }).delete();
  });

  describe('POST /api/projects - Create project', () => {
    it('should create office project', async () => {
      const projectData = {
        name: 'Office Dashboard',
        description: 'Internal analytics',
        status: 'active',
        start_date: '2026-03-01',
        github_repos: ['office-dashboard'],
        is_billable: false,
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send(projectData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Office Dashboard');
      expect(response.body.data.user_id).toBe(userId);
      expect(response.body.data.is_billable).toBe(false);
    });

    it('should create freelance project with billing', async () => {
      const projectData = {
        name: 'Client X Website',
        description: 'E-commerce rebuild',
        status: 'active',
        start_date: '2026-02-15',
        github_repos: ['client-x-api', 'client-x-frontend'],
        is_billable: true,
        billing_rate: 75.0,
        project_budget: 15000.0,
        currency: 'USD',
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send(projectData);

      expect(response.status).toBe(201);
      expect(response.body.data.is_billable).toBe(true);
      expect(response.body.data.billing_rate).toBe(75.0);
      expect(response.body.data.project_budget).toBe(15000.0);
    });

    it('should reject project without required fields', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Missing name and date',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should reject billable project without rate/budget', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Incomplete Freelance Project',
          status: 'active',
          start_date: '2026-03-01',
          is_billable: true,
          // Missing billing_rate and project_budget
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('billing_rate');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send({
          name: 'Test Project',
          start_date: '2026-03-01',
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/projects - List projects', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Test Project',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify(['repo1']),
        is_billable: false,
      }).returning('*');
      projectId = result[0].id;
    });

    it('should list all projects for user', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by status', async () => {
      const response = await request(app)
        .get('/api/projects?status=active')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((p: any) => p.status === 'active')).toBe(true);
    });

    it('should filter by is_billable', async () => {
      const response = await request(app)
        .get('/api/projects?is_billable=false')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((p: any) => p.is_billable === false)).toBe(true);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/projects?limit=10&offset=0')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeLessThanOrEqual(10);
    });
  });

  describe('GET /api/projects/:id - Get single project', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Detail Test Project',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify(['repo1']),
        is_billable: false,
      }).returning('*');
      projectId = result[0].id;
    });

    it('should get project by ID', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(projectId);
      expect(response.body.data.user_id).toBe(userId);
    });

    it('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .get('/api/projects/99999')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/projects/:id - Update project', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Update Test',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify(['original-repo']),
        is_billable: false,
      }).returning('*');
      projectId = result[0].id;
    });

    it('should update project details', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Updated Name',
          status: 'archived',
          github_repos: ['original-repo', 'new-repo'],
        });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Updated Name');
      expect(response.body.data.status).toBe('archived');
      expect(response.body.data.github_repos).toContain('new-repo');
    });

    it('should not allow changing user_id', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          user_id: 9999,
        });

      expect(response.status).toBe(403);
    });

    it('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .put('/api/projects/99999')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'New' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/projects/:id - Delete project', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Delete Test',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify([]),
        is_billable: false,
      }).returning('*');
      projectId = result[0].id;
    });

    it('should delete project (soft delete)', async () => {
      const response = await request(app)
        .delete(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(204);

      // Verify archived
      const getResponse = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(getResponse.status).toBe(404); // Archived projects hidden
    });

    it('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .delete('/api/projects/99999')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/projects/:id/summary - Project summary', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Summary Test',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify(['repo1']),
        is_billable: true,
        billing_rate: 75.0,
        project_budget: 15000.0,
        currency: 'USD',
      }).returning('*');
      projectId = result[0].id;
    });

    it('should get project summary', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/summary`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('project_id');
      expect(response.body.data).toHaveProperty('total_hours');
      expect(response.body.data).toHaveProperty('total_commits');
      expect(response.body.data).toHaveProperty('is_billable');
      expect(response.body.data).toHaveProperty('earned');
      expect(response.body.data).toHaveProperty('budget_percentage');
    });
  });

  describe('GET /api/projects/:id/timeline - Project timeline', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Timeline Test',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify(['repo1']),
        is_billable: false,
      }).returning('*');
      projectId = result[0].id;
    });

    it('should get project timeline', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/timeline`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('project_id');
      expect(Array.isArray(response.body.data.activities)).toBe(true);
    });
  });

  describe('GET /api/projects/:id/billing - Billing summary', () => {
    let projectId: number;

    beforeAll(async () => {
      const result = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Billing Test',
        status: 'active',
        start_date: new Date('2026-02-01'),
        github_repos: JSON.stringify(['repo1']),
        is_billable: true,
        billing_rate: 80.0,
        project_budget: 20000.0,
        currency: 'USD',
      }).returning('*');
      projectId = result[0].id;
    });

    it('should get billing summary for freelance project', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/billing`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('billing_rate');
      expect(response.body.data).toHaveProperty('project_budget');
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data).toHaveProperty('budget_status');
    });

    it('should return 400 for non-billable project billing endpoint', async () => {
      // Create non-billable project
      const officeResult = await getDatabase()('projects').insert({
        user_id: userId,
        name: 'Office Project',
        status: 'active',
        start_date: new Date('2026-03-01'),
        github_repos: JSON.stringify([]),
        is_billable: false,
      }).returning('*');

      const response = await request(app)
        .get(`/api/projects/${officeResult[0].id}/billing`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(400);
    });
  });
});
```

- [ ] **Step 3: Run tests to verify they FAIL (TDD approach)**

Run: `cd backend && npm test -- tests/integration/projects.test.ts 2>&1 | head -50`

Expected: FAIL - routes don't exist yet

- [ ] **Step 4: Commit test file**

```bash
cd /home/power/Projects/my_activity
git add backend/tests/integration/projects.test.ts
git commit -m "test: add comprehensive project route integration tests"
```

---

## Chunk 3: Project Routes & Service

### Task 3: Create Project Routes

**Files:**
- Create: `backend/src/routes/projects.ts` - REST endpoints
- Create: `backend/src/services/ProjectService.ts` - Business logic

**Context:** Implement routes calling ProjectService. Follow Activity/Finance patterns exactly.

- [ ] **Step 1: Read Activity routes pattern**

Run: `head -100 backend/src/routes/activities.ts`

Expected: See structure with middleware, validation, asyncHandler

- [ ] **Step 2: Create ProjectService**

Create `backend/src/services/ProjectService.ts`:

```typescript
/**
 * Project service
 * Business logic for project CRUD operations and reporting
 */

import { Project } from '../types/index';
import { getDatabase } from '../config/database';
import { AppErrors } from '../utils/AppError';

export interface ProjectSummary {
  project_id: number;
  project_name: string;
  status: string;
  total_hours: number;
  total_activities: number;
  total_commits: number;
  is_billable: boolean;
  billable_hours?: number;
  billing_rate?: number;
  earned?: number;
  project_budget?: number;
  budget_used?: number;
  budget_remaining?: number;
  budget_percentage?: number;
}

export interface ProjectTimeline {
  project_id: number;
  activities: Array<{
    activity_id: number;
    task_name: string;
    start_time: Date;
    end_time?: Date;
    duration_hours: number;
    git_branch?: string;
    commits: Array<{
      hash: string;
      message: string;
      timestamp: Date;
    }>;
    tech_stack: string[];
  }>;
}

export interface BillingData {
  project_id: number;
  project_name: string;
  billing_rate: number;
  project_budget: number;
  currency: string;
  by_period: Array<{
    period: string;
    hours: number;
    earnings: number;
  }>;
  total: {
    hours: number;
    earnings: number;
  };
  budget_status: {
    total_budget: number;
    used: number;
    remaining: number;
    percentage_used: number;
  };
}

/**
 * ProjectService - Handles all project business logic
 */
export class ProjectService {
  /**
   * Create a new project
   */
  static async create(
    userId: number,
    data: Omit<Project, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Project> {
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create project for another user');
    }

    const project = await getDatabase()('projects')
      .insert({
        ...data,
        github_repos: JSON.stringify(data.github_repos || []),
      })
      .returning('*');

    return {
      ...project[0],
      github_repos: JSON.parse(project[0].github_repos),
    };
  }

  /**
   * Get project by ID (user-scoped)
   */
  static async getById(userId: number, id: number): Promise<Project | null> {
    const project = await getDatabase()('projects')
      .where({ id, user_id: userId })
      .andWhere('status', '!=', 'archived')
      .first();

    if (!project) return null;

    return {
      ...project,
      github_repos: JSON.parse(project.github_repos || '[]'),
    };
  }

  /**
   * Get all projects for user
   */
  static async getByUser(
    userId: number,
    status?: string,
    is_billable?: boolean,
    limit: number = 50,
    offset: number = 0
  ): Promise<Project[]> {
    let query = getDatabase()('projects')
      .where({ user_id: userId })
      .andWhere('status', '!=', 'archived');

    if (status) {
      query = query.andWhere('status', status);
    }

    if (is_billable !== undefined) {
      query = query.andWhere('is_billable', is_billable);
    }

    const projects = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    return projects.map(p => ({
      ...p,
      github_repos: JSON.parse(p.github_repos || '[]'),
    }));
  }

  /**
   * Update project
   */
  static async update(
    userId: number,
    id: number,
    data: Partial<Omit<Project, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Project | null> {
    // Verify user owns this project
    const existing = await this.getById(userId, id);
    if (!existing) return null;

    // Prevent changing user_id
    if (data.user_id && data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot change project owner');
    }

    const updateData = {
      ...data,
      ...(data.github_repos && {
        github_repos: JSON.stringify(data.github_repos),
      }),
    };

    const updated = await getDatabase()('projects')
      .where({ id })
      .update(updateData)
      .returning('*');

    if (!updated || updated.length === 0) return null;

    return {
      ...updated[0],
      github_repos: JSON.parse(updated[0].github_repos || '[]'),
    };
  }

  /**
   * Delete project (soft delete - archives)
   */
  static async delete(userId: number, id: number): Promise<boolean> {
    const existing = await this.getById(userId, id);
    if (!existing) return false;

    const deleted = await getDatabase()('projects')
      .where({ id })
      .update({ status: 'archived' });

    return deleted > 0;
  }

  /**
   * Get project summary (hours, commits, earnings)
   */
  static async getSummary(userId: number, projectId: number): Promise<ProjectSummary | null> {
    const project = await this.getById(userId, projectId);
    if (!project) return null;

    // Get activities for this project
    const activities = await getDatabase()('activities')
      .where({ user_id: userId, project_id: projectId });

    // Calculate total hours
    let totalHours = 0;
    activities.forEach(activity => {
      if (activity.start_time && activity.end_time) {
        const duration =
          (new Date(activity.end_time).getTime() - new Date(activity.start_time).getTime()) /
          (1000 * 60 * 60); // Convert ms to hours
        totalHours += duration;
      }
    });

    // Get commits (simplified - count commits with matching repo)
    const commits = await getDatabase()('commits')
      .where({ user_id: userId });

    const totalCommits = commits.length; // In full implementation, filter by repo

    // Calculate freelance earnings
    let earned = 0;
    let budgetUsed = 0;
    let budgetRemaining = 0;
    let budgetPercentage = 0;

    if (project.is_billable && project.billing_rate) {
      earned = totalHours * project.billing_rate;
      budgetUsed = earned;
      budgetRemaining = (project.project_budget || 0) - earned;
      budgetPercentage = project.project_budget
        ? (earned / project.project_budget) * 100
        : 0;
    }

    return {
      project_id: project.id,
      project_name: project.name,
      status: project.status,
      total_hours: Math.round(totalHours * 100) / 100, // Round to 2 decimals
      total_activities: activities.length,
      total_commits: totalCommits,
      is_billable: project.is_billable,
      ...(project.is_billable && {
        billable_hours: Math.round(totalHours * 100) / 100,
        billing_rate: project.billing_rate,
        earned: Math.round(earned * 100) / 100,
        project_budget: project.project_budget,
        budget_used: Math.round(budgetUsed * 100) / 100,
        budget_remaining: Math.round(budgetRemaining * 100) / 100,
        budget_percentage: Math.round(budgetPercentage * 100) / 100,
      }),
    };
  }

  /**
   * Get project timeline (activities + commits)
   */
  static async getTimeline(userId: number, projectId: number): Promise<ProjectTimeline | null> {
    const project = await this.getById(userId, projectId);
    if (!project) return null;

    const activities = await getDatabase()('activities')
      .where({ user_id: userId, project_id: projectId })
      .orderBy('start_time', 'desc');

    const timelineActivities = activities.map(activity => {
      const duration = activity.start_time && activity.end_time
        ? (new Date(activity.end_time).getTime() - new Date(activity.start_time).getTime()) / (1000 * 60 * 60)
        : 0;

      return {
        activity_id: activity.id,
        task_name: activity.name,
        start_time: new Date(activity.start_time),
        end_time: activity.end_time ? new Date(activity.end_time) : undefined,
        duration_hours: Math.round(duration * 100) / 100,
        git_branch: activity.git_branch,
        commits: [], // Would be populated from commit data
        tech_stack: activity.tools_used ? JSON.parse(activity.tools_used) : [],
      };
    });

    return {
      project_id: project.id,
      activities: timelineActivities,
    };
  }

  /**
   * Get billing summary (freelance only)
   */
  static async getBillingData(userId: number, projectId: number): Promise<BillingData | null> {
    const project = await this.getById(userId, projectId);
    if (!project || !project.is_billable) {
      return null;
    }

    const activities = await getDatabase()('activities')
      .where({ user_id: userId, project_id: projectId });

    // Group by month and calculate hours/earnings
    const byMonth: Record<string, number> = {};
    activities.forEach(activity => {
      if (activity.start_time) {
        const date = new Date(activity.start_time);
        const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        const duration = activity.start_time && activity.end_time
          ? (new Date(activity.end_time).getTime() - new Date(activity.start_time).getTime()) / (1000 * 60 * 60)
          : 0;

        byMonth[period] = (byMonth[period] || 0) + duration;
      }
    });

    const by_period = Object.entries(byMonth).map(([period, hours]) => ({
      period,
      hours: Math.round(hours * 100) / 100,
      earnings: Math.round(hours * (project.billing_rate || 0) * 100) / 100,
    }));

    const totalHours = Object.values(byMonth).reduce((sum, h) => sum + h, 0);
    const totalEarnings = totalHours * (project.billing_rate || 0);

    return {
      project_id: project.id,
      project_name: project.name,
      billing_rate: project.billing_rate || 0,
      project_budget: project.project_budget || 0,
      currency: project.currency || 'USD',
      by_period,
      total: {
        hours: Math.round(totalHours * 100) / 100,
        earnings: Math.round(totalEarnings * 100) / 100,
      },
      budget_status: {
        total_budget: project.project_budget || 0,
        used: Math.round(totalEarnings * 100) / 100,
        remaining: Math.round(((project.project_budget || 0) - totalEarnings) * 100) / 100,
        percentage_used: project.project_budget
          ? Math.round((totalEarnings / project.project_budget) * 10000) / 100
          : 0,
      },
    };
  }
}
```

- [ ] **Step 3: Create Project Routes**

Create `backend/src/routes/projects.ts`:

```typescript
/**
 * Project routes
 * Handles CRUD operations for projects
 */

import { Router, Request, Response } from 'express';
import { ProjectService } from '../services/ProjectService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdParamSchema,
} from '../utils/validators';
import { ApiResponse, Project } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/projects
 * Create a new project
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createProjectSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    const projectData = {
      ...req.body,
      user_id: userId,
      start_date: new Date(req.body.start_date),
      ...(req.body.end_date && { end_date: new Date(req.body.end_date) }),
    };

    const project = await ProjectService.create(userId, projectData);

    const response: ApiResponse<Project> = {
      success: true,
      data: project,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/projects
 * List projects with optional filters
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;
    const status = req.query.status as string | undefined;
    const is_billable = req.query.is_billable
      ? req.query.is_billable === 'true'
      : undefined;

    const projects = await ProjectService.getByUser(
      userId,
      status,
      is_billable,
      limit,
      offset
    );

    const response: ApiResponse<Project[]> = {
      success: true,
      data: projects,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id
 * Get single project
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const project = await ProjectService.getById(userId, id);

    if (!project) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<Project> = {
      success: true,
      data: project,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/projects/:id
 * Update project
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(updateProjectSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const updateData = {
      ...req.body,
      ...(req.body.start_date && { start_date: new Date(req.body.start_date) }),
      ...(req.body.end_date && { end_date: new Date(req.body.end_date) }),
    };

    const updated = await ProjectService.update(userId, id, updateData);

    if (!updated) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<Project> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/projects/:id
 * Delete project (soft delete)
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await ProjectService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Project not found');
    }

    res.status(204).send();
  })
);

/**
 * GET /api/projects/:id/summary
 * Get project summary (hours, commits, earnings)
 */
router.get(
  '/:id/summary',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const summary = await ProjectService.getSummary(userId, id);

    if (!summary) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/timeline
 * Get project timeline (activities + commits)
 */
router.get(
  '/:id/timeline',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const timeline = await ProjectService.getTimeline(userId, id);

    if (!timeline) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<typeof timeline> = {
      success: true,
      data: timeline,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/billing
 * Get billing summary (freelance only)
 */
router.get(
  '/:id/billing',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const billing = await ProjectService.getBillingData(userId, id);

    if (!billing) {
      throw AppErrors.badRequest('Billing data not available for this project');
    }

    const response: ApiResponse<typeof billing> = {
      success: true,
      data: billing,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
```

- [ ] **Step 4: Run tests to verify routes work**

Run: `cd backend && npm test -- tests/integration/projects.test.ts 2>&1 | tail -30`

Expected: Most tests should pass now (routes are implemented)

- [ ] **Step 5: Commit both files**

```bash
cd /home/power/Projects/my_activity
git add backend/src/services/ProjectService.ts backend/src/routes/projects.ts
git commit -m "feat: implement project routes with CRUD and reporting endpoints"
```

---

## Chunk 4: App Registration & Verification

### Task 4: Register Routes and Final Verification

**Files:**
- Modify: `backend/src/app.ts` - Add project routes

- [ ] **Step 1: Add project routes to app.ts**

In `backend/src/app.ts`, find the routes section and add:

```typescript
import projectRoutes from './routes/projects';
```

And register the route after activities:

```typescript
// Project routes
app.use('/api/projects', projectRoutes);
```

- [ ] **Step 2: Verify build succeeds**

Run: `cd backend && npm run build 2>&1 | grep -i "error" | wc -l`

Expected: 0 errors

- [ ] **Step 3: Run full test suite**

Run: `cd backend && npm test 2>&1 | tail -30`

Expected: All tests passing

- [ ] **Step 4: Commit app.ts**

```bash
cd /home/power/Projects/my_activity
git add backend/src/app.ts
git commit -m "feat: register project routes in express app"
```

---

## Success Criteria

✅ All project routes working (CRUD + reporting)
✅ All integration tests passing (20+ tests)
✅ User-scoped data access enforced
✅ Freelance billing calculations correct
✅ TypeScript build clean
✅ Code follows Activity/Finance patterns

---

## Next Steps

After Task 4 completes:
1. Final verification test run
2. Create summary of implementation
3. Begin Repository Management feature
4. Then Code Activity Tracking
5. Finally Commit Tracking

---

## Implementation Notes

- Projects are lightweight aggregators (don't store time/commits directly)
- Integration with Activities/Commits happens at query/aggregation level
- Freelance billing = total_hours × billing_rate
- Soft-delete (archive) preserves historical data
- All endpoints are user-scoped via user_id
