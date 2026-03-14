/**
 * Unit tests for validation middleware
 */

import { Request, Response, NextFunction } from 'express';
import { validateRequest } from '../../../src/middleware/validation';
import { z } from 'zod';

describe('Validation Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      body: {},
      params: {},
      query: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  describe('validateRequest with body validation', () => {
    const schema = z.object({
      email: z.string().email(),
      name: z.string().min(1),
    });

    it('should call next for valid data', () => {
      req.body = { email: 'test@example.com', name: 'John' };
      const middleware = validateRequest(schema, 'body');

      middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid email', () => {
      req.body = { email: 'invalid-email', name: 'John' };
      const middleware = validateRequest(schema, 'body');

      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 400 for missing required field', () => {
      req.body = { email: 'test@example.com' };
      const middleware = validateRequest(schema, 'body');

      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    });

    it('should include error message in response', () => {
      req.body = { email: 'invalid' };
      const middleware = validateRequest(schema, 'body');

      middleware(req as Request, res as Response, next);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.stringContaining('Validation failed'),
        })
      );
    });

    it('should update request with validated data', () => {
      req.body = { email: 'test@example.com', name: 'John', extra: 'field' };
      const middleware = validateRequest(schema, 'body');

      middleware(req as Request, res as Response, next);

      expect(req.body).toEqual({
        email: 'test@example.com',
        name: 'John',
      });
      expect(next).toHaveBeenCalled();
    });
  });

  describe('validateRequest with params validation', () => {
    const schema = z.object({
      id: z.coerce.number().int().positive(),
    });

    it('should validate params', () => {
      req.params = { id: '123' };
      const middleware = validateRequest(schema, 'params');

      middleware(req as Request, res as Response, next);

      expect(req.params.id).toBe(123);
      expect(next).toHaveBeenCalled();
    });

    it('should return 400 for invalid params', () => {
      req.params = { id: 'invalid' };
      const middleware = validateRequest(schema, 'params');

      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('validateRequest with query validation', () => {
    const schema = z.object({
      page: z.coerce.number().int().positive().optional().default(1),
      limit: z.coerce.number().int().positive().optional().default(20),
    });

    it('should validate query parameters', () => {
      req.query = { page: '2', limit: '50' };
      const middleware = validateRequest(schema, 'query');

      middleware(req as Request, res as Response, next);

      expect(req.query.page).toBe(2);
      expect(req.query.limit).toBe(50);
      expect(next).toHaveBeenCalled();
    });

    it('should apply defaults for missing query params', () => {
      req.query = {};
      const middleware = validateRequest(schema, 'query');

      middleware(req as Request, res as Response, next);

      expect(req.query.page).toBe(1);
      expect(req.query.limit).toBe(20);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle schema with multiple validation errors', () => {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(6),
        age: z.number().int().positive(),
      });

      req.body = {
        email: 'invalid',
        password: 'short',
        age: -1,
      };

      const middleware = validateRequest(schema, 'body');
      middleware(req as Request, res as Response, next);

      const callArgs = (res.json as jest.Mock).mock.calls[0][0];
      expect(callArgs.error).toContain('Validation failed');
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });
});
