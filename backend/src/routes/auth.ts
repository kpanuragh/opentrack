/**
 * Authentication routes
 * Handles user registration, login, logout, and token verification
 */

import { Router, Request, Response } from 'express';
import { AuthService } from '../services/AuthService';
import { validateRequest } from '../middleware/validation';
import { registerSchema, loginSchema } from '../utils/validators';
import { authMiddleware, requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiResponse, User } from '../types/index';

const router = Router();

/**
 * POST /api/auth/register
 * Register a new user
 * Body: {email: string, password: string}
 * Response: 201 Created with user data
 */
router.post(
  '/register',
  validateRequest(registerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const user = await AuthService.register(email, password);

    const response: ApiResponse<typeof user> = {
      success: true,
      data: user,
      error: null,
    };

    res.status(201).json(response);
  })
);

/**
 * POST /api/auth/login
 * Authenticate user and get JWT token
 * Body: {email: string, password: string}
 * Response: 200 OK with user data and token
 */
router.post(
  '/login',
  validateRequest(loginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const result = await AuthService.login(email, password);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * POST /api/auth/logout
 * Logout user (client-side token deletion)
 * Response: 200 OK
 */
router.post(
  '/logout',
  asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.logout();

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
      error: null,
    };

    res.status(200).json(response);
  })
);

/**
 * GET /api/auth/me
 * Get current authenticated user info
 * Headers: Authorization: Bearer <token>
 * Response: 200 OK with user data
 */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const userData = {
      id: req.userId,
      email: req.userEmail,
    };

    const response: ApiResponse<typeof userData> = {
      success: true,
      data: userData,
      error: null,
    };

    res.status(200).json(response);
  })
);

export default router;
