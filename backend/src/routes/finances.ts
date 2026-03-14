/**
 * Finance routes
 * Handles CRUD operations for finances (expenses and income)
 */

import { Router, Request, Response } from 'express';
import { FinanceService } from '../services/FinanceService';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import {
  createFinanceSchema,
  updateFinanceSchema,
  financeIdParamSchema,
} from '../utils/validators';
import { ApiResponse, Finance } from '../types/index';
import { AppErrors } from '../utils/AppError';

const router = Router();

/**
 * POST /api/finances
 * Create a new finance entry (expense or income)
 * Body: Finance data (validated with createFinanceSchema)
 * Response: 201 Created with created finance entry
 */
router.post(
  '/',
  requireAuth,
  validateRequest(createFinanceSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    // Prepare finance data with user_id
    const financeData = {
      ...req.body,
      user_id: userId,
      // Convert transaction_date to Date if string
      transaction_date: new Date(req.body.transaction_date),
    };

    // Create finance entry
    const finance = await FinanceService.create(userId, financeData);

    const response: ApiResponse<Finance> = {
      success: true,
      data: finance,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * GET /api/finances
 * List finances for authenticated user with optional filters
 * Query params:
 *   - limit (default 50): Number of finances to return
 *   - offset (default 0): Number of finances to skip
 *   - type (optional): Filter by expense or income
 *   - category (optional): Filter by category
 *   - startDate (optional): Filter by date range start
 *   - endDate (optional): Filter by date range end
 * Response: 200 with finances array
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    // Validate and parse query parameters
    const limitParam = req.query.limit as string | undefined;
    const offsetParam = req.query.offset as string | undefined;

    // Validate limit
    if (limitParam) {
      const parsedLimit = parseInt(limitParam);
      if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
        throw AppErrors.validationError('Limit must be a positive integer between 1 and 100');
      }
    }

    // Validate offset
    if (offsetParam) {
      const parsedOffset = parseInt(offsetParam);
      if (isNaN(parsedOffset) || parsedOffset < 0) {
        throw AppErrors.validationError('Offset must be a non-negative integer');
      }
    }

    // Validate date format if provided
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    if (startDate) {
      const parsedStart = new Date(startDate);
      if (isNaN(parsedStart.getTime())) {
        throw AppErrors.validationError('startDate must be a valid ISO date');
      }
    }

    if (endDate) {
      const parsedEnd = new Date(endDate);
      if (isNaN(parsedEnd.getTime())) {
        throw AppErrors.validationError('endDate must be a valid ISO date');
      }
    }

    const limit = Math.min(
      parseInt(limitParam || '50'),
      100
    );
    const offset = parseInt(offsetParam || '0');
    const type = req.query.type as 'expense' | 'income' | undefined;
    const category = req.query.category as string | undefined;

    let finances: Finance[] = [];

    // Apply filters with different combinations
    if (type && category && startDate && endDate) {
      // Type + category + date range
      finances = await FinanceService.getByTypeAndCategory(
        userId,
        type,
        category,
        limit,
        offset
      );
      // Filter by date range in memory (or add to service)
      finances = finances.filter(f => {
        const fDate = new Date(f.transaction_date);
        return fDate >= new Date(startDate) && fDate <= new Date(endDate);
      });
    } else if (type && category) {
      // Type + category
      finances = await FinanceService.getByTypeAndCategory(
        userId,
        type,
        category,
        limit,
        offset
      );
    } else if (category && startDate && endDate) {
      // Category + date range
      finances = await FinanceService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
      finances = finances.filter(f => f.category === category);
    } else if (type && startDate && endDate) {
      // Type + date range
      finances = await FinanceService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
      finances = finances.filter(f => f.type === type);
    } else if (type) {
      // Type filter only
      finances = await FinanceService.getByType(
        userId,
        type,
        limit,
        offset
      );
    } else if (category) {
      // Category filter only
      finances = await FinanceService.getByCategory(
        userId,
        category,
        limit,
        offset
      );
    } else if (startDate && endDate) {
      // Date range filter only
      finances = await FinanceService.getByDateRange(
        userId,
        new Date(startDate),
        new Date(endDate),
        limit,
        offset
      );
    } else {
      // No filters
      finances = await FinanceService.getByUser(userId, limit, offset);
    }

    const response: ApiResponse<Finance[]> = {
      success: true,
      data: finances,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/finances/summary/daily
 * Get daily summary of finances (income vs expense by category)
 * Query params:
 *   - date (optional, defaults to today): Date in ISO format
 * Response: 200 with daily summary {totalIncome, totalExpense, byCategory}
 */
router.get(
  '/summary/daily',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const dateParam = req.query.date as string | undefined;
    const date = dateParam ? new Date(dateParam) : new Date();

    const summary = await FinanceService.getDailySummary(userId, date);

    const response: ApiResponse<typeof summary> = {
      success: true,
      data: summary,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/finances/:id
 * Get a single finance entry by ID
 * Params: id (finance ID)
 * Response: 200 with finance or 404 if not found
 */
router.get(
  '/:id',
  requireAuth,
  validateRequest(financeIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const finance = await FinanceService.getById(userId, id);

    if (!finance) {
      throw AppErrors.notFound('Finance entry not found');
    }

    const response: ApiResponse<Finance> = {
      success: true,
      data: finance,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * PUT /api/finances/:id
 * Update a finance entry
 * Params: id (finance ID)
 * Body: Partial finance data (validated with updateFinanceSchema)
 * Response: 200 with updated finance or 404 if not found
 */
router.put(
  '/:id',
  requireAuth,
  validateRequest(financeIdParamSchema, 'params'),
  validateRequest(updateFinanceSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    // Prevent changing user_id
    if (req.body.user_id !== undefined) {
      throw AppErrors.forbidden('Cannot change user_id of a finance entry');
    }

    // Prepare update data
    const updateData = {
      ...req.body,
      ...(req.body.transaction_date && {
        transaction_date: new Date(req.body.transaction_date),
      }),
    };

    const updated = await FinanceService.update(userId, id, updateData);

    if (!updated) {
      throw AppErrors.notFound('Finance entry not found');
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
 * DELETE /api/finances/:id
 * Delete a finance entry
 * Params: id (finance ID)
 * Response: 204 No Content or 404 if not found
 */
router.delete(
  '/:id',
  requireAuth,
  validateRequest(financeIdParamSchema, 'params'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const id = parseInt(req.params.id);

    const deleted = await FinanceService.delete(userId, id);

    if (!deleted) {
      throw AppErrors.notFound('Finance entry not found');
    }

    res.status(204).send();
  })
);

export default router;
