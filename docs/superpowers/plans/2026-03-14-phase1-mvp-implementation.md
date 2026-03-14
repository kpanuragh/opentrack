# Phase 1 MVP Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working web application for tracking daily activities, finances, and git commits with user authentication and a simple dashboard.

**Architecture:** Monolithic Node.js + React + PostgreSQL. Backend serves API + static frontend. All data persists locally. Git integration via webhooks + polling scheduler.

**Tech Stack:**
- Frontend: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query
- Backend: Node.js, Express, TypeScript, PostgreSQL, Knex migrations
- Testing: Jest (backend), Vitest + RTL (frontend)
- Deployment: Docker Compose

**Phase 1 Scope**: Auth, Activity/Finance/Project CRUD, Git integration basics, daily dashboard, 80%+ tests

---

## File Structure Overview

Before we start, here's the complete directory structure we'll create:

```
my-activity/
├── backend/
│   ├── src/
│   │   ├── types/
│   │   │   ├── index.ts               # All TypeScript interfaces
│   │   │   └── models.ts
│   │   ├── config/
│   │   │   ├── database.ts            # Database connection pool
│   │   │   ├── env.ts                 # Environment validation
│   │   │   └── constants.ts
│   │   ├── db/
│   │   │   ├── migrations/            # Knex migrations
│   │   │   │   ├── 001_create_users.ts
│   │   │   │   ├── 002_create_activities.ts
│   │   │   │   ├── 003_create_finances.ts
│   │   │   │   ├── 004_create_projects.ts
│   │   │   │   ├── 005_create_code_activities.ts
│   │   │   │   ├── 006_create_repositories.ts
│   │   │   │   └── 007_create_commits.ts
│   │   │   ├── seeds/
│   │   │   │   └── seed.ts
│   │   │   └── knexfile.ts
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   ├── Activity.ts
│   │   │   ├── Finance.ts
│   │   │   ├── Project.ts
│   │   │   ├── CodeActivity.ts
│   │   │   ├── Repository.ts
│   │   │   └── Commit.ts
│   │   ├── services/
│   │   │   ├── AuthService.ts
│   │   │   ├── ActivityService.ts
│   │   │   ├── FinanceService.ts
│   │   │   ├── ProjectService.ts
│   │   │   ├── CodeActivityService.ts
│   │   │   ├── GitIntegrationService.ts
│   │   │   └── AnalyticsService.ts
│   │   ├── routes/
│   │   │   ├── index.ts
│   │   │   ├── auth.ts
│   │   │   ├── activities.ts
│   │   │   ├── finances.ts
│   │   │   ├── projects.ts
│   │   │   ├── code-activities.ts
│   │   │   ├── git.ts
│   │   │   └── analytics.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts                # JWT verification
│   │   │   ├── errorHandler.ts        # Global error handling
│   │   │   ├── validation.ts          # Request validation
│   │   │   └── rateLimit.ts
│   │   ├── jobs/
│   │   │   └── gitSyncJob.ts
│   │   ├── utils/
│   │   │   ├── validators.ts
│   │   │   ├── hash.ts                # Password hashing
│   │   │   └── jwt.ts                 # Token generation
│   │   ├── app.ts                     # Express app setup
│   │   └── server.ts                  # Entry point
│   ├── tests/
│   │   ├── unit/
│   │   │   ├── services/
│   │   │   │   ├── AuthService.test.ts
│   │   │   │   ├── ActivityService.test.ts
│   │   │   │   └── ...
│   │   │   └── utils/
│   │   ├── integration/
│   │   │   ├── auth.test.ts
│   │   │   ├── activities.test.ts
│   │   │   └── ...
│   │   └── fixtures/
│   │       └── seedData.ts
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.js
│   ├── .env.example
│   └── .dockerignore
├── frontend/
│   ├── src/
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── client.ts              # Axios/fetch instance
│   │   │   ├── auth.ts
│   │   │   ├── activities.ts
│   │   │   ├── finances.ts
│   │   │   ├── projects.ts
│   │   │   └── analytics.ts
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── useActivities.ts
│   │   │   ├── useFinances.ts
│   │   │   └── useQuery.ts            # Wrapper around TanStack Query
│   │   ├── components/
│   │   │   ├── Layout/
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   └── Layout.tsx
│   │   │   ├── Activity/
│   │   │   │   ├── ActivityForm.tsx
│   │   │   │   ├── ActivityList.tsx
│   │   │   │   └── ActivityCard.tsx
│   │   │   ├── Finance/
│   │   │   │   ├── FinanceForm.tsx
│   │   │   │   ├── FinanceList.tsx
│   │   │   │   └── FinanceCard.tsx
│   │   │   ├── Project/
│   │   │   │   ├── ProjectForm.tsx
│   │   │   │   └── ProjectList.tsx
│   │   │   ├── Dashboard/
│   │   │   │   ├── DailyWidget.tsx
│   │   │   │   ├── TimeBreakdown.tsx
│   │   │   │   └── RecentActivities.tsx
│   │   │   └── Common/
│   │   │       ├── Button.tsx
│   │   │       ├── Modal.tsx
│   │   │       └── Form.tsx
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Activities.tsx
│   │   │   ├── Finances.tsx
│   │   │   ├── Projects.tsx
│   │   │   └── Settings.tsx
│   │   ├── utils/
│   │   │   ├── formatters.ts
│   │   │   └── validators.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   ├── tests/
│   │   └── components/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── vitest.config.ts
│   ├── .env.example
│   └── Dockerfile
├── docker-compose.yml
├── .gitignore
├── README.md
└── docs/
    └── superpowers/
        ├── specs/
        │   └── 2026-03-14-activity-tracking-design.md
        └── plans/
            └── 2026-03-14-phase1-mvp-implementation.md
```

---

## Chunk 1: Project Setup & Database Schema

