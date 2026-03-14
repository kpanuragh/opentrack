/**
 * Integration tests for authentication routes
 * TDD: Tests written first (RED phase)
 */

import request from 'supertest';
import { Express } from 'express';
import { UserModel } from '../../src/models/User';
import { createApp } from '../../src/app';
import { verifyPassword } from '../../src/utils/hash';

// Mock UserModel for integration tests
jest.mock('../../src/models/User');
jest.mock('../../src/utils/hash');

let app: Express;

describe('Auth Routes Integration Tests', () => {
  beforeAll(() => {
    // Create app instance for testing
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user with 201 status', async () => {
      const newUser = {
        email: 'newuser@example.com',
        password: 'password123',
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);
      (UserModel.create as jest.Mock).mockResolvedValue({
        id: 1,
        email: newUser.email,
        password_hash: 'hashed',
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(newUser);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('email');
      expect(response.body.data.email).toBe(newUser.email);
      expect(response.body.data).not.toHaveProperty('password_hash');
    });

    it('should return 409 if user already exists', async () => {
      const existingUser = {
        email: 'existing@example.com',
        password: 'password123',
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email: existingUser.email,
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(existingUser);

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('already exists');
    });

    it('should return 400 for invalid email', async () => {
      const invalidData = {
        email: 'not-an-email',
        password: 'password123',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should return 400 for password shorter than 6 characters', async () => {
      const invalidData = {
        email: 'test@example.com',
        password: 'short',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for missing email', async () => {
      const invalidData = {
        password: 'password123',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for missing password', async () => {
      const invalidData = {
        email: 'test@example.com',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user and return token with 200 status', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email: credentials.email,
        password_hash: 'hashed_password',
      });
      (verifyPassword as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data.user.email).toBe(credentials.email);
      expect(response.body.data.user).not.toHaveProperty('password_hash');
    });

    it('should return 401 for non-existent user', async () => {
      const credentials = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should return 401 for incorrect password', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email: credentials.email,
        password_hash: 'different_hash',
      });
      (verifyPassword as jest.Mock).mockResolvedValue(false);

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for invalid email format', async () => {
      const invalidData = {
        email: 'not-an-email',
        password: 'password123',
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for missing email', async () => {
      const invalidData = {
        password: 'password123',
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for missing password', async () => {
      const invalidData = {
        email: 'test@example.com',
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout user with 200 status', async () => {
      const response = await request(app).post('/api/auth/logout');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Protected routes', () => {
    it('should return 401 when accessing protected route without token', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should return 401 for invalid token format', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'InvalidFormat token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should return 401 for malformed token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
