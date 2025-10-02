import { config } from '@/config';
import { testConnection, closeConnection } from '@/utils/database';
import { redis } from '@/config/redis';

// Set test environment
process.env.NODE_ENV = 'test';

// Global test setup
beforeAll(async () => {
  // Wait for database connection
  const dbConnected = await testConnection();
  if (!dbConnected) {
    throw new Error('Failed to connect to test database');
  }

  // Wait for Redis connection
  try {
    await redis.ping();
  } catch (error) {
    throw new Error('Failed to connect to test Redis');
  }
});

// Global test teardown
afterAll(async () => {
  await closeConnection();
  redis.disconnect();
});

// Increase timeout for integration tests
jest.setTimeout(30000);