### Task 1.1: Initialize Backend Project

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/.env.example`
- Create: `backend/Dockerfile`

- [ ] **Step 1: Create backend directory and package.json**

```bash
cd /home/power/Projects/my_activity
mkdir -p backend/src backend/tests/{unit,integration}
```

```json
// backend/package.json
{
  "name": "activity-tracker-backend",
  "version": "1.0.0",
  "description": "Backend for activity tracking application",
  "main": "dist/server.js",
  "scripts": {
    "dev": "ts-node src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "jest --coverage",
    "test:watch": "jest --watch",
    "migrate:latest": "knex migrate:latest --env development",
    "migrate:rollback": "knex migrate:rollback --env development",
    "seed": "knex seed:run --env development"
  },
  "keywords": [],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "express": "^4.18.2",
    "typescript": "^5.3.3",
    "dotenv": "^16.3.1",
    "pg": "^8.11.0",
    "knex": "^3.1.0",
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.1.2",
    "zod": "^3.22.4",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.1.5",
    "node-cron": "^3.0.2",
    "simple-git": "^3.20.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.10.6",
    "@types/bcrypt": "^5.0.2",
    "@types/jsonwebtoken": "^9.0.7",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.11",
    "ts-jest": "^29.1.1",
    "ts-node": "^10.9.2",
    "supertest": "^6.3.3",
    "@types/supertest": "^6.0.2"
  }
}
```

- [ ] **Step 2: Create TypeScript configuration**

```json
// backend/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "tests"]
}
```

- [ ] **Step 3: Create .env.example**

```bash
# backend/.env.example
NODE_ENV=development
PORT=5000

# Database
DATABASE_URL=postgresql://activity_user:activity_password@localhost:5432/activity_db
DB_HOST=localhost
DB_PORT=5432
DB_NAME=activity_db
DB_USER=activity_user
DB_PASSWORD=activity_password

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRY=24h
REFRESH_TOKEN_SECRET=your-refresh-token-secret
REFRESH_TOKEN_EXPIRY=7d

# CORS
FRONTEND_URL=http://localhost:3000

# Git
GIT_SYNC_INTERVAL=30
```

- [ ] **Step 4: Create Dockerfile**

```dockerfile
# backend/Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 5000

CMD ["npm", "start"]
```

- [ ] **Step 5: Commit**

```bash
cd /home/power/Projects/my_activity
git add backend/package.json backend/tsconfig.json backend/.env.example backend/Dockerfile
git commit -m "setup: initialize backend project structure"
```

---

### Task 1.2: Create Database Migrations

**Files:**
- Create: `backend/db/knexfile.ts`
- Create: `backend/db/migrations/001_create_users.ts`
- Create: `backend/db/migrations/002_create_activities.ts`
- Create: `backend/db/migrations/003_create_finances.ts`
- Create: `backend/db/migrations/004_create_projects.ts`
- Create: `backend/db/migrations/005_create_code_activities.ts`
- Create: `backend/db/migrations/006_create_repositories.ts`
- Create: `backend/db/migrations/007_create_commits.ts`

- [ ] **Step 1: Create knexfile configuration**

```typescript
// backend/db/knexfile.ts
require('dotenv').config();

const config = {
  development: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'activity_user',
      password: process.env.DB_PASSWORD || 'activity_password',
      database: process.env.DB_NAME || 'activity_db',
    },
    migrations: {
      directory: './migrations',
    },
    seeds: {
      directory: './seeds',
    },
  },
};

