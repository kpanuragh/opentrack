// @ts-ignore
import dotenv from 'dotenv';

dotenv.config();

export interface ServerConfig {
  port: number;
  env: string;
  logLevel: string;
}

export interface BackendConfig {
  url: string;
  apiToken: string;
}

export interface APIClientConfig {
  baseURL: string;
  token: string;
  timeout: number;
}

export interface Config {
  server: ServerConfig;
  backend: BackendConfig;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const backendUrl = env.BACKEND_URL;
  const backendApiToken = env.BACKEND_API_TOKEN;
  const nodeEnv = env.NODE_ENV || 'development';
  const logLevel = env.LOG_LEVEL || 'info';

  if (!backendUrl) {
    throw new Error('BACKEND_URL environment variable is required');
  }

  if (!backendApiToken) {
    throw new Error('BACKEND_API_TOKEN environment variable is required');
  }

  return {
    server: {
      port: parseInt(env.PORT || '3001', 10),
      env: nodeEnv,
      logLevel,
    },
    backend: {
      url: backendUrl,
      apiToken: backendApiToken,
    },
  };
}

const config = loadConfig();

export default config;
