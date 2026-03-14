/**
 * Server entry point
 * Initializes database and starts Express server
 */

import { app } from './app';
import { initializeDatabase, closeDatabase } from './config/database';
import { getEnv } from './config/env';

/**
 * Start the server
 */
async function startServer() {
  try {
    // Load and validate environment variables
    const env = getEnv();

    // Initialize database connection
    console.log('Initializing database connection...');
    await initializeDatabase();

    // Start Express server
    const PORT = env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await closeDatabase();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  await closeDatabase();
  process.exit(0);
});

// Start the server
startServer();