module.exports = config;
```

- [ ] **Step 2: Create users migration**

```typescript
// backend/db/migrations/001_create_users.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('email').unique().notNullable();
    table.string('password_hash').notNullable();
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('users');
}
```

- [ ] **Step 3: Create activities migration**

```typescript
// backend/db/migrations/002_create_activities.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('activities', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.string('name').notNullable();
    table.string('category').notNullable();
    table.text('description');
    table.timestamp('start_time').notNullable();
    table.timestamp('end_time').notNullable();
    table.integer('energy_level').checkBetween([1, 10]);
    table.string('mood');
    table.string('location');
    table.string('tools_used');
    table.integer('breaks_count').defaultTo(0);
    table.jsonb('tags').defaultTo('[]');
    table.text('notes');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['created_at']);
    table.index(['category']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('activities');
}
```

- [ ] **Step 4: Create finances migration**

```typescript
// backend/db/migrations/003_create_finances.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('finances', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.decimal('amount', 12, 2).notNullable().checkPositive();
    table.enum('type', ['expense', 'income']).notNullable();
    table.string('category').notNullable();
    table.text('description');
    table.string('vendor_or_client');
    table.string('payment_method');
    table.boolean('is_recurring').defaultTo(false);
    table.string('recurring_frequency');
    table.integer('project_id').references('projects.id').onDelete('SET NULL');
    table.string('tax_category');
    table.string('receipt_url');
    table.date('transaction_date').notNullable();
    table.jsonb('tags').defaultTo('[]');
    table.text('notes');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['created_at']);
    table.index(['type']);
    table.index(['category']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('finances');
}
```

- [ ] **Step 5: Create projects migration**

```typescript
// backend/db/migrations/004_create_projects.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('projects', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.string('name').notNullable();
    table.text('description');
    table.enum('status', ['active', 'archived', 'on-hold']).defaultTo('active');
    table.date('start_date');
    table.date('end_date');
    table.string('technology_stack');
    table.jsonb('tags').defaultTo('[]');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['status']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('projects');
}
```

- [ ] **Step 6: Create code_activities migration**

```typescript
// backend/db/migrations/005_create_code_activities.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('code_activities', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('project_id').notNullable().references('projects.id').onDelete('CASCADE');
    table.enum('activity_type', ['coding', 'r&d', 'research', 'refactor', 'review', 'other']).notNullable();
    table.text('description');
    table.integer('duration_minutes');
    table.timestamp('start_time');
    table.timestamp('end_time');
    table.enum('status', ['in-progress', 'completed', 'paused']).defaultTo('in-progress');
    table.string('priority');
    table.integer('effort_level').checkBetween([1, 10]);
    table.integer('complexity').checkBetween([1, 10]);
    table.jsonb('tags').defaultTo('[]');
    table.text('notes');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['project_id']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('code_activities');
}
```

- [ ] **Step 7: Create repositories migration**

```typescript
// backend/db/migrations/006_create_repositories.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('repositories', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('project_id').references('projects.id').onDelete('SET NULL');
    table.string('repo_name').notNullable();
    table.string('local_path');
    table.string('remote_url');
    table.string('webhook_secret');
    table.timestamp('last_sync_at');
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);

    table.index(['user_id']);
    table.unique(['user_id', 'repo_name']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('repositories');
}
```

- [ ] **Step 8: Create commits migration**

```typescript
// backend/db/migrations/007_create_commits.ts
import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('commits', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('project_id').references('projects.id').onDelete('SET NULL');
    table.integer('repository_id').notNullable().references('repositories.id').onDelete('CASCADE');
    table.string('commit_hash').notNullable().unique();
    table.string('branch').notNullable();
    table.text('message');
    table.integer('files_changed').defaultTo(0);
    table.integer('additions').defaultTo(0);
    table.integer('deletions').defaultTo(0);
    table.string('author_name');
    table.string('author_email');
    table.timestamp('timestamp').notNullable();
    table.integer('linked_code_activity_id').references('code_activities.id').onDelete('SET NULL');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['project_id']);
    table.index(['repository_id']);
    table.index(['timestamp']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('commits');
}
```

- [ ] **Step 9: Commit**

```bash
git add backend/db/
git commit -m "feat: create database migrations for all entities"
```

---

### Task 1.3: Initialize Docker Compose

**Files:**
- Create: `docker-compose.yml`
- Create: `.gitignore`

- [ ] **Step 1: Create docker-compose.yml**

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: activity_db
    environment:
      POSTGRES_USER: activity_user
      POSTGRES_PASSWORD: activity_password
      POSTGRES_DB: activity_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U activity_user"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: activity_backend
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      NODE_ENV: development
      PORT: 5000
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: activity_db
      DB_USER: activity_user
      DB_PASSWORD: activity_password
      JWT_SECRET: dev-secret-key-change-in-production
      FRONTEND_URL: http://localhost:3000
    ports:
      - "5000:5000"
    volumes:
      - ./backend/src:/app/src
    command: npm run dev

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: activity_frontend
    depends_on:
      - backend
    environment:
      VITE_API_URL: http://localhost:5000
    ports:
      - "3000:3000"
    volumes:
      - ./frontend/src:/app/src
    command: npm run dev

volumes:
  postgres_data:
```

- [ ] **Step 2: Create .gitignore**

```bash
# .gitignore
node_modules/
dist/
build/
coverage/
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~
.DS_Store

# Docker
postgres_data/

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Dependencies
package-lock.json
yarn.lock
pnpm-lock.yaml

# Temp
tmp/
temp/
```

- [ ] **Step 3: Commit**

```bash
git add docker-compose.yml .gitignore
git commit -m "setup: add docker-compose and gitignore"
```

---

## Chunk 2: Backend Foundation & Database Setup

### Task 2.1: Create Backend Core Configuration

**Files:**
- Create: `backend/src/types/index.ts`
- Create: `backend/src/config/env.ts`
- Create: `backend/src/config/database.ts`
- Create: `backend/src/config/constants.ts`

- [ ] **Step 1: Create types file**

```typescript
// backend/src/types/index.ts
export interface User {
  id: number;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export interface Activity {
  id: number;
  user_id: number;
  name: string;
  category: string;
  description?: string;
  start_time: Date;
  end_time: Date;
  energy_level?: number;
  mood?: string;
  location?: string;
  tools_used?: string;
  breaks_count?: number;
  tags?: string[];
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Finance {
  id: number;
  user_id: number;
  amount: number;
  type: 'expense' | 'income';
  category: string;
  description?: string;
  vendor_or_client?: string;
  payment_method?: string;
  is_recurring?: boolean;
  recurring_frequency?: string;
  project_id?: number;
  tax_category?: string;
  receipt_url?: string;
  transaction_date: Date;
  tags?: string[];
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Project {
  id: number;
  user_id: number;
  name: string;
  description?: string;
  status: 'active' | 'archived' | 'on-hold';
  start_date?: Date;
  end_date?: Date;
  technology_stack?: string;
  tags?: string[];
  created_at: Date;
  updated_at: Date;
}

export interface CodeActivity {
  id: number;
  user_id: number;
  project_id: number;
  activity_type: 'coding' | 'r&d' | 'research' | 'refactor' | 'review' | 'other';
  description?: string;
  duration_minutes?: number;
  start_time?: Date;
  end_time?: Date;
  status: 'in-progress' | 'completed' | 'paused';
  priority?: string;
  effort_level?: number;
  complexity?: number;
  tags?: string[];
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Repository {
  id: number;
  user_id: number;
  project_id?: number;
  repo_name: string;
  local_path?: string;
  remote_url?: string;
  webhook_secret?: string;
  last_sync_at?: Date;
  is_active: boolean;
  created_at: Date;
}

export interface Commit {
  id: number;
  user_id: number;
  project_id?: number;
  repository_id: number;
  commit_hash: string;
  branch: string;
  message?: string;
  files_changed: number;
  additions: number;
  deletions: number;
  author_name?: string;
  author_email?: string;
  timestamp: Date;
  linked_code_activity_id?: number;
  created_at: Date;
}

export interface AuthPayload {
  userId: number;
  email: string;
  iat: number;
  exp: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
```

- [ ] **Step 2: Create environment configuration**

