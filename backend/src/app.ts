/**
 * Express application setup
 * Configures middleware, routes, and error handling
 */

import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth';
import activityRoutes from './routes/activities';
import codeActivityRoutes from './routes/codeActivities';
import financeRoutes from './routes/finances';
import projectRoutes from './routes/projects';
import repositoryRoutes from './routes/repositories';
import commitRoutes from './routes/commits';
import analysisRoutes from './routes/analysis';
import analyticsRoutes from './routes/analytics';
import exportRoutes from './routes/exports';
import { errorHandler } from './middleware/errorHandler';
import { getEnv } from './config/env';

/**
 * Create and configure Express application
 */
export function createApp(): Express {
  const app = express();
  const env = getEnv();

  // ============================================================================
  // SECURITY MIDDLEWARE
  // ============================================================================

  // Helmet helps secure Express apps by setting various HTTP headers
  app.use(helmet());

  // CORS configuration - allow requests from frontend
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    })
  );

  // ============================================================================
  // RATE LIMITING (disabled in test environment)
  // ============================================================================

  if (env.NODE_ENV !== 'test' && env.NODE_ENV !== 'development') {
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again later.',
    });

    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // Stricter limit for auth endpoints
      message: 'Too many authentication attempts, please try again later.',
    });

    // Apply rate limiting
    app.use(limiter);
    app.use('/api/auth/', authLimiter);
  }

  // ============================================================================
  // BODY PARSING MIDDLEWARE
  // ============================================================================

  // Parse JSON bodies with size limit
  app.use(express.json({ limit: '10mb' }));

  // Parse URL-encoded bodies
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // ============================================================================
  // ROUTES
  // ============================================================================

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Auth routes
  app.use('/api/auth', authRoutes);

  // Activity routes
  app.use('/api/activities', activityRoutes);

  // Code Activity routes
  app.use('/api/code-activities', codeActivityRoutes);

  // Finance routes
  app.use('/api/finances', financeRoutes);

  // Project routes
  app.use('/api/projects', projectRoutes);

  // Repository routes
  app.use('/api/repositories', repositoryRoutes);

  // Commit routes
  app.use('/api', commitRoutes);

  // Analysis routes
  app.use('/api/analysis', analysisRoutes);

  // Analytics routes
  app.use('/api/analytics', analyticsRoutes);

  // Export routes
  app.use('/api/exports', exportRoutes);

  // ============================================================================
  // 404 HANDLER
  // ============================================================================

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      data: null,
      error: 'Route not found',
    });
  });

  // ============================================================================
  // ERROR HANDLER (Must be last)
  // ============================================================================

  app.use(errorHandler);

  return app;
}

// Create and export the app instance
export const app = createApp();
