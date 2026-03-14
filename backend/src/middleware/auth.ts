/**
 * JWT authentication middleware
 * Verifies Bearer tokens in Authorization header
 * Extends Express Request to include userId and userEmail
 */

import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { ApiResponse, AuthPayload } from '../types/index';
import { AppErrors } from '../utils/AppError';

// Extend Express Request type to include auth data
declare global {
  namespace Express {
    interface Request {
      userId?: number;
      userEmail?: string;
      authPayload?: AuthPayload;
    }
  }
}

/**
 * Authentication middleware
 * Checks for "Authorization: Bearer <token>" header
 * Verifies JWT and sets req.userId, req.userEmail, and req.authPayload
 *
 * @example
 * // Use on protected routes
 * router.get('/profile', authMiddleware, handler);
 *
 * // Optional auth (middleware continues even without token)
 * router.get('/public', authMiddleware(true), handler);
 */
export function authMiddleware(optional: boolean = false) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      // Check if auth header exists
      if (!authHeader) {
        if (optional) {
          return next();
        }
        const response: ApiResponse<null> = {
          success: false,
          data: null,
          error: 'Missing authorization header',
        };
        return res.status(401).json(response);
      }

      // Check for Bearer format
      const parts = authHeader.split(' ');
      if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
        if (optional) {
          return next();
        }
        const response: ApiResponse<null> = {
          success: false,
          data: null,
          error: 'Invalid authorization header format',
        };
        return res.status(401).json(response);
      }

      const token = parts[1];

      // Verify token
      const payload = verifyToken(token);
      if (!payload) {
        if (optional) {
          return next();
        }
        const response: ApiResponse<null> = {
          success: false,
          data: null,
          error: 'Invalid or expired token',
        };
        return res.status(401).json(response);
      }

      // Attach decoded payload to request
      req.userId = payload.userId;
      req.userEmail = payload.email;
      req.authPayload = payload;

      next();
    } catch (error) {
      if (optional) {
        return next();
      }
      throw AppErrors.unauthorized('Authentication failed');
    }
  };
}

/**
 * Middleware to ensure user is authenticated
 * Use this for required authentication
 * @example
 * router.get('/profile', requireAuth, handler);
 */
export const requireAuth = authMiddleware(false);

/**
 * Middleware for optional authentication
 * Continues even if user is not authenticated
 * @example
 * router.get('/public-info', optionalAuth, handler);
 */
export const optionalAuth = authMiddleware(true);
