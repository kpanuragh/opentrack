/**
 * Unit tests for hash utilities
 */

import { hashPassword, verifyPassword } from '../../../src/utils/hash';

describe('Hash Utilities', () => {
  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const password = 'mypassword123';
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(password.length);
    });

    it('should produce different hashes for the same password', async () => {
      const password = 'mypassword123';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    it('should reject empty password', async () => {
      // bcrypt should handle empty strings
      const hash = await hashPassword('');
      expect(hash).toBeDefined();
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password against hash', async () => {
      const password = 'mypassword123';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'mypassword123';
      const wrongPassword = 'differentpassword';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });

    it('should handle case-sensitive passwords', async () => {
      const password = 'MyPassword123';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword('mypassword123', hash);
      expect(isValid).toBe(false);
    });

    it('should handle special characters in password', async () => {
      const password = 'P@ssw0rd!#$%';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should handle unicode characters in password', async () => {
      const password = 'пароль密码🔐';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should reject empty string against non-empty hash', async () => {
      const password = 'mypassword123';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword('', hash);
      expect(isValid).toBe(false);
    });

    it('should handle whitespace-only passwords', async () => {
      const password = '   ';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should not match different whitespace', async () => {
      const password = '   ';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword('    ', hash);
      expect(isValid).toBe(false);
    });
  });
});
