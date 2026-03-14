/**
 * Unit tests for auth middleware
 */

import { Request, Response, NextFunction } from 'express';
import { authMiddleware, requireAuth, optionalAuth } from '../../../src/middleware/auth';
import { verifyToken } from '../../../src/utils/jwt';
import { generateToken } from '../../../src/utils/jwt';

jest.mock('../../../src/utils/jwt');

describe('Auth Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      headers: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  describe('authMiddleware(false) - required auth', () => {
    const middleware = authMiddleware(false);

    it('should return 401 when authorization header is missing', () => {
      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 for invalid header format', () => {
      req.headers = { authorization: 'InvalidFormat token' };
      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 for invalid token', () => {
      req.headers = { authorization: 'Bearer invalid.token.here' };
      (verifyToken as jest.Mock).mockReturnValue(null);

      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('should attach userId and userEmail to request for valid token', () => {
      const payload = { userId: 123, email: 'test@example.com' };
      req.headers = { authorization: 'Bearer valid.token.here' };
      (verifyToken as jest.Mock).mockReturnValue(payload);

      middleware(req as Request, res as Response, next);

      expect(req.userId).toBe(123);
      expect(req.userEmail).toBe('test@example.com');
      expect(req.authPayload).toEqual(payload);
      expect(next).toHaveBeenCalled();
    });

    it('should handle Bearer token case-insensitively', () => {
      const payload = { userId: 123, email: 'test@example.com' };
      req.headers = { authorization: 'bearer valid.token.here' };
      (verifyToken as jest.Mock).mockReturnValue(payload);

      middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
    });

    it('should reject token with extra parts', () => {
      req.headers = { authorization: 'Bearer token extra' };
      middleware(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('authMiddleware(true) - optional auth', () => {
    const middleware = authMiddleware(true);

    it('should call next when authorization header is missing', () => {
      middleware(req as Request, res as Response, next);
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should call next for invalid token', () => {
      req.headers = { authorization: 'Bearer invalid.token' };
      (verifyToken as jest.Mock).mockReturnValue(null);

      middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should attach auth data to request for valid token', () => {
      const payload = { userId: 123, email: 'test@example.com' };
      req.headers = { authorization: 'Bearer valid.token.here' };
      (verifyToken as jest.Mock).mockReturnValue(payload);

      middleware(req as Request, res as Response, next);

      expect(req.userId).toBe(123);
      expect(req.userEmail).toBe('test@example.com');
      expect(next).toHaveBeenCalled();
    });
  });

  describe('requireAuth convenience export', () => {
    it('should be a middleware function', () => {
      expect(typeof requireAuth).toBe('function');
    });
  });

  describe('optionalAuth convenience export', () => {
    it('should be a middleware function', () => {
      expect(typeof optionalAuth).toBe('function');
    });
  });
});
