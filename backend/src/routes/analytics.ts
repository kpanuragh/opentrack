/**
 * Analytics routes
 * Handles analytics endpoints for contribution graphs, heatmaps, and work sessions
 */

import { Router, Request, Response } from 'express';
import { AnalyticsService } from '../services/AnalyticsService';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiResponse } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * GET /api/analytics/contribution/heatmap
 * Get contribution heatmap for a time range
 * Query params:
 *   - range: 'week' | 'month' | 'year' (default: 'month')
 * Response: Array of daily contribution entries with intensity scores
 */
router.get(
  '/contribution/heatmap',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const range = (req.query.range as string) || 'month';

    // Validate range parameter
    if (!['week', 'month', 'year'].includes(range)) {
      throw AppErrors.validationError(
        "Range must be one of: 'week', 'month', 'year'"
      );
    }

    const heatmap = await AnalyticsService.getContributionHeatmap(
      userId,
      range as 'week' | 'month' | 'year'
    );

    const response: ApiResponse<typeof heatmap> = {
      success: true,
      data: heatmap,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analytics/contribution/by-day
 * Get contributions aggregated by day of week
 * Response: Object with day names as keys and commit counts as values
 */
router.get(
  '/contribution/by-day',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const data = await AnalyticsService.getContributionByDay(userId);

    const response: ApiResponse<typeof data> = {
      success: true,
      data,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analytics/contribution/by-hour
 * Get contributions aggregated by hour of day
 * Response: Object with hour strings (00-23) as keys and commit counts as values
 */
router.get(
  '/contribution/by-hour',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const data = await AnalyticsService.getContributionByHour(userId);

    const response: ApiResponse<typeof data> = {
      success: true,
      data,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analytics/sessions/auto-detect
 * Auto-detect work sessions from commits
 * Query params:
 *   - timeGap: Time gap threshold in minutes (default: 30)
 * Response: Array of detected work sessions
 */
router.get(
  '/sessions/auto-detect',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    let timeGap = 30;

    if (req.query.timeGap) {
      const parsed = parseInt(req.query.timeGap as string);
      if (isNaN(parsed) || parsed < 1) {
        throw AppErrors.validationError(
          'timeGap must be a positive integer (minutes)'
        );
      }
      timeGap = parsed;
    }

    const sessions = await AnalyticsService.detectWorkSessions(userId, timeGap);

    const response: ApiResponse<typeof sessions> = {
      success: true,
      data: sessions,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
