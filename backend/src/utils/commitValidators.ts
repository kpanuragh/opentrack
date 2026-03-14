/**
 * Validation schemas for commit operations
 */

import { z } from 'zod';

// Base commit schema
const commitBaseSchema = z.object({
  user_id: z.number().positive(),
  repository_id: z.number().positive().describe('Repository ID'),
  commit_hash: z.string().min(7).max(255).describe('Git commit hash'),
  branch: z.string().min(1).max(255).describe('Git branch name'),
  message: z.string().max(5000).nullable().optional().describe('Commit message'),
  author_name: z.string().max(255).nullable().optional().describe('Commit author name'),
  author_email: z.string().email().max(255).nullable().optional().describe('Commit author email'),
  files_changed: z.number().nonnegative().default(0).describe('Number of files changed'),
  additions: z.number().nonnegative().default(0).describe('Lines added'),
  deletions: z.number().nonnegative().default(0).describe('Lines deleted'),
  timestamp: z.coerce.date().describe('Commit timestamp'),
  project_id: z.number().positive().nullable().optional().describe('Linked project ID'),
  linked_code_activity_id: z.number().positive().nullable().optional().describe('Linked activity ID'),
});

// Query filters schema
export const queryCommitsSchema = z.object({
  project_id: z.string().regex(/^\d+$/).transform(Number).optional(),
  repository_id: z.string().regex(/^\d+$/).transform(Number).optional(),
  activity_id: z.string().regex(/^\d+$/).transform(Number).optional(),
  branch: z.string().max(255).optional(),
  author_email: z.string().email().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
  offset: z.string().regex(/^\d+$/).transform(Number).optional(),
});

// Commit ID parameter
export const commitIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).describe('Commit ID'),
});

// Sync response schema (for internal use)
export const commitSyncResponseSchema = z.object({
  repository_id: z.number(),
  synced_at: z.date(),
  new_commits_count: z.number(),
  commits_linked_to_project: z.number(),
  commits_linked_to_activities: z.number(),
  errors: z.array(z.string()),
});

export type QueryCommitsInput = z.infer<typeof queryCommitsSchema>;
export type CommitIdParam = z.infer<typeof commitIdParamSchema>;
export type CommitSyncResponse = z.infer<typeof commitSyncResponseSchema>;
