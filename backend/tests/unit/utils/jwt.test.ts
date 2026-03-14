/**
 * Unit tests for JWT utilities
 */

import { generateToken, verifyToken, decodeToken } from '../../../src/utils/jwt';
import jwt from 'jsonwebtoken';

describe('JWT Utilities', () => {
  const userId = 123;
  const email = 'test@example.com';

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const token = generateToken(userId, email);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT has 3 parts
    });

    it('should encode userId and email in token', () => {
      const token = generateToken(userId, email);
      const decoded = jwt.decode(token) as any;

      expect(decoded.userId).toBe(userId);
      expect(decoded.email).toBe(email);
    });

    it('should include issued at and expiration claims', () => {
      const token = generateToken(userId, email);
      const decoded = jwt.decode(token) as any;

      expect(decoded.iat).toBeDefined();
      expect(decoded.exp).toBeDefined();
      expect(decoded.exp).toBeGreaterThan(decoded.iat);
    });

    it('should generate tokens that are valid and decodable', () => {
      const token1 = generateToken(userId, email);
      const decoded1 = jwt.decode(token1) as any;

      const token2 = generateToken(userId, email);
      const decoded2 = jwt.decode(token2) as any;

      // Both should have correct payload structure
      expect(decoded1.userId).toBe(userId);
      expect(decoded1.email).toBe(email);
      expect(decoded2.userId).toBe(userId);
      expect(decoded2.email).toBe(email);
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const token = generateToken(userId, email);
      const payload = verifyToken(token);

      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe(userId);
      expect(payload!.email).toBe(email);
    });

    it('should return null for invalid token', () => {
      const payload = verifyToken('invalid.token.here');
      expect(payload).toBeNull();
    });

    it('should return null for malformed token', () => {
      const payload = verifyToken('not-a-jwt');
      expect(payload).toBeNull();
    });

    it('should return null for empty token', () => {
      const payload = verifyToken('');
      expect(payload).toBeNull();
    });

    it('should return null for token with wrong signature', () => {
      const token = generateToken(userId, email);
      const parts = token.split('.');
      const tamperedToken = [parts[0], parts[1], 'invalidsignature'].join('.');

      const payload = verifyToken(tamperedToken);
      expect(payload).toBeNull();
    });

    it('should return null for expired token', async () => {
      // Create a token with very short expiry
      const expiredToken = jwt.sign(
        { userId, email },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '-1s', algorithm: 'HS256' }
      );

      const payload = verifyToken(expiredToken);
      expect(payload).toBeNull();
    });

    it('should handle token with missing payload', () => {
      // Create token with empty payload
      const emptyToken = jwt.sign(
        {},
        process.env.JWT_SECRET || 'test-secret',
        { algorithm: 'HS256' }
      );

      const payload = verifyToken(emptyToken);
      // Should still return the payload even if empty
      expect(payload).not.toBeNull();
    });
  });

  describe('decodeToken', () => {
    it('should decode a valid token without verification', () => {
      const token = generateToken(userId, email);
      const payload = decodeToken(token);

      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe(userId);
      expect(payload!.email).toBe(email);
    });

    it('should decode invalid token without throwing', () => {
      const payload = decodeToken('invalid.token.here');
      expect(payload).toBeNull();
    });

    it('should decode malformed token without throwing', () => {
      const payload = decodeToken('not-a-jwt');
      expect(payload).toBeNull();
    });

    it('should decode token with tampered signature', () => {
      const token = generateToken(userId, email);
      const parts = token.split('.');
      const tamperedToken = [parts[0], parts[1], 'invalidsignature'].join('.');

      const payload = decodeToken(tamperedToken);
      // Decode should still work without verification
      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe(userId);
    });
  });
});
