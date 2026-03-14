/**
 * Authentication service
 * Business logic for user registration, login, and logout
 */

import { UserModel } from '../models/User';
import { hashPassword, verifyPassword } from '../utils/hash';
import { generateToken } from '../utils/jwt';
import { AppErrors } from '../utils/AppError';

export interface RegisterResponse {
  id: number;
  email: string;
}

export interface LoginResponse {
  user: RegisterResponse;
  token: string;
}

export interface LogoutResponse {
  success: boolean;
}

/**
 * AuthService - Handles all authentication business logic
 */
export class AuthService {
  /**
   * Register a new user
   * @param email - User email (must be unique)
   * @param password - User password (will be hashed)
   * @returns Registered user data (without password hash)
   * @throws AppError if user already exists or registration fails
   */
  static async register(
    email: string,
    password: string
  ): Promise<RegisterResponse> {
    // Check if user already exists
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      throw AppErrors.conflict('User with this email already exists');
    }

    // Hash the password
    const passwordHash = await hashPassword(password);

    // Create user in database
    const user = await UserModel.create({
      email,
      password_hash: passwordHash,
    });

    // Return user data without password hash
    return {
      id: user.id,
      email: user.email,
    };
  }

  /**
   * Login a user
   * @param email - User email
   * @param password - User password (plain text)
   * @returns User data and JWT token
   * @throws AppError if credentials are invalid
   */
  static async login(email: string, password: string): Promise<LoginResponse> {
    // Find user by email
    const user = await UserModel.findByEmail(email);
    if (!user) {
      throw AppErrors.unauthorized('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password_hash);
    if (!isPasswordValid) {
      throw AppErrors.unauthorized('Invalid email or password');
    }

    // Generate JWT token
    const token = generateToken(user.id, user.email);

    // Return user data (without password hash) and token
    return {
      user: {
        id: user.id,
        email: user.email,
      },
      token,
    };
  }

  /**
   * Logout a user
   * In the current implementation, logout is handled client-side by deleting token
   * Phase 2 will implement token blacklist/revocation
   */
  static async logout(): Promise<LogoutResponse> {
    return {
      success: true,
    };
  }
}
