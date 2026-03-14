/**
 * Unit tests for AppError utility
 */

import { AppError, AppErrors } from '../../../src/utils/AppError';

describe('AppError', () => {
  describe('AppError constructor', () => {
    it('should create an AppError with default status code', () => {
      const error = new AppError('Test error');

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
    });

    it('should create an AppError with custom status code', () => {
      const error = new AppError('Not found', 404);

      expect(error.message).toBe('Not found');
      expect(error.statusCode).toBe(404);
      expect(error.isOperational).toBe(true);
    });

    it('should maintain proper stack trace', () => {
      const error = new AppError('Test error');

      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('AppError.test.ts');
    });
  });

  describe('AppErrors factory functions', () => {
    it('should create unauthorized error with 401 status', () => {
      const error = AppErrors.unauthorized('Access denied');

      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Access denied');
      expect(error.statusCode).toBe(401);
    });

    it('should create unauthorized error with default message', () => {
      const error = AppErrors.unauthorized();

      expect(error.message).toBe('Unauthorized');
      expect(error.statusCode).toBe(401);
    });

    it('should create forbidden error with 403 status', () => {
      const error = AppErrors.forbidden('No permission');

      expect(error.message).toBe('No permission');
      expect(error.statusCode).toBe(403);
    });

    it('should create forbidden error with default message', () => {
      const error = AppErrors.forbidden();

      expect(error.message).toBe('Forbidden');
      expect(error.statusCode).toBe(403);
    });

    it('should create notFound error with 404 status', () => {
      const error = AppErrors.notFound('Resource not found');

      expect(error.message).toBe('Resource not found');
      expect(error.statusCode).toBe(404);
    });

    it('should create notFound error with default message', () => {
      const error = AppErrors.notFound();

      expect(error.message).toBe('Not found');
      expect(error.statusCode).toBe(404);
    });

    it('should create conflict error with 409 status', () => {
      const error = AppErrors.conflict('Resource already exists');

      expect(error.message).toBe('Resource already exists');
      expect(error.statusCode).toBe(409);
    });

    it('should create conflict error with default message', () => {
      const error = AppErrors.conflict();

      expect(error.message).toBe('Conflict');
      expect(error.statusCode).toBe(409);
    });

    it('should create badRequest error with 400 status', () => {
      const error = AppErrors.badRequest('Invalid input');

      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
    });

    it('should create badRequest error with default message', () => {
      const error = AppErrors.badRequest();

      expect(error.message).toBe('Bad request');
      expect(error.statusCode).toBe(400);
    });

    it('should create validationError with 400 status', () => {
      const error = AppErrors.validationError('Field is required');

      expect(error.message).toBe('Field is required');
      expect(error.statusCode).toBe(400);
    });

    it('should create validationError with default message', () => {
      const error = AppErrors.validationError();

      expect(error.message).toBe('Validation error');
      expect(error.statusCode).toBe(400);
    });

    it('should create internalServer error with 500 status', () => {
      const error = AppErrors.internalServer('Something went wrong');

      expect(error.message).toBe('Something went wrong');
      expect(error.statusCode).toBe(500);
    });

    it('should create internalServer error with default message', () => {
      const error = AppErrors.internalServer();

      expect(error.message).toBe('Internal server error');
      expect(error.statusCode).toBe(500);
    });

    it('should create unprocessableEntity error with 422 status', () => {
      const error = AppErrors.unprocessableEntity('Cannot process');

      expect(error.message).toBe('Cannot process');
      expect(error.statusCode).toBe(422);
    });

    it('should create unprocessableEntity error with default message', () => {
      const error = AppErrors.unprocessableEntity();

      expect(error.message).toBe('Unprocessable entity');
      expect(error.statusCode).toBe(422);
    });
  });
});
