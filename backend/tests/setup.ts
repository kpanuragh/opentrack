/**
 * Jest setup file
 * Runs before all tests
 */

import dotenv from 'dotenv';

// Set NODE_ENV to test if not already set
process.env.NODE_ENV = 'test';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Mock console logs in tests to reduce noise
const originalLog = console.log;
const originalError = console.error;

beforeAll(() => {
  // Optionally suppress logs during tests
  // console.log = jest.fn();
  // console.error = jest.fn();
});

afterAll(() => {
  // Restore console methods
  console.log = originalLog;
  console.error = originalError;
});
