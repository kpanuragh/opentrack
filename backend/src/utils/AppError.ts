/**
 * Custom AppError class for consistent error handling
 * Includes HTTP status code and error messages
 */

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    // Maintain proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Common error factory functions for consistency
 */
export const AppErrors = {
  unauthorized: (message: string = 'Unauthorized') =>
    new AppError(message, 401),

  forbidden: (message: string = 'Forbidden') => new AppError(message, 403),

  notFound: (message: string = 'Not found') => new AppError(message, 404),

  conflict: (message: string = 'Conflict') => new AppError(message, 409),

  badRequest: (message: string = 'Bad request') =>
    new AppError(message, 400),

  validationError: (message: string = 'Validation error') =>
    new AppError(message, 400),

  internalServer: (message: string = 'Internal server error') =>
    new AppError(message, 500),

  unprocessableEntity: (message: string = 'Unprocessable entity') =>
    new AppError(message, 422),
};
