import { loadConfig } from '../../src/config';

describe('Config', () => {
  it('should load config from environment variables', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
      BACKEND_API_TOKEN: 'test-token',
      NODE_ENV: 'test',
      LOG_LEVEL: 'debug',
    };

    const config = loadConfig(env);

    expect(config.backend.url).toBe('http://localhost:3000');
    expect(config.backend.apiToken).toBe('test-token');
    expect(config.server.env).toBe('test');
    expect(config.server.logLevel).toBe('debug');
  });

  it('should throw error if BACKEND_URL is missing', () => {
    const env = {
      BACKEND_API_TOKEN: 'test-token',
    };

    expect(() => loadConfig(env)).toThrow('BACKEND_URL environment variable is required');
  });

  it('should throw error if BACKEND_API_TOKEN is missing', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
    };

    expect(() => loadConfig(env)).toThrow('BACKEND_API_TOKEN environment variable is required');
  });

  it('should have valid server config structure', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
      BACKEND_API_TOKEN: 'test-token',
      PORT: '3001',
    };

    const config = loadConfig(env);

    expect(config.server).toHaveProperty('port');
    expect(config.server).toHaveProperty('env');
    expect(config.server).toHaveProperty('logLevel');
    expect(typeof config.server.port).toBe('number');
  });

  it('should use default PORT if not provided', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
      BACKEND_API_TOKEN: 'test-token',
    };

    const config = loadConfig(env);

    expect(config.server.port).toBe(3001);
  });

  it('should use default LOG_LEVEL if not provided', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
      BACKEND_API_TOKEN: 'test-token',
    };

    const config = loadConfig(env);

    expect(config.server.logLevel).toBe('info');
  });

  it('should use default NODE_ENV if not provided', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
      BACKEND_API_TOKEN: 'test-token',
    };

    const config = loadConfig(env);

    expect(config.server.env).toBe('development');
  });

  it('should parse PORT as number', () => {
    const env = {
      BACKEND_URL: 'http://localhost:3000',
      BACKEND_API_TOKEN: 'test-token',
      PORT: '5000',
    };

    const config = loadConfig(env);

    expect(config.server.port).toBe(5000);
    expect(typeof config.server.port).toBe('number');
  });
});
