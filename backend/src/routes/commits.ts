/**
 * Commit routes
 * Handles commit queries and sync operations
 */

import { Router, Request, Response } from 'express';
import { CommitService } from '../services/CommitService';
import { RepositoryModel } from '../models/Repository';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  queryCommitsSchema,
  commitIdParamSchema,
} from '../utils/commitValidators';
import { ApiResponse, Commit } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * GET /api/commits
 * List commits with filters
 */
router.get(
  '/commits',
  requireAuth,
  validateRequest(queryCommitsSchema, 'query'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const filters = {
      project_id: req.query.project_id ? parseInt(req.query.project_id as string) : undefined,
      repository_id: req.query.repository_id ? parseInt(req.query.repository_id as string) : undefined,
      activity_id: req.query.activity_id ? parseInt(req.query.activity_id as string) : undefined,
      branch: req.query.branch as string | undefined,
      author_email: req.query.author_email as string | undefined,
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
    };

    const commits = await CommitService.getCommits(userId, filters, limit, offset);

    const response: ApiResponse<Commit[]> = {
      success: true,
      data: commits,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/commits/:id
 * Get single commit
 */
router.get(
  '/commits/:id',
  requireAuth,
  validateRequest(commitIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const commit = await CommitService.getById(userId, id);

    if (!commit) {
      throw AppErrors.notFound('Commit not found');
    }

    const response: ApiResponse<Commit> = {
      success: true,
      data: commit,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/repositories/:repository_id/commits
 * Get commits for repository
 */
router.get(
  '/repositories/:repository_id/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.repository_id);
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    // Verify user owns repository
    const repo = await RepositoryModel.findByUserAndId(userId, repositoryId);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    const commits = await CommitService.getByRepository(userId, repositoryId, limit, offset);

    const response: ApiResponse<Commit[]> = {
      success: true,
      data: commits,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/repositories/:repository_id/sync
 * Sync commits for repository
 */
router.post(
  '/repositories/:repository_id/sync',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.repository_id);

    // Verify user owns repository
    const repo = await RepositoryModel.findByUserAndId(userId, repositoryId);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    const result = await CommitService.syncRepository(userId, repositoryId);

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:project_id/commits
 * Get commits for project
 */
router.get(
  '/projects/:project_id/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.project_id);
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const commits = await CommitService.getByProject(userId, projectId, limit, offset);

    const response: ApiResponse<Commit[]> = {
      success: true,
      data: commits,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/activities/:activity_id/commits
 * Get commits linked to activity
 */
router.get(
  '/activities/:activity_id/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const activityId = parseInt(req.params.activity_id);

    const result = await CommitService.getByActivityWithStats(userId, activityId);

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analytics/commits
 * Get commit analytics dashboard
 */
router.get(
  '/analytics/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const filters = {
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      project_id: req.query.project_id ? parseInt(req.query.project_id as string) : undefined,
      granularity: (req.query.granularity as 'daily' | 'weekly' | 'monthly') || 'daily',
    };

    const analytics = await CommitService.getAnalytics(userId, filters);

    const response: ApiResponse<any> = {
      success: true,
      data: analytics,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
