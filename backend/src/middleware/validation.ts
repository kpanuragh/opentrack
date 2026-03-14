/**
 * Zod request validation middleware
 * Validates request body, params, or query against a schema
 */

import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { ApiResponse } from '../types/index';
import { AppErrors } from '../utils/AppError';

export type ValidationSource = 'body' | 'params' | 'query';

/**
 * Middleware factory for request validation
 * @param schema - Zod schema to validate against
 * @param source - Which part of request to validate (default: 'body')
 * @returns Express middleware function
 *
 * @example
 * // Validate request body
 * router.post('/register', validateRequest(registerSchema), handler);
 *
 * // Validate request params
 * router.get('/:id', validateRequest(userIdSchema, 'params'), handler);
 *
 * // Validate query parameters
 * router.get('/', validateRequest(paginationSchema, 'query'), handler);
 */
export function validateRequest(
  schema: ZodSchema,
  source: ValidationSource = 'body'
) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const dataToValidate = req[source];
      const result = schema.safeParse(dataToValidate);

      if (!result.success) {
        // Format validation errors
        const errors = result.error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        const response: ApiResponse<null> = {
          success: false,
          data: null,
          error: `Validation failed: ${errors.map((e) => e.message).join(', ')}`,
        };

        return res.status(400).json(response);
      }

      // Store validated data back in the request
      req[source] = result.data;
      next();
    } catch (error) {
      throw AppErrors.validationError('Validation middleware error');
    }
  };
}
