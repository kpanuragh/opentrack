/**
 * Password hashing utilities using bcrypt
 * CRITICAL: Password is never logged or exposed
 */

import bcrypt from 'bcrypt';

const BCRYPT_ROUNDS = 10;

/**
 * Hash a password using bcrypt
 * @param password - Plain text password to hash
 * @returns Promise resolving to hashed password
 * @throws Error if hashing fails
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    return hash;
  } catch (error) {
    throw new Error(
      `Failed to hash password: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Verify a plain text password against a hash
 * @param password - Plain text password to verify
 * @param hash - Previously hashed password
 * @returns Promise resolving to boolean indicating if passwords match
 * @throws Error if verification fails
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  try {
    const isMatch = await bcrypt.compare(password, hash);
    return isMatch;
  } catch (error) {
    throw new Error(
      `Failed to verify password: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
