/**
 * Database connection pool initialization using Knex
 */

import knex, { Knex } from 'knex';
import { getEnv } from './env';

let database: Knex | null = null;

/**
 * Initialize the database connection pool
 * Should be called once at application startup
 */
export async function initializeDatabase(): Promise<Knex> {
  if (database) {
    return database;
  }

  const env = getEnv();

  console.log(`Connecting to PostgreSQL at ${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}...`);

  database = knex({
    client: 'pg',
    connection: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      database: env.DB_NAME,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
    },
    pool: {
      min: 1,
      max: 3,
    },
    acquireConnectionTimeout: 10000,
    migrations: {
      directory: '../db/migrations',
      extension: 'ts',
    },
  });

  // Test the connection with timeout
  try {
    console.log('Testing database connection...');

    // Use Promise.race to enforce a timeout
    await Promise.race([
      database.raw('SELECT 1'),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Database connection test timeout after 15 seconds')), 15000)
      ),
    ]);

    console.log('✓ Database connection established successfully');
  } catch (error) {
    console.error('✗ Failed to connect to database:', error);
    await database?.destroy().catch(() => {});
    database = null;
    throw error;
  }

  return database;
}

/**
 * Get the existing database connection
 * Ensure initializeDatabase() has been called first
 */
export function getDatabase(): Knex {
  if (!database) {
    throw new Error(
      'Database not initialized. Call initializeDatabase() first.'
    );
  }
  return database;
}

/**
 * Close the database connection
 * Should be called when shutting down the application
 */
export async function closeDatabase(): Promise<void> {
  if (database) {
    await database.destroy();
    database = null;
  }
}