```typescript
// backend/src/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().pipe(z.coerce.number()).default('5000'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.string().pipe(z.coerce.number()).default('5432'),
  DB_USER: z.string().default('activity_user'),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string().default('activity_db'),
  JWT_SECRET: z.string(),
  JWT_EXPIRY: z.string().default('24h'),
  REFRESH_TOKEN_SECRET: z.string().default('refresh-secret'),
  REFRESH_TOKEN_EXPIRY: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  GIT_SYNC_INTERVAL: z.string().pipe(z.coerce.number()).default('30'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function loadEnv(): EnvConfig {
  require('dotenv').config();

  const config = envSchema.parse(process.env);
  return config;
}

export const env = loadEnv();
```

- [ ] **Step 3: Create database configuration**

```typescript
// backend/src/config/database.ts
import knex, { Knex } from 'knex';
import { env } from './env';

let db: Knex | null = null;

export function initializeDatabase(): Knex {
  if (db) return db;

  db = knex({
    client: 'pg',
    connection: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
    },
    migrations: {
      directory: './db/migrations',
    },
  });

  return db;
}

export function getDatabase(): Knex {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.destroy();
    db = null;
  }
}
```

- [ ] **Step 4: Create constants**

```typescript
// backend/src/config/constants.ts
export const ENERGY_LEVELS = {
  MIN: 1,
  MAX: 10,
};

export const EFFORT_LEVELS = {
  MIN: 1,
  MAX: 10,
};

export const ACTIVITY_TYPES = ['coding', 'r&d', 'research', 'refactor', 'review', 'other'] as const;

export const FINANCE_TYPES = ['expense', 'income'] as const;

export const PROJECT_STATUSES = ['active', 'archived', 'on-hold'] as const;

export const CODE_ACTIVITY_STATUSES = ['in-progress', 'completed', 'paused'] as const;

export const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  USER_EXISTS: 'User with this email already exists',
  USER_NOT_FOUND: 'User not found',
  UNAUTHORIZED: 'Unauthorized access',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation error',
  INTERNAL_ERROR: 'Internal server error',
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};
```

- [ ] **Step 5: Commit**

```bash
git add backend/src/types/ backend/src/config/
git commit -m "feat: add backend core configuration and types"
```

---

### Task 2.2: Create Database Models

**Files:**
- Create: `backend/src/models/User.ts`
- Create: `backend/src/models/Activity.ts`
- Create: `backend/src/models/Finance.ts`
- Create: `backend/src/models/Project.ts`
- Create: `backend/src/models/CodeActivity.ts`
- Create: `backend/src/models/Repository.ts`
- Create: `backend/src/models/Commit.ts`

- [ ] **Step 1: Create User model**

```typescript
// backend/src/models/User.ts
import { getDatabase } from '../config/database';
import { User } from '../types';

export class UserModel {
  private static table = 'users';

  static async create(email: string, passwordHash: string): Promise<User> {
    const [user] = await getDatabase()
      .insert({ email, password_hash: passwordHash })
      .into(this.table)
      .returning('*');
    return user;
  }

  static async findByEmail(email: string): Promise<User | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ email })
      .first();
  }

  static async findById(id: number): Promise<User | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ id })
      .first();
  }
}
```

- [ ] **Step 2: Create Activity model**

```typescript
// backend/src/models/Activity.ts
import { getDatabase } from '../config/database';
import { Activity } from '../types';

export class ActivityModel {
  private static table = 'activities';

  static async create(data: Omit<Activity, 'id' | 'created_at' | 'updated_at'>): Promise<Activity> {
    const [activity] = await getDatabase()
      .insert(data)
      .into(this.table)
      .returning('*');
    return activity;
  }

  static async findByUserAndId(userId: number, id: number): Promise<Activity | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId, id })
      .first();
  }

  static async findByUserId(userId: number, limit = 50, offset = 0): Promise<Activity[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  static async update(userId: number, id: number, data: Partial<Activity>): Promise<Activity | undefined> {
    const [activity] = await getDatabase()
      .update(data)
      .into(this.table)
      .where({ user_id: userId, id })
      .returning('*');
    return activity;
  }

  static async delete(userId: number, id: number): Promise<boolean> {
    const result = await getDatabase()
      .del()
      .from(this.table)
      .where({ user_id: userId, id });
    return result > 0;
  }

  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Activity[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .whereRaw('start_time >= ? AND end_time <= ?', [startDate, endDate])
      .orderBy('start_time', 'asc');
  }
}
```

- [ ] **Step 3: Create Finance model**

```typescript
// backend/src/models/Finance.ts
import { getDatabase } from '../config/database';
import { Finance } from '../types';

export class FinanceModel {
  private static table = 'finances';

  static async create(data: Omit<Finance, 'id' | 'created_at' | 'updated_at'>): Promise<Finance> {
    const [finance] = await getDatabase()
      .insert(data)
      .into(this.table)
      .returning('*');
    return finance;
  }

  static async findByUserAndId(userId: number, id: number): Promise<Finance | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId, id })
      .first();
  }

  static async findByUserId(userId: number, limit = 50, offset = 0): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .orderBy('transaction_date', 'desc')
      .limit(limit)
      .offset(offset);
  }

  static async update(userId: number, id: number, data: Partial<Finance>): Promise<Finance | undefined> {
    const [finance] = await getDatabase()
      .update(data)
      .into(this.table)
      .where({ user_id: userId, id })
      .returning('*');
    return finance;
  }

  static async delete(userId: number, id: number): Promise<boolean> {
    const result = await getDatabase()
      .del()
      .from(this.table)
      .where({ user_id: userId, id });
    return result > 0;
  }

  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .whereRaw('transaction_date >= ? AND transaction_date <= ?', [startDate, endDate])
      .orderBy('transaction_date', 'asc');
  }

  static async findByUserAndType(userId: number, type: 'expense' | 'income'): Promise<Finance[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId, type })
      .orderBy('transaction_date', 'desc');
  }
}
```

