/**
 * Unit tests for AuthService
 * TDD: Tests written first (RED phase)
 */

import { AuthService } from '../../../src/services/AuthService';
import { UserModel } from '../../../src/models/User';
import { hashPassword, verifyPassword } from '../../../src/utils/hash';
import { generateToken } from '../../../src/utils/jwt';

// Mock dependencies
jest.mock('../../../src/models/User');
jest.mock('../../../src/utils/hash');
jest.mock('../../../src/utils/jwt');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should create a new user with hashed password', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const hashedPassword = 'hashed_password';

      (hashPassword as jest.Mock).mockResolvedValue(hashedPassword);
      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);
      (UserModel.create as jest.Mock).mockResolvedValue({
        id: 1,
        email,
        password_hash: hashedPassword,
      });

      const result = await AuthService.register(email, password);

      expect(hashPassword).toHaveBeenCalledWith(password);
      expect(UserModel.findByEmail).toHaveBeenCalledWith(email);
      expect(UserModel.create).toHaveBeenCalledWith({
        email,
        password_hash: hashedPassword,
      });
      expect(result).toEqual({
        id: 1,
        email,
      });
    });

    it('should throw error if user already exists', async () => {
      const email = 'existing@example.com';
      const password = 'password123';

      (UserModel.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email,
      });

      await expect(AuthService.register(email, password)).rejects.toThrow(
        'User with this email already exists'
      );

      expect(hashPassword).not.toHaveBeenCalled();
      expect(UserModel.create).not.toHaveBeenCalled();
    });

    it('should throw error if password hashing fails', async () => {
      const email = 'test@example.com';
      const password = 'password123';

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);
      (hashPassword as jest.Mock).mockRejectedValue(
        new Error('Hashing failed')
      );

      await expect(AuthService.register(email, password)).rejects.toThrow(
        'Hashing failed'
      );

      expect(UserModel.create).not.toHaveBeenCalled();
    });

    it('should not expose password hash in response', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const hashedPassword = 'hashed_password';

      (hashPassword as jest.Mock).mockResolvedValue(hashedPassword);
      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);
      (UserModel.create as jest.Mock).mockResolvedValue({
        id: 1,
        email,
        password_hash: hashedPassword,
      });

      const result = await AuthService.register(email, password);

      expect(result).not.toHaveProperty('password_hash');
      expect(result).toEqual({
        id: 1,
        email,
      });
    });
  });

  describe('login', () => {
    it('should return user and token for valid credentials', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const hashedPassword = 'hashed_password';
      const token = 'jwt.token.here';
      const user = {
        id: 1,
        email,
        password_hash: hashedPassword,
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(user);
      (verifyPassword as jest.Mock).mockResolvedValue(true);
      (generateToken as jest.Mock).mockReturnValue(token);

      const result = await AuthService.login(email, password);

      expect(UserModel.findByEmail).toHaveBeenCalledWith(email);
      expect(verifyPassword).toHaveBeenCalledWith(password, hashedPassword);
      expect(generateToken).toHaveBeenCalledWith(user.id, user.email);
      expect(result).toEqual({
        user: {
          id: 1,
          email,
        },
        token,
      });
    });

    it('should throw error if user not found', async () => {
      const email = 'nonexistent@example.com';
      const password = 'password123';

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(undefined);

      await expect(AuthService.login(email, password)).rejects.toThrow(
        'Invalid email or password'
      );

      expect(verifyPassword).not.toHaveBeenCalled();
      expect(generateToken).not.toHaveBeenCalled();
    });

    it('should throw error if password is incorrect', async () => {
      const email = 'test@example.com';
      const password = 'wrongpassword';
      const hashedPassword = 'hashed_password';
      const user = {
        id: 1,
        email,
        password_hash: hashedPassword,
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(user);
      (verifyPassword as jest.Mock).mockResolvedValue(false);

      await expect(AuthService.login(email, password)).rejects.toThrow(
        'Invalid email or password'
      );

      expect(generateToken).not.toHaveBeenCalled();
    });

    it('should not expose password hash in response', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const hashedPassword = 'hashed_password';
      const token = 'jwt.token.here';
      const user = {
        id: 1,
        email,
        password_hash: hashedPassword,
      };

      (UserModel.findByEmail as jest.Mock).mockResolvedValue(user);
      (verifyPassword as jest.Mock).mockResolvedValue(true);
      (generateToken as jest.Mock).mockReturnValue(token);

      const result = await AuthService.login(email, password);

      expect(result.user).not.toHaveProperty('password_hash');
    });
  });

  describe('logout', () => {
    it('should return success status', async () => {
      const result = await AuthService.logout();
      expect(result).toEqual({
        success: true,
      });
    });
  });
});
