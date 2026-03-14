/**
 * Routes for commit analysis endpoints
 * POST /api/analysis/commits - Analyze unanalyzed commits
 * GET /api/analysis/commits/statistics - Get analysis statistics
 */

import { Router, Request, Response } from 'express';
import { CommitAnalysisService } from '../services/CommitAnalysisService';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiResponse } from '../types/index';

const router = Router();

/**
 * POST /api/analysis/commits
 * Analyze unanalyzed commits for the authenticated user
 * Body: { limit?: number }
 * Response: { analyzed: number }
 */
router.post(
  '/commits',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { limit } = req.body;

    const analyzed = await CommitAnalysisService.analyzeUserCommits(userId, limit || 100);

    const response: ApiResponse<{ analyzed: number }> = {
      success: true,
      data: { analyzed },
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/analysis/commits/statistics
 * Get commit analysis statistics for the authenticated user
 * Query params: startDate?, endDate? (ISO date strings)
 * Response: { byType: Record<string, number>, byTag: Record<string, number>, totalAnalyzed: number }
 */
router.get(
  '/commits/statistics',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { startDate, endDate } = req.query as Record<string, string>;

    const stats = await CommitAnalysisService.getAnalysisStats(
      userId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