- [ ] **Step 4: Create Project model**

```typescript
// backend/src/models/Project.ts
import { getDatabase } from '../config/database';
import { Project } from '../types';

export class ProjectModel {
  private static table = 'projects';

  static async create(data: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Project> {
    const [project] = await getDatabase()
      .insert(data)
      .into(this.table)
      .returning('*');
    return project;
  }

  static async findByUserAndId(userId: number, id: number): Promise<Project | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId, id })
      .first();
  }

  static async findByUserId(userId: number): Promise<Project[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .orderBy('created_at', 'desc');
  }

  static async update(userId: number, id: number, data: Partial<Project>): Promise<Project | undefined> {
    const [project] = await getDatabase()
      .update(data)
      .into(this.table)
      .where({ user_id: userId, id })
      .returning('*');
    return project;
  }

  static async delete(userId: number, id: number): Promise<boolean> {
    const result = await getDatabase()
      .del()
      .from(this.table)
      .where({ user_id: userId, id });
    return result > 0;
  }
}
```

- [ ] **Step 5: Create CodeActivity model**

```typescript
// backend/src/models/CodeActivity.ts
import { getDatabase } from '../config/database';
import { CodeActivity } from '../types';

export class CodeActivityModel {
  private static table = 'code_activities';

  static async create(
    data: Omit<CodeActivity, 'id' | 'created_at' | 'updated_at'>
  ): Promise<CodeActivity> {
    const [activity] = await getDatabase()
      .insert(data)
      .into(this.table)
      .returning('*');
    return activity;
  }

  static async findByUserAndId(userId: number, id: number): Promise<CodeActivity | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId, id })
      .first();
  }

  static async findByProjectId(projectId: number): Promise<CodeActivity[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ project_id: projectId })
      .orderBy('created_at', 'desc');
  }

  static async update(
    userId: number,
    id: number,
    data: Partial<CodeActivity>
  ): Promise<CodeActivity | undefined> {
    const [activity] = await getDatabase()
      .update(data)
      .into(this.table)
      .where({ user_id: userId, id })
      .returning('*');
    return activity;
  }

  static async delete(userId: number, id: number): Promise<boolean> {
    const result = await getDatabase()
      .del()
      .from(this.table)
      .where({ user_id: userId, id });
    return result > 0;
  }
}
```

- [ ] **Step 6: Create Repository model**

```typescript
// backend/src/models/Repository.ts
import { getDatabase } from '../config/database';
import { Repository } from '../types';

export class RepositoryModel {
  private static table = 'repositories';

  static async create(data: Omit<Repository, 'id' | 'created_at'>): Promise<Repository> {
    const [repo] = await getDatabase()
      .insert(data)
      .into(this.table)
      .returning('*');
    return repo;
  }

  static async findByUserId(userId: number): Promise<Repository[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId });
  }

  static async findByUserAndId(userId: number, id: number): Promise<Repository | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId, id })
      .first();
  }

  static async update(userId: number, id: number, data: Partial<Repository>): Promise<Repository | undefined> {
    const [repo] = await getDatabase()
      .update(data)
      .into(this.table)
      .where({ user_id: userId, id })
      .returning('*');
    return repo;
  }

  static async delete(userId: number, id: number): Promise<boolean> {
    const result = await getDatabase()
      .del()
      .from(this.table)
      .where({ user_id: userId, id });
    return result > 0;
  }
}
```

- [ ] **Step 7: Create Commit model**

```typescript
// backend/src/models/Commit.ts
import { getDatabase } from '../config/database';
import { Commit } from '../types';

export class CommitModel {
  private static table = 'commits';

  static async create(data: Omit<Commit, 'id' | 'created_at'>): Promise<Commit> {
    const [commit] = await getDatabase()
      .insert(data)
      .into(this.table)
      .returning('*');
    return commit;
  }

  static async findByHash(commitHash: string): Promise<Commit | undefined> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ commit_hash: commitHash })
      .first();
  }

  static async findByRepositoryId(repositoryId: number, limit = 100): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ repository_id: repositoryId })
      .orderBy('timestamp', 'desc')
      .limit(limit);
  }

  static async findByUserId(userId: number, limit = 100): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .orderBy('timestamp', 'desc')
      .limit(limit);
  }

  static async findByUserAndDateRange(
    userId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Commit[]> {
    return getDatabase()
      .select('*')
      .from(this.table)
      .where({ user_id: userId })
      .whereRaw('timestamp >= ? AND timestamp <= ?', [startDate, endDate])
      .orderBy('timestamp', 'asc');
  }
}
```

- [ ] **Step 8: Commit**

```bash
git add backend/src/models/
git commit -m "feat: add database models for all entities"
```

---

**End of Chunk 2**

(Continuing in next chunk due to length...)

---

## Chunk 3: Authentication System

### Task 3.1: Create Authentication Utilities

**Files:**
- Create: `backend/src/utils/hash.ts`
- Create: `backend/src/utils/jwt.ts`
- Create: `backend/src/utils/validators.ts`

- [ ] **Step 1: Create password hashing utility**

```typescript
// backend/src/utils/hash.ts
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
```

- [ ] **Step 2: Create JWT utility**

```typescript
// backend/src/utils/jwt.ts
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthPayload } from '../types';

export function generateToken(userId: number, email: string): string {
  return jwt.sign(
    { userId, email },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRY }
  );
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, env.JWT_SECRET) as AuthPayload;
  } catch (error) {
    return null;
  }
}

export function decodeToken(token: string): AuthPayload | null {
  try {
    return jwt.decode(token) as AuthPayload;
  } catch (error) {
    return null;
  }
}
```

- [ ] **Step 3: Create validators**

