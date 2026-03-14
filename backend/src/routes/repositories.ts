/**
 * Repository routes
 * Handles CRUD operations for repositories
 */

import { Router, Request, Response } from 'express';
import { RepositoryService } from '../services/RepositoryService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createRepositorySchema,
  updateRepositorySchema,
  repositoryIdParamSchema,
  discoverRepositoriesSchema,
  connectIntegrationSchema,
} from '../utils/repositoryValidators';
import { ApiResponse, Repository } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/repositories
 * Create a new repository
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createRepositorySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    const repoData = {
      ...req.body,
      user_id: userId,
    };

    const repository = await RepositoryService.create(userId, repoData);

    const response: ApiResponse<Repository> = {
      success: true,
      data: repository,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/repositories
 * List repositories with optional filters
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;
    const is_active = req.query.is_active
      ? req.query.is_active === 'true'
      : undefined;
    const provider = req.query.provider as string | undefined;
    const project_id = req.query.project_id
      ? parseInt(req.query.project_id as string)
      : undefined;

    const repositories = await RepositoryService.getByUser(
      userId,
      { is_active, provider, project_id },
      limit,
      offset
    );

    const response: ApiResponse<Repository[]> = {
      success: true,
      data: repositories,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/repositories/integrations
 * Get available integrations
 */
router.get(
  '/integrations',
  requireAuth,
  asyncHandler(async (_req: Request, res: Response) => {
    const integrations = RepositoryService.getAvailableIntegrations();

    const response: ApiResponse<any[]> = {
      success: true,
      data: integrations,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/repositories/:id
 * Get single repository
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const repository = await RepositoryService.getById(userId, id);

    if (!repository) {
      throw AppErrors.notFound('Repository not found');
    }

    const response: ApiResponse<Repository> = {
      success: true,
      data: repository,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/repositories/:id
 * Update repository
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  validateRequest(updateRepositorySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const updated = await RepositoryService.update(userId, id, req.body);

    if (!updated) {
      throw AppErrors.notFound('Repository not found');
    }

    const response: ApiResponse<Repository> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/repositories/:id
 * Delete repository (soft delete)
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await RepositoryService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Repository not found');
    }

    res.status(204).send();
  })
);

/**
 * POST /api/repositories/discover
 * Discover local git repositories
 */
router.post(
  '/discover',
  requireAuth,
  validateRequest(discoverRepositoriesSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const scanPath = req.body.scan_path || process.env.HOME;

    const discovered = await RepositoryService.discoverLocal(scanPath);

    const response: ApiResponse<any[]> = {
      success: true,
      data: discovered,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/repositories/:id/sync
 * Manually sync repository
 */
router.post(
  '/:id/sync',
  requireAuth,
  validateRequest(repositoryIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const repo = await RepositoryService.getById(userId, id);
    if (!repo) {
      throw AppErrors.notFound('Repository not found');
    }

    const syncSummary = await RepositoryService.getSyncSummary(userId, id);

    const response: ApiResponse<any> = {
      success: true,
      data: syncSummary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/repositories/integrations/connect
 * Connect to a git provider
 */
router.post(
  '/integrations/connect',
  requireAuth,
  validateRequest(connectIntegrationSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { provider, auth_code } = req.body;

    const result = await RepositoryService.connectIntegration(userId, provider, auth_code);

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
