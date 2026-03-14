/**
 * Global error handler middleware
 * Catches all errors and returns proper HTTP responses
 * Must be registered last in middleware chain
 */

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { ApiResponse } from '../types/index';

/**
 * Global error handler
 * Should be registered as the last middleware
 *
 * @example
 * // In app setup:
 * app.use(errorHandler);
 */
export function errorHandler(
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  let statusCode = 500;
  let message = 'Internal server error';

  // Handle AppError instances
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Error) {
    message = error.message;
    // Could add logic to handle specific Error types here
  }

  // Log error for debugging (only in development/test)
  if (process.env.NODE_ENV !== 'production') {
    console.error('Error:', {
      statusCode,
      message,
      stack: error instanceof Error ? error.stack : undefined,
    });
  }

  // Send response
  const response: ApiResponse<null> = {
    success: false,
    data: null,
    error: message,
  };

  res.status(statusCode).json(response);
}

/**
 * Async error wrapper for express route handlers
 * Wraps async functions to catch errors and pass to error handler
 *
 * @example
 * router.get('/user/:id', asyncHandler(async (req, res) => {
 *   const user = await User.findById(req.params.id);
 *   res.json(user);
 * }));
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