```typescript
// backend/src/utils/validators.ts
import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string(),
});

export const activitySchema = z.object({
  name: z.string().min(1, 'Activity name is required'),
  category: z.string().min(1, 'Category is required'),
  description: z.string().optional(),
  start_time: z.string().datetime(),
  end_time: z.string().datetime(),
  energy_level: z.number().min(1).max(10).optional(),
  mood: z.string().optional(),
  location: z.string().optional(),
  tools_used: z.string().optional(),
  breaks_count: z.number().min(0).optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

export const financeSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['expense', 'income']),
  category: z.string().min(1, 'Category is required'),
  description: z.string().optional(),
  vendor_or_client: z.string().optional(),
  payment_method: z.string().optional(),
  is_recurring: z.boolean().optional(),
  recurring_frequency: z.string().optional(),
  project_id: z.number().optional(),
  tax_category: z.string().optional(),
  receipt_url: z.string().url().optional(),
  transaction_date: z.string().datetime(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

export const projectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().optional(),
  status: z.enum(['active', 'archived', 'on-hold']).default('active'),
  start_date: z.string().datetime().optional(),
  end_date: z.string().datetime().optional(),
  technology_stack: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export const codeActivitySchema = z.object({
  project_id: z.number().positive('Project ID is required'),
  activity_type: z.enum(['coding', 'r&d', 'research', 'refactor', 'review', 'other']),
  description: z.string().optional(),
  duration_minutes: z.number().min(0).optional(),
  start_time: z.string().datetime().optional(),
  end_time: z.string().datetime().optional(),
  status: z.enum(['in-progress', 'completed', 'paused']).default('in-progress'),
  priority: z.string().optional(),
  effort_level: z.number().min(1).max(10).optional(),
  complexity: z.number().min(1).max(10).optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
});
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/utils/
git commit -m "feat: add authentication and validation utilities"
```

---

### Task 3.2: Create Authentication Middleware

**Files:**
- Create: `backend/src/middleware/auth.ts`
- Create: `backend/src/middleware/validation.ts`
- Create: `backend/src/middleware/errorHandler.ts`

- [ ] **Step 1: Create auth middleware**

```typescript
// backend/src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants';

declare global {
  namespace Express {
    interface Request {
      userId?: number;
      userEmail?: string;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
      return;
    }

    const token = authHeader.slice(7);
    const payload = verifyToken(token);

    if (!payload) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
      return;
    }

    req.userId = payload.userId;
    req.userEmail = payload.email;
    next();
  } catch (error) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
    });
  }
}

export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      const payload = verifyToken(token);
      if (payload) {
        req.userId = payload.userId;
        req.userEmail = payload.email;
      }
    }
    next();
  } catch (error) {
    next();
  }
}
```

- [ ] **Step 2: Create validation middleware**

```typescript
// backend/src/middleware/validation.ts
import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants';

export function validateRequest(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;
      next();
    } catch (error: any) {
      const errors = error.errors?.reduce(
        (acc: any, err: any) => ({
          ...acc,
          [err.path.join('.')]: err.message,
        }),
        {}
      ) || {};

      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: ERROR_MESSAGES.VALIDATION_ERROR,
        details: errors,
      });
    }
  };
}
```

- [ ] **Step 3: Create error handler middleware**

```typescript
// backend/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error:', err);

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
    });
    return;
  }

  res.status(HTTP_STATUS.INTERNAL_ERROR).json({
    success: false,
    error: ERROR_MESSAGES.INTERNAL_ERROR,
  });
}
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/middleware/
git commit -m "feat: add middleware for auth, validation, and error handling"
```

---

### Task 3.3: Create Authentication Service

**Files:**
- Create: `backend/src/services/AuthService.ts`
- Create: `tests/unit/services/AuthService.test.ts`

- [ ] **Step 1: Write failing test for registration**

```typescript
// backend/tests/unit/services/AuthService.test.ts
import { AuthService } from '../../../src/services/AuthService';
import { UserModel } from '../../../src/models/User';

jest.mock('../../../src/models/User');

describe('AuthService', () => {
  describe('register', () => {
    it('should create a new user with hashed password', async () => {
      const mockUser = { id: 1, email: 'test@example.com', password_hash: 'hashed', created_at: new Date(), updated_at: new Date() };
      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);
      (UserModel.create as jest.Mock).mockResolvedValue(mockUser);

      const result = await AuthService.register('test@example.com', 'password123');

      expect(result.id).toBe(1);
      expect(result.email).toBe('test@example.com');
      expect(UserModel.create).toHaveBeenCalled();
    });

    it('should throw error if user already exists', async () => {
      const existing = { id: 1, email: 'test@example.com', password_hash: 'hashed', created_at: new Date(), updated_at: new Date() };
      (UserModel.findByEmail as jest.Mock).mockResolvedValue(existing);

      await expect(AuthService.register('test@example.com', 'password123')).rejects.toThrow('User exists');
    });
  });

  describe('login', () => {
    it('should return user and token for valid credentials', async () => {
      const mockUser = { id: 1, email: 'test@example.com', password_hash: '$2b$10$hashed', created_at: new Date(), updated_at: new Date() };
      (UserModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);

      // Mock bcrypt
      jest.mock('bcrypt', () => ({
        compare: jest.fn().mockResolvedValue(true),
      }));

      const result = await AuthService.login('test@example.com', 'password123');

      expect(result.user.id).toBe(1);
      expect(result.token).toBeDefined();
    });

    it('should throw error for invalid credentials', async () => {
      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);

      await expect(AuthService.login('test@example.com', 'password123')).rejects.toThrow('Invalid credentials');
    });
  });
});
```

- [ ] **Step 2: Implement AuthService**

```typescript
// backend/src/services/AuthService.ts
import { UserModel } from '../models/User';
import { hashPassword, verifyPassword } from '../utils/hash';
import { generateToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants';

export class AuthService {
  static async register(email: string, password: string) {
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      throw new AppError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.USER_EXISTS);
    }

    const passwordHash = await hashPassword(password);
    const user = await UserModel.create(email, passwordHash);

    return {
      id: user.id,
      email: user.email,
    };
  }

  static async login(email: string, password: string) {
    const user = await UserModel.findByEmail(email);
    if (!user) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    const token = generateToken(user.id, user.email);

    return {
      user: {
        id: user.id,
        email: user.email,
      },
      token,
    };
  }
}
```

