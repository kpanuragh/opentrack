/**
 * Code Activity routes
 * Handles CRUD operations for code activities with commit linking
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { CodeActivityService } from '../services/CodeActivityService';
import { CodeActivityModel } from '../models/CodeActivity';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createCodeActivitySchema,
  updateCodeActivitySchema,
  codeActivityIdParamSchema,
} from '../utils/validators';
import { ApiResponse, CodeActivity } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/code-activities
 * Create a new code activity
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createCodeActivitySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    // Prepare activity data
    const activityData = {
      ...req.body,
      user_id: userId,
      start_time: req.body.start_time ? new Date(req.body.start_time) : null,
      end_time: req.body.end_time ? new Date(req.body.end_time) : null,
    };

    // Create activity
    const activity = await CodeActivityModel.create(activityData);

    const response: ApiResponse<CodeActivity> = {
      success: true,
      data: activity,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/code-activities/:id
 * Get activity with linked commits and stats
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(codeActivityIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Use new method that includes commits
    const activity = await CodeActivityService.getActivityWithCommits(userId, id);

    if (!activity) {
      throw AppErrors.notFound('Code activity not found');
    }

    const response: ApiResponse<any> = {
      success: true,
      data: activity,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/code-activities/:id
 * Update a code activity
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(codeActivityIdParamSchema, 'params'),
  validateRequest(updateCodeActivitySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Verify user owns this activity
    const existing = await CodeActivityModel.findByUserAndId(userId, id);
    if (!existing) {
      throw AppErrors.notFound('Code activity not found');
    }

    // Prepare update data
    const updateData = {
      ...req.body,
      ...(req.body.start_time && { start_time: new Date(req.body.start_time) }),
      ...(req.body.end_time && { end_time: new Date(req.body.end_time) }),
    };

    const updated = await CodeActivityModel.update(id, updateData);

    if (!updated) {
      throw AppErrors.notFound('Code activity not found');
    }

    const response: ApiResponse<CodeActivity> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/code-activities/:id
 * Delete a code activity
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(codeActivityIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Verify user owns this activity
    const existing = await CodeActivityModel.findByUserAndId(userId, id);
    if (!existing) {
      throw AppErrors.notFound('Code activity not found');
    }

    const deleted = await CodeActivityModel.delete(id);

    if (!deleted) {
      throw AppErrors.notFound('Code activity not found');
    }

    res.status(204).send();
  })
);

/**
 * POST /api/code-activities/:id/link-commits
 * Link or unlink commits to/from activity
 */
router.post(
  '/:id/link-commits',
  requireAuth,
  validateRequest(codeActivityIdParamSchema, 'params'),
  validateRequest(
    z.object({
      commit_ids: z.array(z.number().positive()),
      unlink: z.boolean().default(false),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);
    const { commit_ids, unlink } = req.body;

    let result;
    if (unlink) {
      result = await CodeActivityService.unlinkCommits(userId, id, commit_ids);
    } else {
      result = await CodeActivityService.linkCommits(userId, id, commit_ids);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
