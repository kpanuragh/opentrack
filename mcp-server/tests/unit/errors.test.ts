import {
  MCPError,
  ValidationError,
  AuthenticationError,
  NotFoundError,
  ConflictError,
  InternalError,
  formatError,
} from '../../src/utils/errors';

describe('Error Classes', () => {
  describe('MCPError', () => {
    it('should create MCPError with code and statusCode', () => {
      const error = new MCPError('TEST_ERROR', 'Test message', 400);

      expect(error.code).toBe('TEST_ERROR');
      expect(error.message).toBe('Test message');
      expect(error.statusCode).toBe(400);
      expect(error.name).toBe('MCPError');
      expect(error instanceof Error).toBe(true);
    });

    it('should use default statusCode of 500', () => {
      const error = new MCPError('TEST_ERROR', 'Test message');

      expect(error.statusCode).toBe(500);
    });
  });

  describe('ValidationError', () => {
    it('should create ValidationError with correct code and statusCode', () => {
      const error = new ValidationError('Invalid input');

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.name).toBe('ValidationError');
    });
  });

  describe('AuthenticationError', () => {
    it('should create AuthenticationError with correct code and statusCode', () => {
      const error = new AuthenticationError('Invalid token');

      expect(error.code).toBe('AUTHENTICATION_ERROR');
      expect(error.message).toBe('Invalid token');
      expect(error.statusCode).toBe(401);
      expect(error.name).toBe('AuthenticationError');
    });

    it('should use default message if not provided', () => {
      const error = new AuthenticationError();

      expect(error.message).toBe('Authentication failed');
    });
  });

  describe('NotFoundError', () => {
    it('should create NotFoundError with correct code and statusCode', () => {
      const error = new NotFoundError('User not found');

      expect(error.code).toBe('NOT_FOUND');
      expect(error.message).toBe('User not found');
      expect(error.statusCode).toBe(404);
      expect(error.name).toBe('NotFoundError');
    });

    it('should use default message if not provided', () => {
      const error = new NotFoundError();

      expect(error.message).toBe('Resource not found');
    });
  });

  describe('ConflictError', () => {
    it('should create ConflictError with correct code and statusCode', () => {
      const error = new ConflictError('Resource already exists');

      expect(error.code).toBe('CONFLICT');
      expect(error.message).toBe('Resource already exists');
      expect(error.statusCode).toBe(409);
      expect(error.name).toBe('ConflictError');
    });

    it('should use default message if not provided', () => {
      const error = new ConflictError();

      expect(error.message).toBe('Conflict');
    });
  });

  describe('InternalError', () => {
    it('should create InternalError with correct code and statusCode', () => {
      const error = new InternalError('Database connection failed');

      expect(error.code).toBe('INTERNAL_ERROR');
      expect(error.message).toBe('Database connection failed');
      expect(error.statusCode).toBe(500);
      expect(error.name).toBe('InternalError');
    });

    it('should use default message if not provided', () => {
      const error = new InternalError();

      expect(error.message).toBe('Internal server error');
    });
  });
});

describe('formatError', () => {
  it('should format MCPError correctly', () => {
    const error = new ValidationError('Invalid input');
    const formatted = formatError(error);

    expect(formatted).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid input',
    });
  });

  it('should format generic Error correctly', () => {
    const error = new Error('Something went wrong');
    const formatted = formatError(error);

    expect(formatted).toEqual({
      code: 'UNKNOWN_ERROR',
      message: 'Something went wrong',
    });
  });

  it('should format non-Error objects correctly', () => {
    const formatted = formatError('string error');

    expect(formatted).toEqual({
      code: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred',
    });
  });

  it('should format null/undefined correctly', () => {
    const formatted = formatError(null);

    expect(formatted).toEqual({
      code: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred',
    });
  });
});
