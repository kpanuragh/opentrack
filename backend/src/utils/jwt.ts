/**
 * JWT token generation and verification utilities
 * Uses environment variables for secrets and expiry times
 */

import jwt, { SignOptions } from 'jsonwebtoken';
import { getEnv } from '../config/env';
import { AuthPayload } from '../types/index';

/**
 * Generate a JWT access token
 * @param userId - User ID to encode in token
 * @param email - User email to encode in token
 * @returns JWT token string
 * @throws Error if token generation fails
 */
export function generateToken(userId: number, email: string): string {
  const env = getEnv();

  const payload: AuthPayload = {
    userId,
    email,
  };

  try {
    const options: SignOptions = {
      expiresIn: env.JWT_EXPIRY as any,
      algorithm: 'HS256',
    };
    const token = jwt.sign(payload, env.JWT_SECRET, options);
    return token;
  } catch (error) {
    throw new Error(
      `Failed to generate token: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Verify a JWT token
 * @param token - JWT token to verify
 * @returns Decoded payload if valid, null if invalid
 * Does not throw - returns null for any verification failure
 */
export function verifyToken(token: string): AuthPayload | null {
  const env = getEnv();

  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as AuthPayload;
    return payload;
  } catch (error) {
    // Return null for any verification failure (expired, invalid signature, etc.)
    return null;
  }
}

/**
 * Decode a JWT token without verification
 * CAUTION: Does not verify signature - use only for inspecting claims
 * @param token - JWT token to decode
 * @returns Decoded payload if valid JSON, null otherwise
 */
export function decodeToken(token: string): AuthPayload | null {
  try {
    const payload = jwt.decode(token) as AuthPayload | null;
    return payload;
  } catch (error) {
    return null;
  }
}
