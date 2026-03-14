/**
 * Validation schemas for repository operations
 */

import { z } from 'zod';

// Base repository schema with all fields
const repositoryBaseSchema = z.object({
  user_id: z.number().positive('user_id must be positive'),
  repo_name: z.string().min(1).max(255).describe('Repository name'),
  description: z.string().max(2000).nullable().optional().describe('Repository description'),
  local_path: z.string().max(500).nullable().optional().describe('Local file path to repository'),
  remote_url: z.string().url().max(500).nullable().optional().describe('Remote git URL'),
  project_id: z.number().positive().nullable().optional().describe('Associated project ID'),
  provider: z.enum(['github', 'gitlab', 'bitbucket', 'local']).optional().describe('Git provider'),
  is_active: z.boolean().default(true),
});

// Create repository schema (requires at least local_path or remote_url)
const createRepoBase = repositoryBaseSchema.omit({ user_id: true }).refine(
  (data) => data.local_path || data.remote_url,
  {
    message: 'At least one of local_path or remote_url is required',
    path: ['root'],
  }
);

export const createRepositorySchema = createRepoBase;

// Update repository schema (all fields optional)
export const updateRepositorySchema = repositoryBaseSchema.omit({ user_id: true }).partial();

// Repository ID parameter validation
export const repositoryIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).describe('Repository ID'),
});

// Discovery request schema
export const discoverRepositoriesSchema = z.object({
  scan_path: z.string().max(500).optional().describe('Directory to scan for git repos'),
});

// Integration connection schema
export const connectIntegrationSchema = z.object({
  provider: z.enum(['github', 'gitlab', 'bitbucket']).describe('Git provider'),
  auth_code: z.string().min(1).describe('OAuth authorization code'),
});

export type CreateRepositoryInput = z.infer<typeof createRepositorySchema>;
export type UpdateRepositoryInput = z.infer<typeof updateRepositorySchema>;
export type DiscoverRepositoriesInput = z.infer<typeof discoverRepositoriesSchema>;
export type ConnectIntegrationInput = z.infer<typeof connectIntegrationSchema>;
