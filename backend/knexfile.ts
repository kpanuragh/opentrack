import type { Knex } from 'knex';
import * as dotenv from 'dotenv';

dotenv.config();

const config: Record<string, Knex.Config> = {
  development: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'activity_db',
      user: process.env.DB_USER || 'activity_user',
      password: process.env.DB_PASSWORD || 'activity_password',
    },
    migrations: {
      directory: './db/migrations',
      extension: 'ts',
    },
    seeds: {
      directory: './db/seeds',
      extension: 'ts',
    },
  },
  test: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'activity_db',
      user: process.env.DB_USER || 'activity_user',
      password: process.env.DB_PASSWORD || 'activity_password',
    },
    migrations: {
      directory: './db/migrations',
      extension: 'ts',
    },
  },
};

export default config;