- [ ] **Step 3: Run tests**

```bash
cd /home/power/Projects/my_activity/backend
npm install
npm test -- tests/unit/services/AuthService.test.ts
```

Expected: Tests pass

- [ ] **Step 4: Commit**

```bash
git add backend/src/services/AuthService.ts backend/tests/
git commit -m "feat: add authentication service with tests"
```

---

### Task 3.4: Create Authentication Routes

**Files:**
- Create: `backend/src/routes/auth.ts`
- Create: `tests/integration/auth.test.ts`

- [ ] **Step 1: Write failing integration test**

```typescript
// backend/tests/integration/auth.test.ts
import request from 'supertest';
import express from 'express';
import authRoutes from '../../../src/routes/auth';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Auth Routes', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('newuser@example.com');
    });

    it('should reject duplicate email', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'dup@example.com',
          password: 'password123',
        });

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'dup@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user and return token', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'login@example.com',
          password: 'password123',
        });

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
    });

    it('should reject invalid password', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid@example.com',
          password: 'password123',
        });

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'invalid@example.com',
          password: 'wrongpassword',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
```

- [ ] **Step 2: Create auth routes**

```typescript
// backend/src/routes/auth.ts
import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';
import { validateRequest } from '../middleware/validation';
import { registerSchema, loginSchema } from '../utils/validators';
import { HTTP_STATUS } from '../config/constants';

const router = Router();

router.post(
  '/register',
  validateRequest(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const user = await AuthService.register(email, password);
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/login',
  validateRequest(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post('/logout', (req: Request, res: Response) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export default router;
```

- [ ] **Step 3: Run integration tests**

```bash
cd /home/power/Projects/my_activity/backend
npm test -- tests/integration/auth.test.ts
```

Expected: Tests pass

- [ ] **Step 4: Commit**

```bash
git add backend/src/routes/auth.ts backend/tests/integration/
git commit -m "feat: add authentication routes with integration tests"
```

---

## Chunk 4: Activity & Finance CRUD APIs

### Task 4.1: Create Activity Service & Routes

**Files:**
- Create: `backend/src/services/ActivityService.ts`
- Create: `backend/src/routes/activities.ts`
- Create: `tests/integration/activities.test.ts`

Implement CRUD operations for activities (Create, Read, Update, Delete) with:
- POST `/api/activities` - create new activity
- GET `/api/activities` - list user's activities (paginated, filterable)
- GET `/api/activities/:id` - get single activity
- PUT `/api/activities/:id` - update activity
- DELETE `/api/activities/:id` - delete activity
- GET `/api/activities/daily` - today's summary (duration breakdown by category)

**Testing approach**:
- Write integration tests for all endpoints
- Test auth required (return 401 without token)
- Test data isolation (users can't access each other's activities)
- Test validation (invalid duration, times, etc.)

### Task 4.2: Create Finance Service & Routes

**Files:**
- Create: `backend/src/services/FinanceService.ts`
- Create: `backend/src/routes/finances.ts`
- Create: `tests/integration/finances.test.ts`

Implement CRUD for finances:
- POST `/api/finances` - create expense/income
- GET `/api/finances` - list with filters (date range, type, category)
- GET `/api/finances/:id` - get single entry
- PUT `/api/finances/:id` - update
- DELETE `/api/finances/:id` - delete
- GET `/api/finances/summary` - daily/weekly/monthly totals

---

## Chunk 5: Projects & Code Activities

### Task 5.1: Create Project Service & Routes

**Files:**
- Create: `backend/src/services/ProjectService.ts`
- Create: `backend/src/routes/projects.ts`

Implement:
- POST `/api/projects` - create project
- GET `/api/projects` - list user's projects
- GET `/api/projects/:id` - get with stats (hours logged, expenses)
- PUT `/api/projects/:id` - update (name, status, tech stack)
- DELETE `/api/projects/:id` - soft delete (archive)

### Task 5.2: Create Code Activity Service & Routes

**Files:**
- Create: `backend/src/services/CodeActivityService.ts`
- Create: `backend/src/routes/code-activities.ts`

Implement:
- POST `/api/code-activities` - log coding session
- GET `/api/code-activities` - list by project or date
- PUT `/api/code-activities/:id` - update status, time
- DELETE `/api/code-activities/:id` - delete

---

## Chunk 6: Git Integration

### Task 6.1: Create Git Integration Service

**Files:**
- Create: `backend/src/services/GitIntegrationService.ts`
- Create: `backend/src/routes/git.ts`

Implement:
- **Manual Sync Endpoint**: POST `/api/git/sync` - triggers git poll for all user repos
- **Webhook Handler**: POST `/api/git/webhook` - receives GitHub push events
- **Commit Storage**: Parse commits and store in database
- **Deduplication**: Check if commit_hash exists before inserting
- **Error Handling**: Log failures, don't fail the webhook

Key logic:
```
webhook request → validate secret → extract commits →
for each commit: check if exists → if not, create → return 200
```

### Task 6.2: Create Git Polling Job

**Files:**
- Create: `backend/src/jobs/gitSyncJob.ts`

Implement cron job (runs every 30 minutes):
- Get all active repositories for user
- Run `git pull` and `git log` on each
- Parse new commits
- Store in database
- Update last_sync_at timestamp

---

## Chunk 7: Analytics & Dashboard

### Task 7.1: Create Analytics Service

**Files:**
- Create: `backend/src/services/AnalyticsService.ts`
- Create: `backend/src/routes/analytics.ts`

