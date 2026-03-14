/**
 * Project routes
 * Handles CRUD operations for projects
 */

import { Router, Request, Response } from 'express';
import { ProjectService } from '../services/ProjectService';
import { FinanceService } from '../services/FinanceService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdParamSchema,
  projectExpenseSchema,
  updateFinanceSchema,
} from '../utils/validators';
import { ApiResponse, Project, Finance } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/projects
 * Create a new project
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createProjectSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    const projectData = {
      ...req.body,
      user_id: userId,
      start_date: new Date(req.body.start_date),
      ...(req.body.end_date && { end_date: new Date(req.body.end_date) }),
    };

    const project = await ProjectService.create(userId, projectData);

    const response: ApiResponse<Project> = {
      success: true,
      data: project,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/projects
 * List projects with optional filters
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;
    const status = req.query.status as string | undefined;
    const is_billable = req.query.is_billable
      ? req.query.is_billable === 'true'
      : undefined;

    const projects = await ProjectService.getByUser(
      userId,
      status,
      is_billable,
      limit,
      offset
    );

    const response: ApiResponse<Project[]> = {
      success: true,
      data: projects,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id
 * Get single project
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const project = await ProjectService.getById(userId, id);

    if (!project) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<Project> = {
      success: true,
      data: project,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/projects/:id
 * Update project
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(updateProjectSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const updateData = {
      ...req.body,
      ...(req.body.start_date && { start_date: new Date(req.body.start_date) }),
      ...(req.body.end_date && { end_date: new Date(req.body.end_date) }),
    };

    const updated = await ProjectService.update(userId, id, updateData);

    if (!updated) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<Project> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/projects/:id
 * Delete project (soft delete)
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await ProjectService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Project not found');
    }

    res.status(204).send();
  })
);

/**
 * GET /api/projects/:id/summary
 * Get project summary (hours, commits, earnings)
 */
router.get(
  '/:id/summary',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const summary = await ProjectService.getSummary(userId, id);

    if (!summary) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/timeline
 * Get project timeline (activities + commits)
 */
router.get(
  '/:id/timeline',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const timeline = await ProjectService.getTimeline(userId, id);

    if (!timeline) {
      throw AppErrors.notFound('Project not found');
    }

    const response: ApiResponse<typeof timeline> = {
      success: true,
      data: timeline,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/billing
 * Get billing summary (freelance only)
 */
router.get(
  '/:id/billing',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const billing = await ProjectService.getBillingData(userId, id);

    if (!billing) {
      throw AppErrors.notFound('Billing data not available for this project');
    }

    const response: ApiResponse<typeof billing> = {
      success: true,
      data: billing,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/projects/:id/expenses
 * Create expense linked to project
 */
router.post(
  '/:id/expenses',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(projectExpenseSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);

    const financeData = {
      ...req.body,
      user_id: userId,
      project_id: projectId,
      transaction_date: new Date(req.body.transaction_date),
    };

    const expense = await FinanceService.createProjectExpense(
      userId,
      projectId,
      financeData
    );

    const response: ApiResponse<Finance> = {
      success: true,
      data: expense,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/projects/:id/expenses
 * List project expenses with optional filters
 */
router.get(
  '/:id/expenses',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const expenses = await FinanceService.getProjectExpenses(
      userId,
      projectId,
      limit,
      offset
    );

    const response: ApiResponse<Finance[]> = {
      success: true,
      data: expenses,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/projects/:id/summary/financial
 * Get project financial summary (budget vs expenses)
 */
router.get(
  '/:id/summary/financial',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const projectId = parseInt(req.params.id);

    const summary = await FinanceService.getProjectFinancialSummary(
      userId,
      projectId
    );

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/projects/:id/expenses/:expenseId
 * Update project expense
 */
router.put(
  '/:id/expenses/:expenseId',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(updateFinanceSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const expenseId = parseInt(req.params.expenseId);

    const updated = await FinanceService.update(userId, expenseId, req.body);

    if (!updated) {
      throw AppErrors.notFound('Expense not found');
    }

    const response: ApiResponse<Finance> = {
      success: true,
      data: updated,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * DELETE /api/projects/:id/expenses/:expenseId
 * Delete project expense
 */
router.delete(
  '/:id/expenses/:expenseId',
  requireAuth,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const expenseId = parseInt(req.params.expenseId);

    const deleted = await FinanceService.delete(userId, expenseId);

    if (!deleted) {
      throw AppErrors.notFound('Expense not found');
    }

    res.status(204).send();
  })
);

export default router;
