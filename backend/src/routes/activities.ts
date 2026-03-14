/**
 * Activity routes
 * Handles CRUD operations for activities
 */

import { Router, Request, Response } from 'express';
import { ActivityService } from '../services/ActivityService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createActivitySchema,
  updateActivitySchema,
  activityIdParamSchema,
} from '../utils/validators';
import { ApiResponse, Activity } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/activities
 * Create a new activity
 * Body: Activity data (validated with createActivitySchema)
 * Response: 201 Created with created activity
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createActivitySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    // Prepare activity data with user_id
    const activityData = {
      ...req.body,
      user_id: userId,
      // Convert ISO strings to Date objects
      start_time: new Date(req.body.start_time),
      end_time: new Date(req.body.end_time),
    };

    // Create activity
    const activity = await ActivityService.create(userId, activityData);

    const response: ApiResponse<Activity> = {
      success: true,
      data: activity,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/activities
 * List activities for authenticated user with optional filters
 * Query params:
 *   - limit (default 50): Number of activities to return
 *   - offset (default 0): Number of activities to skip
 *   - category (optional): Filter by category
 *   - startDate (optional): Filter by date range start
 *   - endDate (optional): Filter by date range end
 * Response: 200 with activities array
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(
      parseInt(req.query.limit as string) || 50,
      100
    );
    const offset = parseInt(req.query.offset as string) || 0;
    const category = req.query.category as string | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    let activities: Activity[] = [];

    // Apply filters
    if (category && startDate && endDate) {
      // Category + date range filter
      activities = await ActivityService.getByCategoryAndDateRange(
        userId,
        category,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
    } else if (category) {
      // Category filter only
      activities = await ActivityService.getByCategory(
        userId,
        category,
        limit,
        offset
      );
    } else if (startDate && endDate) {
      // Date range filter only
      activities = await ActivityService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
    } else {
      // No filters
      activities = await ActivityService.getByUser(userId, limit, offset);
    }

    const response: ApiResponse<Activity[]> = {
      success: true,
      data: activities,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/activities/daily
 * Get daily summary of activities grouped by category
 * Query params:
 *   - date (optional, defaults to today): Date in ISO format
 * Response: 200 with daily summary {totalMinutes, byCategory}
 */
router.get(
  '/daily',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const dateParam = req.query.date as string | undefined;
    const date = dateParam ? new Date(dateParam) : new Date();

    const summary = await ActivityService.getDailySummary(userId, date);

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/activities/:id
 * Get a single activity by ID
 * Params: id (activity ID)
 * Response: 200 with activity or 404 if not found
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(activityIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const activity = await ActivityService.getById(userId, id);

    if (!activity) {
      throw AppErrors.notFound('Activity not found');
    }

    const response: ApiResponse<Activity> = {
      success: true,
      data: activity,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/activities/:id
 * Update an activity
 * Params: id (activity ID)
 * Body: Partial activity data (validated with updateActivitySchema)
 * Response: 200 with updated activity or 404 if not found
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(activityIdParamSchema, 'params'),
  validateRequest(updateActivitySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Prepare update data
    const updateData = {
      ...req.body,
      ...(req.body.start_time && {
        start_time: new Date(req.body.start_time),
      }),
      ...(req.body.end_time && {
        end_time: new Date(req.body.end_time),
      }),
    };

    const updated = await ActivityService.update(userId, id, updateData);

    if (!updated) {
      throw AppErrors.notFound('Activity not found');
    }

    const response: ApiResponse<Activity> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/activities/:id
 * Delete an activity
 * Params: id (activity ID)
 * Response: 204 No Content or 404 if not found
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(activityIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await ActivityService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Activity not found');
    }

    res.status(204).send();
  })
);

export default router;