Implement query methods:
- `getDailySummary(userId, date)` - time by category + expenses + commit count
- `getProjectStats(userId)` - hours & expenses per project
- `getWeeklyTrends(userId)` - day-by-day breakdown
- `getFinancialSummary(userId)` - income vs expenses breakdown

These feed the dashboard frontend.

---

## Chunk 8: Express App & Server Setup

### Task 8.1: Create Express Application

**Files:**
- Create: `backend/src/app.ts`
- Create: `backend/src/server.ts`

Setup:
```typescript
// app.ts
- Import all routes
- Use middleware (CORS, helmet, rate limiting, auth, errorHandler)
- Register routes under /api prefix
- Export app

// server.ts
- Load environment
- Initialize database (run migrations if needed)
- Start scheduler (git sync job)
- Start Express server on PORT
- Handle graceful shutdown
```

### Task 8.2: Add Jest Configuration

**Files:**
- Create: `backend/jest.config.js`

Configuration for unit + integration tests with test database

---

## Chunk 9: Frontend Setup & UI

### Task 9.1: Initialize Frontend Project

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/.env.example`

### Task 9.2: Create Core Frontend Components

**Files:**
- Create: `frontend/src/components/Layout/Header.tsx` - nav bar, user menu
- Create: `frontend/src/components/Layout/Sidebar.tsx` - navigation
- Create: `frontend/src/components/Dashboard/DailyWidget.tsx` - today's stats
- Create: `frontend/src/pages/Login.tsx` - login form
- Create: `frontend/src/pages/Dashboard.tsx` - main dashboard
- Create: `frontend/src/api/client.ts` - API client wrapper
- Create: `frontend/src/hooks/useAuth.ts` - auth state hook

### Task 9.3: Create Activity & Finance Forms

**Files:**
- Create: `frontend/src/components/Activity/ActivityForm.tsx`
- Create: `frontend/src/components/Finance/FinanceForm.tsx`
- Create: `frontend/src/pages/Activities.tsx`
- Create: `frontend/src/pages/Finances.tsx`

---

## Chunk 10: Docker & Testing Verification

### Task 10.1: Create Frontend Dockerfile

**Files:**
- Create: `frontend/Dockerfile`

Multi-stage build:
- Stage 1: Build with Vite
- Stage 2: Serve with Nginx

### Task 10.2: End-to-End Test Suite

**Files:**
- Create: `tests/e2e/auth.e2e.ts` (Playwright)
- Create: `tests/e2e/activities.e2e.ts`

Test critical flows:
- Register → Login → Navigate to Dashboard
- Create Activity → View in Dashboard
- Create Expense → Check total

### Task 10.3: Final Verification

**Steps**:
1. Build all services: `docker-compose build`
2. Start all services: `docker-compose up`
3. Run migrations: `npm run migrate:latest`
4. Seed test data: `npm run seed`
5. Run full test suite: `npm test`
6. Check coverage: coverage report > 80%
7. Test manual flows through UI
8. Verify git webhook with test push
9. Check dashboard updates in real-time

---

## Execution Order & Dependencies

```
Phase 1 Dependencies:
├── Chunk 1 ✓ (Setup)
│   └── Chunk 2 (Database)
│       ├── Chunk 3 (Auth)
│       │   ├── Chunk 4 (Activities & Finances)
│       │   ├── Chunk 5 (Projects & Code Activities)
│       │   ├── Chunk 6 (Git Integration)
│       │   └── Chunk 7 (Analytics)
│       ├── Chunk 8 (Express App)
│       ├── Chunk 9 (Frontend)
│       └── Chunk 10 (Docker & Verification)
```

**Parallelizable**:
- Chunks 4, 5, 6 can be developed in parallel (all depend on Chunk 3)
- Chunks 8, 9 can be done in parallel (independent layers)
- Chunk 10 is final integration

---

## Testing Coverage Goals

**Backend (80%+ required)**:
- Unit tests: AuthService, validators
- Integration tests: All API endpoints
- Fixtures: Test database with seed data

**Frontend (60%+ for MVP)**:
- Component tests: Forms, buttons
- Hook tests: useAuth, useActivities
- E2E: Critical user flows

---

## Success Criteria for Phase 1

- [ ] User can register, login, logout
- [ ] Can log activities (create, read, update, delete)
- [ ] Can log finances with all fields
- [ ] Can create projects and code activities
- [ ] Git commits sync via webhook and polling
- [ ] Dashboard shows today's summary (time, expenses, commits)
- [ ] Data persists in PostgreSQL
- [ ] All tests pass with 80%+ coverage
- [ ] No console errors in browser/backend
- [ ] Git webhook triggers commit capture
- [ ] Docker compose brings up full stack

---

## Implementation Checklist

- [ ] Chunks 1-2: Project setup & database (1-2 hours)
- [ ] Chunk 3: Authentication (1 hour)
- [ ] Chunk 4: Activity CRUD (1 hour)
- [ ] Chunk 5: Finance CRUD (1 hour)
- [ ] Chunk 6: Projects & Code Activities (1 hour)
- [ ] Chunk 7: Git Integration (1.5 hours)
- [ ] Chunk 8: Analytics (1 hour)
- [ ] Chunk 9: Express setup (30 mins)
- [ ] Chunk 10: Frontend setup (2 hours)
- [ ] Chunk 11: UI components (3-4 hours)
- [ ] Chunk 12: Docker & testing (1.5 hours)

**Total estimated effort**: 15-18 hours of focused development

---

## Notes for Implementation

1. **TDD throughout**: Write tests first, implement after
2. **Commit frequently**: After each small task completes
3. **Test database**: Use separate test DB for integration tests
4. **Error handling**: Log errors, never silently fail
5. **Type safety**: Strict TypeScript, no `any` types
6. **Validation**: Zod schemas for all API inputs
7. **Data immutability**: All updates create new objects, never mutate
8. **Security**: Hash passwords, validate JWTs, check user_id on all queries
