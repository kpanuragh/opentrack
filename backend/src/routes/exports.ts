import { Router, Request, Response } from 'express';
import { ExportService } from '../services/ExportService';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * GET /api/exports/projects/:id/csv
 * Export project finances as CSV
 */
router.get(
  '/projects/:id/csv',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportProjectFinances(
      userId,
      projectId,
      'csv',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="project-${projectId}-finances.csv"`
    );
    res.send(buffer);
  })
);

/**
 * GET /api/exports/projects/:id/pdf
 * Export project finances as PDF invoice
 */
router.get(
  '/projects/:id/pdf',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportProjectFinances(
      userId,
      projectId,
      'pdf',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="project-${projectId}-invoice.pdf"`
    );
    res.send(buffer);
  })
);

/**
 * GET /api/exports/repositories/:id/commits/csv
 * Export commit history as CSV
 */
router.get(
  '/repositories/:id/commits/csv',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportCommitHistory(
      userId,
      repositoryId,
      'csv',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="commits-${repositoryId}.csv"`
    );
    res.send(buffer);
  })
);

/**
 * GET /api/exports/repositories/:id/commits/pdf
 * Export commit history as PDF
 */
router.get(
  '/repositories/:id/commits/pdf',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const repositoryId = parseInt(req.params.id);
    const { startDate, endDate } = req.query as Record<string, string>;

    const buffer = await ExportService.exportCommitHistory(
      userId,
      repositoryId,
      'pdf',
      startDate,
      endDate
    );

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="commits-${repositoryId}.txt"`
    );
    res.send(buffer);
  })
);

export default router;
