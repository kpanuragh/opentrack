/**
 * Zod validation schemas for all request validation
 * Used by validation middleware to validate request bodies, params, and queries
 */

import { z } from 'zod';

// ============================================================================
// AUTH SCHEMAS
// ============================================================================

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// ============================================================================
// ACTIVITY SCHEMAS
// ============================================================================

export const createActivitySchema = z.object({
  name: z.string().min(1, 'Activity name is required'),
  category: z.string().min(1, 'Category is required'),
  description: z.string().nullable().optional(),
  start_time: z.string().datetime('Invalid start_time format'),
  end_time: z.string().datetime('Invalid end_time format'),
  energy_level: z.number().min(1).max(10).nullable().optional(),
  mood: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  tools_used: z.string().nullable().optional(),
  breaks_count: z.number().int().min(0).optional().default(0),
  tags: z.array(z.string()).optional().default([]),
  notes: z.string().nullable().optional(),
});

export const updateActivitySchema = createActivitySchema.partial();

export const activityIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid activity ID'),
});

// ============================================================================
// FINANCE SCHEMAS
// ============================================================================

export const createFinanceSchema = z.object({
  amount: z.coerce.number().positive('Amount must be a positive number'),
  type: z.enum(['expense', 'income'], {
    errorMap: () => ({ message: "Type must be 'expense' or 'income'" }),
  }),
  category: z.string().min(1, 'Category is required'),
  description: z.string().nullable().optional(),
  vendor_or_client: z.string().nullable().optional(),
  payment_method: z.string().nullable().optional(),
  is_recurring: z.boolean().optional().default(false),
  recurring_frequency: z.string().nullable().optional(),
  project_id: z.number().int().positive().nullable().optional(),
  tax_category: z.string().nullable().optional(),
  receipt_url: z.string().url('Invalid receipt URL').nullable().optional(),
  transaction_date: z.string().datetime('Invalid transaction_date format'),
  tags: z.array(z.string()).optional().default([]),
  notes: z.string().nullable().optional(),
});

export const updateFinanceSchema = createFinanceSchema.partial().passthrough();

export const financeIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid finance ID'),
});

// ============================================================================
// PROJECT SCHEMAS
// ============================================================================

const projectBaseSchema = z.object({
  name: z.string().min(1, 'Name required').max(255, 'Name too long'),
  description: z.string().max(2000, 'Description too long').optional(),
  status: z.enum(['active', 'archived', 'on-hold']).default('active'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
  github_repos: z.array(z.string().min(1).max(255)).default([]),
  is_billable: z.boolean().default(false),
  billing_rate: z.number().min(1, 'Billing rate must be > 0').optional(),
  project_budget: z.number().min(1, 'Budget must be > 0').optional(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Invalid currency code').default('USD'),
});

export const createProjectSchema = projectBaseSchema.refine(
  data => {
    // If is_billable, billing_rate and project_budget are required
    if (data.is_billable) {
      return data.billing_rate && data.project_budget;
    }
    return true;
  },
  {
    message: 'billing_rate and project_budget required for billable projects',
    path: ['billing_rate'],
  }
).refine(
  data => {
    // end_date must be >= start_date
    if (data.end_date && data.start_date) {
      return new Date(data.end_date) >= new Date(data.start_date);
    }
    return true;
  },
  {
    message: 'End date must be >= start date',
    path: ['end_date'],
  }
);

export const updateProjectSchema = projectBaseSchema.partial();

export const projectIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'Invalid ID'),
});

export const projectExpenseSchema = z.object({
  amount: z.coerce.number().positive('Amount must be a positive number'),
  type: z.enum(['expense', 'income'], {
    errorMap: () => ({ message: "Type must be 'expense' or 'income'" }),
  }),
  category: z.string().min(1, 'Category is required'),
  description: z.string().nullable().optional(),
  vendor_or_client: z.string().nullable().optional(),
  payment_method: z.string().nullable().optional(),
  is_recurring: z.boolean().optional().default(false),
  recurring_frequency: z.string().nullable().optional(),
  tax_category: z.string().nullable().optional(),
  receipt_url: z.string().url('Invalid receipt URL').nullable().optional(),
  transaction_date: z.string().datetime('Invalid transaction_date format'),
  tags: z.array(z.string()).optional().default([]),
  notes: z.string().nullable().optional(),
});

// ============================================================================
// CODE ACTIVITY SCHEMAS
// ============================================================================

export const createCodeActivitySchema = z.object({
  project_id: z.number().int().positive('Invalid project ID'),
  activity_type: z.enum(['coding', 'r&d', 'research', 'refactor', 'review', 'other'], {
    errorMap: () => ({
      message: "Activity type must be one of: coding, r&d, research, refactor, review, other",
    }),
  }),
  description: z.string().nullable().optional(),
  duration_minutes: z.number().int().positive().nullable().optional(),
  start_time: z.string().datetime('Invalid start_time format').nullable().optional(),
  end_time: z.string().datetime('Invalid end_time format').nullable().optional(),
  status: z
    .enum(['in-progress', 'completed', 'paused'], {
      errorMap: () => ({
        message: "Status must be 'in-progress', 'completed', or 'paused'",
      }),
    })
    .optional()
    .default('in-progress'),
  priority: z.string().nullable().optional(),
  effort_level: z.number().min(1).max(10).nullable().optional(),
  complexity: z.number().min(1).max(10).nullable().optional(),
  tags: z.array(z.string()).optional().default([]),
  notes: z.string().nullable().optional(),
});

export const updateCodeActivitySchema = createCodeActivitySchema.partial();

export const codeActivityIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid code activity ID'),
});

// ============================================================================
// PAGINATION SCHEMAS
// ============================================================================

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

// ============================================================================
// EXPORT SCHEMAS
// ============================================================================

export const exportRequestSchema = z.object({
  format: z.enum(['csv', 'pdf']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  includeDetails: z.boolean().default(false),
});

export const projectInvoiceSchema = z.object({
  format: z.enum(['csv', 'pdf']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

// ============================================================================
// Type exports for convenience
// ============================================================================

export type RegisterPayload = z.infer<typeof registerSchema>;
export type LoginPayload = z.infer<typeof loginSchema>;
export type CreateActivityPayload = z.infer<typeof createActivitySchema>;
export type UpdateActivityPayload = z.infer<typeof updateActivitySchema>;
export type CreateFinancePayload = z.infer<typeof createFinanceSchema>;
export type UpdateFinancePayload = z.infer<typeof updateFinanceSchema>;
export type CreateProjectPayload = z.infer<typeof createProjectSchema>;
export type UpdateProjectPayload = z.infer<typeof updateProjectSchema>;
export type CreateCodeActivityPayload = z.infer<typeof createCodeActivitySchema>;
export type UpdateCodeActivityPayload = z.infer<typeof updateCodeActivitySchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type ExportRequest = z.infer<typeof exportRequestSchema>;
export type ProjectInvoice = z.infer<typeof projectInvoiceSchema>;
